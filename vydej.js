/* Výdej papírových lístků (vydej.html) – vyhledání maturanta, plánek jeho stolů, výběr jednotlivých lístků,
   zápis čísel po řadě a „vydáno“. Data posílá skript v tabulce (verze 20+) přihlášenému výdejci. */
(function () {
  "use strict";
  var CFG = window.PLES_CONFIG || {}, API = CFG.api, NEED_VERSION = 20, PLAN = window.IDEON_PLAN;
  var SKEY = "ples-vydej-session", NKEY = "ples-vydej-name", OKEY = "ples-vydej-org", NEXTKEY = "ples-vydej-next";
  var FILTERS = [["ready", "K výdeji"], ["issued", "Vydané"], ["unpaid", "Nezaplacené"], ["all", "Všichni"]];
  var state = { data: null, q: "", filter: "ready", openKey: null, pick: {} };
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- pomocné ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function kc(n) { return Math.round(n || 0).toLocaleString("cs-CZ") + " Kč"; }
  function words(n, a, b, c) { return n === 1 ? a : n > 1 && n < 5 ? b : c; }
  function lst(n) { return n + " " + words(n, "lístek", "lístky", "lístků"); }
  function slug(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dt(ms) { var d = new Date(ms); return d.getDate() + ". " + (d.getMonth() + 1) + ". " + d.getHours() + ":" + pad(d.getMinutes()); }
  function toast(msg, bad) { var t = $("toast"); t.textContent = msg; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 4000); }
  function loading(on) { $("loading").hidden = !on; }
  function paid(o) { return o.status === "zaplaceno" || o.status === "zdarma"; }
  function kind(o) { return o.issued ? "issued" : paid(o) ? "ready" : "unpaid"; }
  function isStanding(x) { return x.table === "Stání"; }
  function remaining(x) { return x.seats.filter(function (s) { return x.issuedSeats.indexOf(s) === -1; }); }
  function needNums(x) { return x.status !== "zdarma"; }
  /* „101-104, 107“ → ["101","102","103","104","107"] */
  function parseNums(v) {
    var out = [];
    String(v || "").split(/[\s,;]+/).forEach(function (p) {
      if (!p) return;
      var m = p.match(/^(\d+)-(\d+)$/);
      if (m) { for (var i = +m[1]; i <= +m[2] && out.length < 500; i++) out.push(String(i)); }
      else out.push(p);
    });
    return out;
  }
  function rangeText(nums) {
    if (!nums.length) return "";
    var s = nums.slice().sort(function (a, b) { return a - b; });
    var ok = s.every(function (n, i) { return i === 0 || +n === +s[i - 1] + 1; });
    return ok && s.length > 2 ? s[0] + "-" + s[s.length - 1] : s.join(", ");
  }
  function placeText(x) {
    if (isStanding(x)) return "Stání · " + lst(x.count);
    return x.table + " · místa " + x.seats.slice().sort(function (a, b) { return a - b; }).join(", ");
  }

  /* ---------- spojení se skriptem (JSONP) ---------- */
  var seq = 0;
  function api(params) {
    return new Promise(function (resolve) {
      var cb = "__vd" + Date.now() + "_" + (++seq), s = document.createElement("script"), done = false;
      var timer = setTimeout(function () { fin({ ok: false, error: "Skript neodpovídá – zkus to prosím znovu." }); }, 45000);
      function fin(d) { if (done) return; done = true; clearTimeout(timer); s.remove(); resolve(d && typeof d === "object" ? d : { ok: false, error: "Neplatná odpověď." }); }
      window[cb] = function (d) { delete window[cb]; fin(d); };
      s.onerror = function () { fin({ ok: false, error: "Nepodařilo se spojit se skriptem." }); };
      s.src = API + "?" + Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&") + "&callback=" + cb;
      document.head.appendChild(s);
    });
  }
  function authed(params, n) {
    params.session = localStorage.getItem(SKEY) || "";
    n = n || 0;
    return api(params).then(function (r) {
      if (r.loggedOut) { logout(r.error); throw new Error(r.error); }
      if (!r.ok && n < 4 && /vytížený/.test(r.error || "")) {
        return new Promise(function (z) { setTimeout(z, 2000 + Math.random() * 3000); }).then(function () { return authed(params, n + 1); });
      }
      return r;
    });
  }

  /* ---------- přihlášení ---------- */
  function showLogin(msg) { $("app").hidden = true; $("login").hidden = false; $("lg-err").textContent = msg || ""; $("lg-name").focus(); }
  function logout(msg) { [SKEY, NKEY, OKEY].forEach(function (k) { localStorage.removeItem(k); }); state.data = null; showLogin(msg); }
  $("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var b = $("lg-btn"); b.disabled = true; b.textContent = "Přihlašuji…"; $("lg-err").textContent = "";
    api({ action: "login", login: $("lg-name").value, password: $("lg-pass").value }).then(function (r) {
      b.disabled = false; b.textContent = "Přihlásit";
      if (!r.ok) { $("lg-err").textContent = r.error || "Přihlášení se nepovedlo."; return; }
      localStorage.setItem(SKEY, r.session); localStorage.setItem(NKEY, r.name); localStorage.setItem(OKEY, r.org ? "1" : "");
      $("lg-pass").value = "";
      start();
    });
  });
  $("logout").addEventListener("click", function () { logout(); });

  /* ---------- načtení ---------- */
  function start() {
    if (!localStorage.getItem(SKEY)) return showLogin();
    $("login").hidden = true; $("app").hidden = false;
    $("who").textContent = localStorage.getItem(NKEY) || "";
    api({}).then(function (r) {
      var m = String(r.info || "").match(/verze (\d+)/), v = m ? +m[1] : 0, w = $("version-warn");
      w.hidden = v >= NEED_VERSION;
      if (v < NEED_VERSION) w.textContent = "⚠️ Výdej potřebuje skript ve verzi " + NEED_VERSION + " (teď běží " + (v || "?") + "). Vlož nový kód z dokumentu „Maturák 2027 – kód skriptu“ a udělej Novou verzi implementace.";
    });
    reload();
    $("search").focus();
  }
  function reload(quiet) {
    if (!quiet) loading(true);
    return authed({ action: "vydej" }).then(function (r) {
      loading(false);
      if (!r.ok || !r.orders) { toast(r.error || "Data se nepodařilo načíst.", true); return; }
      r.orders.forEach(function (o) { o.rows.forEach(function (x) { x.issuedSeats = x.issuedSeats || (x.issued ? x.seats.slice() : []); }); });
      state.data = r;
      $("updated").textContent = "Aktualizováno " + dt(r.now);
      suggestNext();
      render();
    }).catch(function () { loading(false); });
  }
  $("refresh").addEventListener("click", function () { reload(); });
  setInterval(function () { if (state.data && !document.hidden && $("drawer").hidden) reload(true); }, 60000);

  /* další číslo lístku: nejvyšší už vydané + 1 (nebo co si výdejce nastavil, když je vyšší) */
  function maxIssued() {
    var m = 0;
    (state.data.orders || []).forEach(function (o) { o.rows.forEach(function (x) { parseNums(x.tickets).forEach(function (n) { m = Math.max(m, +n || 0); }); }); });
    return m;
  }
  function suggestNext() {
    var saved = +localStorage.getItem(NEXTKEY) || 0, auto = maxIssued() + 1, el = $("next-no");
    if (document.activeElement === el) return;
    el.value = Math.max(saved, auto > 1 ? auto : 0) || "";
    el.placeholder = "např. 101";
  }
  $("next-no").addEventListener("change", function () {
    var v = parseInt(this.value, 10);
    if (v > 0) localStorage.setItem(NEXTKEY, String(v)); else localStorage.removeItem(NEXTKEY);
  });

  /* ---------- seznam ---------- */
  function render() { renderKpis(); renderFilters(); renderList(); if (state.openKey) openDetail(state.openKey, true); }
  function renderKpis() {
    var s = state.data.stats, left = s.paidTickets - s.issuedTickets;
    var unpaid = state.data.orders.filter(function (o) { return kind(o) === "unpaid"; });
    var unpaidT = unpaid.reduce(function (a, o) { return a + o.count; }, 0);
    $("kpis").innerHTML = [
      kpi("Vydáno lístků", s.issuedTickets + " ks", "z " + s.paidTickets + " zaplacených", s.issuedTickets / (s.paidTickets || 1)),
      kpi("Zbývá vydat", left + " ks", (s.paidOrders - s.issuedOrders) + " " + words(s.paidOrders - s.issuedOrders, "nákup", "nákupy", "nákupů") + " ještě nemá vše"),
      kpi("Ještě nezaplaceno", unpaidT + " ks", unpaid.length + " " + words(unpaid.length, "nákup", "nákupy", "nákupů") + " – nejde vydat")
    ].join("");
  }
  function kpi(k, v, s, frac) {
    return '<div class="kpi"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) +
      (frac != null ? '<span class="pct">' + Math.round(frac * 100) + " %</span>" : "") + '</div><div class="s">' + esc(s) + "</div>" +
      (frac != null ? '<div class="bar"><i style="width:' + Math.min(100, Math.round(frac * 100)) + '%"></i></div>' : "") + "</div>";
  }
  function filtered(ignoreFilter) {
    var q = slug(state.q.trim());
    return state.data.orders.filter(function (o) {
      if (!ignoreFilter && state.filter !== "all" && kind(o) !== state.filter) return false;
      if (!q) return true;
      var hay = slug([o.buyer, o.vs, o.contact, o.rows.map(function (x) { return x.table + " " + x.tickets; }).join(" ")].join(" "));
      return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
    }).sort(function (a, b) { return a.buyer.localeCompare(b.buyer, "cs"); });
  }
  function renderFilters() {
    var base = filtered(true);
    $("filters").innerHTML = FILTERS.map(function (f) {
      var n = f[0] === "all" ? base.length : base.filter(function (o) { return kind(o) === f[0]; }).length;
      return '<button class="chip' + (state.filter === f[0] ? " on" : "") + '" data-f="' + f[0] + '">' + f[1] + "<em>" + n + "</em></button>";
    }).join("");
  }
  $("filters").addEventListener("click", function (e) { var b = e.target.closest("[data-f]"); if (b) { state.filter = b.dataset.f; renderFilters(); renderList(); } });
  $("search").addEventListener("input", function () {
    state.q = this.value;
    if (state.q.trim() && state.filter === "ready") state.filter = "all";
    if (!state.q.trim()) state.filter = "ready";
    renderFilters(); renderList();
  });
  $("search").addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var list = filtered(false);
    if (list.length === 1) openDetail(list[0].key);
  });
  function badge(o) {
    var k = kind(o);
    if (k === "ready" && o.issuedCount) return '<span class="badge b-partial">Vydáno ' + o.issuedCount + " z " + o.count + "</span>";
    return '<span class="badge b-' + k + '">' + (k === "issued" ? "Vydáno ✓" : k === "ready" ? "K výdeji" : "Nezaplaceno") + "</span>";
  }
  function renderList() {
    var list = filtered(false), shown = list.slice(0, 80);
    $("empty").hidden = list.length > 0;
    $("list").innerHTML = shown.map(function (o) {
      return '<div class="vd-card" data-key="' + esc(o.key) + '"><div><b>' + esc(o.buyer || "–") + "</b><small>" +
        esc(o.rows.map(placeText).join(" · ")) + "</small></div>" +
        '<div class="right">' + badge(o) + "<small>" + lst(o.count) + " · VS " + esc(o.vs || "–") + "</small></div></div>";
    }).join("") + (list.length > shown.length ? '<p class="muted">…a dalších ' + (list.length - shown.length) + ". Upřesni hledání.</p>" : "");
  }
  $("list").addEventListener("click", function (e) { var c = e.target.closest("[data-key]"); if (c) openDetail(c.dataset.key); });

  /* ---------- plánek se stoly nákupu ---------- */
  function planSvg(o) {
    if (!PLAN) return "";
    var mine = {}, floors = {};
    o.rows.forEach(function (x) {
      if (isStanding(x)) return;
      mine[x.table] = remaining(x).length ? "me" : "medone";
      floors[x.table.indexOf("G ") === 0 ? "gallery" : "ground"] = 1;
    });
    var NSV = "http://www.w3.org/2000/svg";
    return Object.keys(floors).sort().map(function (key) {
      var f = PLAN.floors[key], parts = [];
      (f.rooms || []).forEach(function (r) { parts.push('<rect class="p-room" x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '"/>'); });
      (f.zones || []).forEach(function (z) {
        var c = (z.cls || "").split(" ")[0] || "plain";
        parts.push('<rect class="p-zone z-' + c + '" rx=".6" x="' + z.x + '" y="' + z.y + '" width="' + z.w + '" height="' + z.h + '"/>');
        if (z.t && !/door/.test(z.cls || "")) parts.push('<text class="p-zt" x="' + (z.x + z.w / 2) + '" y="' + (z.y + z.h / 2 + .6) + '">' + esc(z.t) + "</text>");
      });
      f.tables.forEach(function (t) {
        var o2 = t[3], tw = o2 === "v" ? f.vw : o2 === "h" ? f.hw : f.d * 1.15, th = o2 === "v" ? f.vh : o2 === "h" ? f.hh : f.d * .7;
        var cls = mine[t[0]] || "dim";
        parts.push('<g class="p-table ' + cls + '"><rect rx=".4" x="' + (t[1] - tw / 2) + '" y="' + (t[2] - th / 2) + '" width="' + tw + '" height="' + th + '"/>' +
          '<text class="p-tn" x="' + t[1] + '" y="' + (t[2] + .55) + '">' + esc(t[0].split(" ")[1]) + "</text></g>");
      });
      return '<div class="vd-plan"><small class="muted">' + (key === "gallery" ? "Galerie" : "Přízemí") + '</small><svg xmlns="' + NSV + '" viewBox="0 0 ' + f.w + " " + f.h + '">' + parts.join("") + "</svg></div>";
    }).join("");
  }

  /* ---------- detail a výdej ---------- */
  function findOrder(key) { return (state.data.orders || []).filter(function (o) { return o.key === key; })[0]; }
  function pickOf(x) { return state.pick[x.row] || (state.pick[x.row] = remaining(x).slice()); }
  function chosen(o) { return o.rows.filter(function (x) { return remaining(x).length; }).map(function (x) { return { x: x, seats: pickOf(x).filter(function (s) { return remaining(x).indexOf(s) !== -1; }) }; }); }
  function chosenCount(o) { return chosen(o).reduce(function (a, c) { return a + c.seats.length; }, 0); }

  function fillFrom(o, start) {
    var n = start;
    chosen(o).forEach(function (c) {
      var el = $("vd-in-" + c.x.row); if (!el) return;
      var nums = [];
      if (needNums(c.x)) for (var i = 0; i < c.seats.length; i++) nums.push(String(n++));
      el.value = rangeText(nums);
    });
    updateSum(o);
  }
  function refill(o) { var f = $("vd-from") && parseInt($("vd-from").value, 10); if (f > 0) fillFrom(o, f); else updateSum(o); }
  function updateSum(o) {
    var all = [], need = 0;
    chosen(o).forEach(function (c) {
      if (needNums(c.x)) need += c.seats.length;
      var el = $("vd-in-" + c.x.row); if (el) all = all.concat(parseNums(el.value));
    });
    var n = chosenCount(o), el = $("vd-sum"), btn = $("vd-go");
    if (el) el.innerHTML = !n ? "Vyber aspoň jeden lístek."
      : "Vydáváš <b>" + lst(n) + "</b>" + (need ? " · čísla <b>" + esc(rangeText(all) || "–") + "</b> (" + all.length + " z " + need + ")" : " · zdarma, bez čísel");
    if (btn) { btn.disabled = !n; btn.textContent = n ? "Vydat " + lst(n) + " ✓" : "Vydat"; }
  }

  function rowHtml(x) {
    var rem = remaining(x), done = x.issuedSeats.length;
    var head = '<label>' + esc(isStanding(x) ? "Stání" : x.table) + " <small>· " + lst(x.count) + (x.status === "zdarma" ? " zdarma" : "") +
      (done ? ' · <span class="done">vydáno ' + done + "</span>" : "") + "</small></label>";
    if (!rem.length) return '<div class="vd-row">' + head + '<small class="muted">' + esc(x.issued) + (x.tickets ? " · lístky " + esc(rangeText(parseNums(x.tickets))) : "") + "</small></div>";
    var pick = pickOf(x), seatsHtml;
    if (isStanding(x)) {
      seatsHtml = '<div class="vd-stepper">Vydat teď <button type="button" class="btn ghost" data-st="-1" data-row="' + x.row + '">−</button><b>' + pick.length +
        '</b><button type="button" class="btn ghost" data-st="1" data-row="' + x.row + '">+</button> z ' + rem.length + "</div>";
    } else {
      seatsHtml = '<div class="vd-seats">' + x.seats.slice().sort(function (a, b) { return a - b; }).map(function (s) {
        var isDone = x.issuedSeats.indexOf(s) !== -1, on = pick.indexOf(s) !== -1;
        return '<button type="button" class="vd-seat' + (isDone ? " done" : on ? " on" : "") + '"' + (isDone ? " disabled title=\"už vydáno\"" : "") +
          ' data-row="' + x.row + '" data-seat="' + s + '">' + s + "</button>";
      }).join("") + '<button type="button" class="vd-all" data-all="' + x.row + '">' + (pick.length === rem.length ? "nic" : "vše") + "</button></div>";
    }
    return '<div class="vd-row">' + head + seatsHtml +
      (needNums(x) ? '<input id="vd-in-' + x.row + '" inputmode="numeric" placeholder="čísla lístků, např. 101-104">' : "") +
      (done ? '<small class="muted">' + esc(x.issued) + (x.tickets ? " · lístky " + esc(rangeText(parseNums(x.tickets))) : "") + "</small>" : "") + "</div>";
  }

  function openDetail(key, keepPick) {
    var o = findOrder(key);
    if (!o) { closeDetail(); return; }
    if (state.openKey !== key || !keepPick) state.pick = {};
    state.openKey = key;
    var k = kind(o), html = '<p class="muted">' + badge(o) + "</p><h3>" + esc(o.buyer || "Bez jména") + "</h3>" +
      '<p class="muted">VS ' + esc(o.vs || "–") + " · " + lst(o.count) + (o.amount ? " · " + kc(o.amount) : "") + "</p>" + planSvg(o);

    if (k === "unpaid") {
      html += '<div class="banner warn">Tenhle nákup ještě není zaplacený, lístky nejde vydat. Ať zaplatí QR kódem níže, do pár minut se to samo přepne na zaplaceno.</div>' + payBlock(o);
    } else {
      if (k === "ready") {
        var anyNums = o.rows.some(function (x) { return remaining(x).length && needNums(x); });
        if (anyNums) html += '<div class="vd-from"><span>Čísla po řadě od</span><input id="vd-from" inputmode="numeric" value="' + esc($("next-no").value) + '">' +
          '<button class="btn ghost" id="vd-fill">Doplnit</button><span class="muted">Např. od 101 a 9 lístků = 101 až 109, další pak začne na 110. Klepnutím na místo ho z výdeje vyřadíš.</span></div>';
      }
      html += o.rows.map(rowHtml).join("");
      if (k === "ready") html += '<div class="vd-sum" id="vd-sum"></div><div class="actions"><button class="btn primary vd-big" id="vd-go">Vydat</button></div>';
      if (o.issuedCount && localStorage.getItem(OKEY)) html += '<div class="actions"><button class="btn danger" id="vd-undo">Vrátit celý výdej (opravit čísla)</button></div>';
    }
    $("drawer-body").innerHTML = html;
    $("drawer").hidden = false; $("drawer-bg").hidden = false;

    if (k === "ready") {
      refill(o);
      if ($("vd-fill")) $("vd-fill").addEventListener("click", function () {
        var f = parseInt($("vd-from").value, 10);
        if (!(f > 0)) { toast("Zadej první číslo lístku.", true); return; }
        fillFrom(o, f);
      });
      Array.prototype.forEach.call(document.querySelectorAll(".vd-row input"), function (el) { el.addEventListener("input", function () { updateSum(o); }); });
      $("vd-go").addEventListener("click", function () { issue(o, this); });
    }
    if ($("vd-undo")) $("vd-undo").addEventListener("click", function () { undo(o, this); });
  }
  /* klepnutí na místo / vše / +− u stání */
  $("drawer-body").addEventListener("click", function (e) {
    var o = state.openKey && findOrder(state.openKey); if (!o) return;
    var b = e.target.closest("[data-seat],[data-all],[data-st]"); if (!b || b.disabled) return;
    var x = o.rows.filter(function (r) { return r.row === +(b.dataset.row || b.dataset.all); })[0]; if (!x) return;
    var pick = pickOf(x), rem = remaining(x);
    if (b.dataset.seat) { var s = +b.dataset.seat, i = pick.indexOf(s); if (i === -1) pick.push(s); else pick.splice(i, 1); }
    else if (b.dataset.all) state.pick[x.row] = pick.length === rem.length ? [] : rem.slice();
    else { var want = Math.max(0, Math.min(rem.length, pick.length + (+b.dataset.st))); state.pick[x.row] = rem.slice(0, want); }
    openDetail(o.key, true);
  });
  function closeDetail() { state.openKey = null; state.pick = {}; $("drawer").hidden = true; $("drawer-bg").hidden = true; }
  $("drawer-x").addEventListener("click", closeDetail);
  $("drawer-bg").addEventListener("click", closeDetail);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDetail(); });

  function issue(o, btn) {
    var parts = [], all = [], err = "";
    chosen(o).forEach(function (c) {
      if (!c.seats.length) return;
      var el = $("vd-in-" + c.x.row), nums = el ? parseNums(el.value) : [];
      if (nums.some(function (n) { return !/^\d{1,6}$/.test(n); })) err = err || c.x.table + ": čísla lístků jen číslicemi.";
      if (needNums(c.x) && nums.length !== c.seats.length) err = err || c.x.table + ": vybráno " + lst(c.seats.length) + ", ale zapsáno " + nums.length + " čísel.";
      all = all.concat(nums);
      parts.push(c.x.row + ":" + nums.join(",") + "|" + c.seats.join(","));
    });
    if (err) { toast(err, true); return; }
    if (!parts.length) { toast("Vyber, které lístky vydáváš.", true); return; }
    var n = chosenCount(o);
    if (!confirm("Vydat " + o.buyer + " " + lst(n) + (all.length ? " (č. " + rangeText(all) + ")" : "") + "?")) return;
    btn.disabled = true; loading(true);
    authed({ action: "vydejSet", items: parts.join(";") }).then(function (r) {
      loading(false);
      if (!r.ok) { btn.disabled = false; toast(r.error || "Nepovedlo se.", true); return; }
      if (all.length) {
        var next = Math.max.apply(null, all.map(Number)) + 1;
        localStorage.setItem(NEXTKEY, String(next));
        $("next-no").value = next;
      }
      toast("Vydáno ✓ " + o.buyer + " · " + lst(n));
      closeDetail();
      $("search").value = ""; state.q = ""; state.filter = "ready";
      reload(true).then(function () { $("search").focus(); });
    }).catch(function () { loading(false); btn.disabled = false; });
  }
  function undo(o, btn) {
    if (!confirm("Vrátit celý výdej u " + o.buyer + "? Čísla lístků se smažou a půjde je zapsat znovu.")) return;
    btn.disabled = true; loading(true);
    authed({ action: "vydejSet", op: "undo", items: o.rows.filter(function (x) { return x.issuedSeats.length; }).map(function (x) { return x.row + ":"; }).join(";") }).then(function (r) {
      loading(false);
      if (!r.ok) { btn.disabled = false; toast(r.error || "Nepovedlo se.", true); return; }
      toast("Výdej vrácen."); reload(true);
    }).catch(function () { loading(false); btn.disabled = false; });
  }

  function payBlock(o) {
    if (!o.vs || !o.amount) return "";
    var msg = ("PLES 4FH " + slug(o.buyer).replace(/[^a-z0-9 .\-]/g, "").toUpperCase()).slice(0, 60), svg = "";
    try {
      var qr = qrcode(0, "M");
      qr.addData("SPD*1.0*ACC:" + CFG.iban + "*AM:" + Number(o.amount).toFixed(2) + "*CC:CZK*X-VS:" + o.vs + "*MSG:" + msg);
      qr.make(); svg = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
    } catch (e) { svg = ""; }
    return '<div class="paybox"><b>Platba QR kódem</b>' + (svg ? '<div class="qr">' + svg + "</div>" : "") +
      '<dl class="dl"><dt>Účet</dt><dd>' + esc(CFG.account) + "</dd><dt>VS</dt><dd><b>" + esc(o.vs) + "</b></dd><dt>Částka</dt><dd><b>" + kc(o.amount) + "</b></dd></dl></div>";
  }

  start();
})();
