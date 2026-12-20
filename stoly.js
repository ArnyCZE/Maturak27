/* Lístky podle stolů (stoly.html) – grafika stolů: kdo sedí na kterém místě, pro nadepisování lístků.
   Bez stavu platby. Jen čte data (akce „vydej“ skriptu), nic nemění. Přihlášení jako výdej (účet z listu Pokladní). */
(function () {
  "use strict";
  var CFG = window.PLES_CONFIG || {}, API = CFG.api, PLAN = window.IDEON_PLAN;
  var SKEY = "ples-vydej-session", NKEY = "ples-vydej-name", OKEY = "ples-vydej-org", DONEKEY = "ples-stoly-hotovo";
  var HALLS = [["VS", "Velký sál"], ["LS", "Levý sál"], ["PS", "Pravý sál"], ["G", "Galerie"], ["Stání", "Stání"]];
  var HALL_IDS = HALLS.map(function (h) { return h[0]; });
  var state = { data: null, q: "", hall: "all", todo: false, done: {}, floor: "ground" };
  try { state.done = JSON.parse(localStorage.getItem(DONEKEY) || "{}") || {}; } catch (e) { state.done = {}; }
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dt(ms) { var d = new Date(ms || Date.now()); return d.getDate() + ". " + (d.getMonth() + 1) + ". " + d.getHours() + ":" + pad(d.getMinutes()); }
  function words(n, a, b, c) { return n === 1 ? a : n > 1 && n < 5 ? b : c; }
  function toast(msg, bad) { var t = $("toast"); t.textContent = msg; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 4000); }
  function loading(on) { $("loading").hidden = !on; }
  function active(st) { return st === "zaplaceno" || st === "zdarma" || st === "rezervace" || st === "drženo"; }
  function hallOf(t) { return t === "Stání" ? "Stání" : String(t).split(" ")[0]; }
  function capOf(t) { return (PLAN && PLAN.seats && PLAN.seats[hallOf(t)]) || 8; }
  function tableSort(a, b) {
    var ha = HALL_IDS.indexOf(hallOf(a)), hb = HALL_IDS.indexOf(hallOf(b));
    if (ha !== hb) return ha - hb;
    return (parseInt(String(a).split(" ")[1], 10) || 0) - (parseInt(String(b).split(" ")[1], 10) || 0);
  }
  /* „Elizabeth Escobar (4.F)“ → jméno + třída zvlášť */
  function splitName(n) {
    var m = String(n || "").match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    return m ? { n: m[1], c: m[2] } : { n: String(n || "bez jména"), c: "" };
  }

  /* ---------- spojení se skriptem (JSONP) ---------- */
  var seq = 0;
  function api(params) {
    return new Promise(function (resolve) {
      var cb = "__st" + Date.now() + "_" + (++seq), s = document.createElement("script"), done = false;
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

  function start() {
    if (!localStorage.getItem(SKEY)) return showLogin();
    $("login").hidden = true; $("app").hidden = false;
    $("who").textContent = localStorage.getItem(NKEY) || "";
    reload();
  }
  function reload(quiet) {
    if (!quiet) loading(true);
    return authed({ action: "vydej" }).then(function (r) {
      loading(false);
      if (!r.ok || !r.orders) { toast(r.error || "Data se nepodařilo načíst.", true); return; }
      state.data = build(r);
      $("updated").textContent = "Aktualizováno " + dt(r.now);
      render();
    }).catch(function () { loading(false); });
  }
  $("refresh").addEventListener("click", function () { reload(); });
  $("print").addEventListener("click", function () { window.print(); });
  setInterval(function () { if (state.data && !document.hidden) reload(true); }, 120000);

  /* ---------- přeskládání nákupů na stoly ---------- */
  function build(r) {
    var tables = {};
    (r.orders || []).forEach(function (o) {
      (o.rows || []).forEach(function (x) {
        if (!active(x.status || o.status) || !x.table) return;
        var t = tables[x.table] = tables[x.table] || { id: x.table, seat: {}, people: [] };
        var nm = splitName(o.buyer);
        var p = { n: nm.n, c: nm.c, count: x.count || (x.seats || []).length || 1, tickets: x.tickets || "" };
        t.people.push(p);
        (x.seats || []).forEach(function (s) { t.seat[s] = p; });
      });
    });
    var list = Object.keys(tables).sort(tableSort).map(function (id) {
      var t = tables[id];
      t.hall = hallOf(id); t.cap = capOf(id);
      t.count = t.people.reduce(function (a, p) { return a + p.count; }, 0);
      return t;
    });
    return { tables: list, byId: tables, now: r.now };
  }

  /* ---------- přehledový plánek ---------- */
  function renderPlan() {
    var svg = $("splan"); if (!PLAN || !svg) return;
    var f = PLAN.floors[state.floor], NSV = "http://www.w3.org/2000/svg", by = state.data.byId, parts = [];
    (f.rooms || []).forEach(function (r) { parts.push('<rect class="p-room" x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '"/>'); });
    (f.zones || []).forEach(function (z) {
      var c = (z.cls || "").split(" ")[0] || "plain";
      parts.push('<rect class="p-zone z-' + c + '" rx=".6" x="' + z.x + '" y="' + z.y + '" width="' + z.w + '" height="' + z.h + '"/>');
      if (z.t && !/door/.test(z.cls || "")) parts.push('<text class="p-zt" x="' + (z.x + z.w / 2) + '" y="' + (z.y + z.h / 2 + .6) + '">' + esc(z.t) + "</text>");
    });
    f.tables.forEach(function (t) {
      var o = t[3], tw = o === "v" ? f.vw : o === "h" ? f.hw : f.d * 1.15, th = o === "v" ? f.vh : o === "h" ? f.hh : f.d * .7;
      var cls = state.done[t[0]] ? "sdone" : by[t[0]] ? "sused" : "sempty";
      parts.push('<g class="p-table ' + cls + '" data-t="' + esc(t[0]) + '"><title>' + esc(t[0]) + '</title><rect rx=".4" x="' + (t[1] - tw / 2) + '" y="' + (t[2] - th / 2) + '" width="' + tw + '" height="' + th + '"/>' +
        '<text class="p-tn" x="' + t[1] + '" y="' + (t[2] + .55) + '">' + esc(t[0].split(" ")[1]) + "</text></g>");
    });
    svg.setAttribute("viewBox", "0 0 " + f.w + " " + f.h);
    svg.innerHTML = parts.join("");
  }
  $("splan-tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-f]"); if (!b) return;
    state.floor = b.dataset.f;
    Array.prototype.forEach.call(this.querySelectorAll("[data-f]"), function (x) { x.classList.toggle("on", x === b); });
    renderPlan();
  });
  $("splan").addEventListener("click", function (e) {
    var g = e.target.closest("[data-t]"); if (!g) return;
    var id = g.getAttribute("data-t");
    state.q = ""; $("search").value = ""; state.hall = "all"; state.todo = false; $("todo").checked = false;
    renderList();
    var card = document.querySelector('[data-card="' + id + '"]');
    if (!card) { toast("U stolu " + id + " zatím nikdo nesedí."); return; }
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("flash"); setTimeout(function () { card.classList.remove("flash"); }, 1600);
  });

  /* ---------- karty stolů ---------- */
  function visibleTables() {
    var q = slug(state.q.trim());
    return state.data.tables.filter(function (t) {
      if (state.hall !== "all" && t.hall !== state.hall) return false;
      if (state.todo && state.done[t.id]) return false;
      if (!q) return true;
      if (slug(t.id).replace(/\s+/g, "") === q.replace(/\s+/g, "")) return true;
      return t.people.some(function (p) { return slug(p.n).indexOf(q) !== -1; });
    });
  }
  function render() {
    var all = state.data.tables, done = 0, tables = 0, people = 0;
    all.forEach(function (t) { if (t.id !== "Stání") { tables++; if (state.done[t.id]) done++; } people += t.count; });
    $("sum").innerHTML = "<span>Stolů s lidmi <b>" + tables + "</b></span><span>Lístků celkem <b>" + people + "</b></span><span>Hotové stoly <b>" + done + " z " + tables + "</b></span>";
    var hallsHere = HALLS.filter(function (h) { return all.some(function (t) { return t.hall === h[0]; }); });
    $("halls").innerHTML = '<button class="chip' + (state.hall === "all" ? " on" : "") + '" data-h="all">Všechny sály</button>' +
      hallsHere.map(function (h) { return '<button class="chip' + (state.hall === h[0] ? " on" : "") + '" data-h="' + h[0] + '">' + h[1] + "</button>"; }).join("");
    renderPlan();
    renderList();
  }
  function renderList() {
    var q = state.q.trim(), list = visibleTables();
    $("empty").hidden = list.length > 0;
    $("list").innerHTML = list.map(function (t) { return t.id === "Stání" ? standingCard(t, q) : card(t, q); }).join("");
  }
  function hi(name, q) {
    if (!q) return esc(name);
    var i = slug(name).indexOf(slug(q));
    if (i === -1) return esc(name);
    return esc(name.slice(0, i)) + "<mark>" + esc(name.slice(i, i + q.length)) + "</mark>" + esc(name.slice(i + q.length));
  }
  function seatBox(t, num, q) {
    var p = t.seat[num];
    if (!p) return '<div class="seat empty"><i>' + num + "</i><span>volné</span></div>";
    var hit = q && slug(p.n).indexOf(slug(q)) !== -1;
    return '<div class="seat' + (hit ? " hit" : "") + '"><i>' + num + "</i><span><b>" + hi(p.n, q) + "</b>" + (p.c ? "<small>" + esc(p.c) + "</small>" : "") + "</span></div>";
  }
  function head(t, cnt) {
    var isDone = !!state.done[t.id];
    var hallName = (HALLS.filter(function (h) { return h[0] === t.hall; })[0] || [0, ""])[1];
    return '<h3>' + esc(t.id) + ' <span class="cnt">' + esc(hallName) + " · " + cnt + " " + words(cnt, "lístek", "lístky", "lístků") + "</span>" +
      '<label><input type="checkbox" data-done="' + esc(t.id) + '"' + (isDone ? " checked" : "") + "> Hotovo</label></h3>";
  }
  function card(t, q) {
    var half = Math.ceil(t.cap / 2), top = [], bottom = [];
    for (var i = 1; i <= t.cap; i++) (i <= half ? top : bottom).push(seatBox(t, i, q));
    return '<div class="tcard' + (state.done[t.id] ? " done" : "") + '" data-card="' + esc(t.id) + '">' + head(t, t.count) +
      '<div class="tgfx"><div class="srow" style="--n:' + half + '">' + top.join("") + "</div>" +
      '<div class="tbl">' + esc(t.id) + "</div>" +
      '<div class="srow" style="--n:' + (t.cap - half) + '">' + bottom.join("") + "</div></div></div>";
  }
  function standingCard(t, q) {
    var rows = t.people.slice().sort(function (a, b) { return a.n.localeCompare(b.n, "cs"); }).map(function (p) {
      return '<div class="sline"><b>' + hi(p.n, q) + "</b>" + (p.c ? " <small>" + esc(p.c) + "</small>" : "") + "<em>" + p.count + "×</em></div>";
    }).join("");
    return '<div class="tcard wide' + (state.done[t.id] ? " done" : "") + '" data-card="Stání">' + head(t, t.count) + '<div class="slist">' + rows + "</div></div>";
  }

  $("search").addEventListener("input", function () { state.q = this.value; renderList(); });
  $("halls").addEventListener("click", function (e) { var b = e.target.closest("[data-h]"); if (b) { state.hall = b.dataset.h; render(); } });
  $("todo").addEventListener("change", function () { state.todo = this.checked; renderList(); });
  $("list").addEventListener("change", function (e) {
    var c = e.target.closest("[data-done]"); if (!c) return;
    if (c.checked) state.done[c.dataset.done] = Date.now(); else delete state.done[c.dataset.done];
    localStorage.setItem(DONEKEY, JSON.stringify(state.done));
    render();
  });

  start();
})();
