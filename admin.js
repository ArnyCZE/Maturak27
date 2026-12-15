/* Administrace rezervací (admin.html) – přehled všech nákupů, stav automatiky, ruční zrušení / zaplacení.
   Data posílá skript v tabulce (verze 12+) jen přihlášenému organizátorovi (list Pokladní, sloupec E = ano). */
(function () {
  "use strict";
  var API = window.PLES_CONFIG.api;
  var NEED_VERSION = 12;
  var SKEY = "ples-admin-session", NKEY = "ples-admin-name";
  var HALLS = { VS: "Velký sál", LS: "Levý sál", PS: "Pravý sál", G: "Galerie" };
  var STATUS = [
    ["all", "Vše"], ["open", "Čeká na platbu"], ["zaplaceno", "Zaplaceno"], ["zdarma", "Zdarma (učitelé)"], ["closed", "Vypršelo / zrušeno"]
  ];
  var KINDS = [["maturant", "Maturanti"], ["pokladna", "Pokladna"], ["ucitel", "Učitelé a rodiny"], ["ručně", "Ostatní"]];
  var state = { data: null, status: "all", kind: "all", q: "", openKey: null };
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- pomocné ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function kc(n) { return Math.round(n || 0).toLocaleString("cs-CZ") + " Kč"; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dt(ms) { if (!ms) return "–"; var d = new Date(ms); return d.getDate() + ". " + (d.getMonth() + 1) + ". " + d.getHours() + ":" + pad(d.getMinutes()); }
  function ago(ms, now) {
    if (!ms) return "nikdy";
    var m = Math.round(((now || Date.now()) - ms) / 60000);
    if (m < 1) return "právě teď"; if (m < 60) return "před " + m + " min";
    var h = Math.round(m / 60); if (h < 48) return "před " + h + " h";
    return "před " + Math.round(h / 24) + " dny";
  }
  function words(n, a, b, c) { return n === 1 ? a : n > 1 && n < 5 ? b : c; }
  function slug(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function toast(msg, bad) { var t = $("toast"); t.textContent = msg; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3500); }
  function loading(on) { $("loading").hidden = !on; }
  function keyOf(o) { return o.rows.join(","); }
  function bucket(st) { return st === "zdarma" ? "zdarma" : st === "zaplaceno" ? "zaplaceno" : (st === "rezervace" || st === "drženo") ? "open" : "closed"; }

  /* ---------- spojení se skriptem (JSONP) ---------- */
  var seq = 0;
  function api(params) {
    return new Promise(function (resolve) {
      var cb = "__adm" + Date.now() + "_" + (++seq), s = document.createElement("script"), done = false;
      var timer = setTimeout(function () { fin({ ok: false, error: "Skript neodpovídá – zkus to prosím znovu." }); }, 30000);
      function fin(d) { if (done) return; done = true; clearTimeout(timer); s.remove(); resolve(d && typeof d === "object" ? d : { ok: false, error: "Neplatná odpověď." }); }
      window[cb] = function (d) { delete window[cb]; fin(d); };
      s.onerror = function () { fin({ ok: false, error: "Nepodařilo se spojit se skriptem." }); };
      s.src = API + "?" + Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&") + "&callback=" + cb;
      document.head.appendChild(s);
    });
  }
  function authed(params) {
    params.session = localStorage.getItem(SKEY) || "";
    return api(params).then(function (r) { if (r.loggedOut) { logout(r.error); throw new Error(r.error); } return r; });
  }

  /* ---------- přihlášení ---------- */
  function showLogin(msg) { $("app").hidden = true; $("login").hidden = false; $("lg-err").textContent = msg || ""; $("lg-name").focus(); }
  function logout(msg) { localStorage.removeItem(SKEY); localStorage.removeItem(NKEY); state.data = null; showLogin(msg); }
  $("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var b = $("lg-btn"); b.disabled = true; b.textContent = "Přihlašuji…"; $("lg-err").textContent = "";
    api({ action: "login", login: $("lg-name").value, password: $("lg-pass").value }).then(function (r) {
      b.disabled = false; b.textContent = "Přihlásit";
      if (!r.ok) { $("lg-err").textContent = r.error || "Přihlášení se nepovedlo."; return; }
      if (!r.org) { $("lg-err").textContent = "Tento účet nemá přístup do administrace (v listu Pokladní chybí „ano“ ve sloupci Organizátor)."; return; }
      localStorage.setItem(SKEY, r.session); localStorage.setItem(NKEY, r.name); $("lg-pass").value = "";
      start();
    });
  });
  $("logout").addEventListener("click", function () { logout(); });

  /* ---------- načtení ---------- */
  function start() {
    if (!localStorage.getItem(SKEY)) return showLogin();
    $("login").hidden = true; $("app").hidden = false;
    $("who").textContent = localStorage.getItem(NKEY) || "";
    checkVersion();
    reload();
  }
  function checkVersion() {
    api({}).then(function (r) {
      var m = String(r.info || "").match(/verze (\d+)/), v = m ? +m[1] : 0;
      var w = $("version-warn");
      w.hidden = v >= NEED_VERSION;
      if (v < NEED_VERSION) w.textContent = "⚠️ Skript v tabulce je ve verzi " + (v || "?") + ". Administrace potřebuje verzi " + NEED_VERSION + " – vlož nový kód z dokumentu „Maturák 2027 – kód skriptu“ a udělej Novou verzi implementace.";
    });
  }
  function reload(quiet) {
    if (!quiet) loading(true);
    return authed({ action: "admin" }).then(function (r) {
      loading(false);
      if (!r.ok) { toast(r.error || "Data se nepodařilo načíst.", true); return; }
      state.data = r;
      r.orders.forEach(function (o) { if (/učitel/.test(o.contact)) o.kind = "ucitel"; });
      $("updated").textContent = "Aktualizováno " + dt(r.health.now);
      render();
    }).catch(function () { loading(false); });
  }
  $("refresh").addEventListener("click", function () { reload(); });
  setInterval(function () { if (state.data && !document.hidden && $("drawer").hidden) reload(true); }, 60000);

  /* ---------- vykreslení ---------- */
  function render() { renderHealth(); renderKpis(); renderHalls(); renderPlan(); renderFilters(); renderRows(); if (state.openKey) openDetail(state.openKey); }

  function renderHealth() {
    var h = state.data.health, now = h.now, cards = [];
    var payMin = h.lastCheckPayments ? (now - h.lastCheckPayments) / 60000 : Infinity;
    var expMin = h.lastExpire ? (now - h.lastExpire) / 60000 : Infinity;
    var hasPay = h.triggers.indexOf("checkPayments") !== -1, hasExp = h.triggers.indexOf("expireHolds") !== -1;
    cards.push(card(payMin <= 12 ? "ok" : payMin <= 60 ? "warn" : "bad", "Hlídání plateb z banky",
      (hasPay ? "Spouští se každých 5 min · " : "Časovač CHYBÍ – spusť setup · ") + "naposledy " + ago(h.lastCheckPayments, now)));
    cards.push(card(expMin <= 3 ? "ok" : expMin <= 30 ? "warn" : "bad", "Uvolňování propadlých rezervací",
      (hasExp ? "Spouští se každou minutu · " : "Časovač CHYBÍ – spusť setup · ") + "naposledy " + ago(h.lastExpire, now)));
    cards.push(card("ok", "Spojení se skriptem", "Funguje · poslední číslo nákupu 27" + String(100000 + h.orderSeq).slice(1)));
    var conflicts = state.data.orders.filter(function (o) { return /KONFLIKT/.test(o.note); }).length;
    var lowPay = state.data.orders.filter(function (o) { return /MÁLO/.test(o.bank); }).length;
    cards.push(card(conflicts || lowPay ? "bad" : "ok", "Problémy k řešení",
      conflicts || lowPay ? (conflicts ? conflicts + "× kolize míst (vrátit peníze) " : "") + (lowPay ? lowPay + "× zaplaceno méně" : "") : "Žádné"));
    $("health").innerHTML = cards.join("");
  }
  function card(level, title, sub) { return '<div class="hcard"><i class="dot ' + level + '"></i><div><b>' + esc(title) + "</b><small>" + esc(sub) + "</small></div></div>"; }

  function renderKpis() {
    var d = state.data, s = d.sales, seats = 0, taken = 0, st = { cap: 0, used: 0 };
    Object.keys(d.tables).forEach(function (id) {
      var t = d.tables[id];
      if (id === "Stání") { st = { cap: t.cap, used: t.seats.length }; return; }
      seats += t.cap; taken += Math.min(t.cap, t.seats.length);
    });
    var open = d.orders.filter(function (o) { return bucket(o.status) === "open" && o.kind !== "ručně"; });
    var openAmt = open.reduce(function (a, o) { return a + o.amount; }, 0);
    var html = [
      kpi("Prodáno (zaplaceno)", s.paid + " ks", kc(s.revenue), s.paid / (s.total || 1)),
      kpi("Čeká na platbu", open.reduce(function (a, o) { return a + o.count; }, 0) + " ks", open.length + " " + words(open.length, "nákup", "nákupy", "nákupů") + " · " + kc(openAmt)),
      kpi("Místa u stolů", (seats - taken) + " volných", "obsazeno " + taken + " z " + seats, taken / (seats || 1)),
      kpi("Na stání", (st.cap - st.used) + " volných", "prodáno " + st.used + " z " + st.cap, st.used / (st.cap || 1)),
      kpi("Celkem zabráno", (s.paid + s.reserved) + " ks", "zaplaceno + čeká na platbu, z " + s.total + " ks", (s.paid + s.reserved) / (s.total || 1))
    ];
    $("kpis").innerHTML = html.join("");
  }
  function kpi(k, v, s, frac) {
    return '<div class="kpi"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + (frac != null ? '<span class="pct">' + Math.round(frac * 100) + " %</span>" : "") + '</div><div class="s">' + esc(s) + "</div>" +
      (frac != null ? '<div class="bar"><i style="width:' + Math.min(100, Math.round(frac * 100)) + '%"></i></div>' : "") + "</div>";
  }

  function renderHalls() {
    var by = {};
    Object.keys(state.data.tables).forEach(function (id) {
      var hall = id === "Stání" ? null : id.split(" ")[0]; if (!hall || !HALLS[hall]) return;
      var t = state.data.tables[id], b = by[hall] = by[hall] || { cap: 0, used: 0, full: 0, n: 0 };
      if (!t.cap) return;
      b.n++; b.cap += t.cap; b.used += Math.min(t.cap, t.seats.length); if (t.seats.length >= t.cap) b.full++;
    });
    $("halls").innerHTML = Object.keys(HALLS).filter(function (h) { return by[h]; }).map(function (h) {
      var b = by[h];
      return '<div class="hall"><b>' + HALLS[h] + "<span>" + b.used + " / " + b.cap + " · " + Math.round(b.used / (b.cap || 1) * 100) + " %</span></b><small class=\"muted\">" +
        b.full + " z " + b.n + " stolů plně obsazeno</small><div class=\"bar\"><i style=\"width:" + Math.round(b.used / (b.cap || 1) * 100) + '%"></i></div></div>';
    }).join("");
  }

  var planFloor = "ground";
  function renderPlan() {
    var P = window.IDEON_PLAN, svg = $("aplan");
    if (!P || !svg || !state.data) return;
    var f = P.floors[planFloor], NSV = "http://www.w3.org/2000/svg", tables = state.data.tables || {};
    var cfg = window.PLES_CONFIG || {}, teach = cfg.teacherTables || [], resv = cfg.reservedNotes || {};
    var free = {};
    (state.data.orders || []).forEach(function (o) { if (o.status === "zdarma") o.items.forEach(function (i) { free[i.table] = 1; }); });
    svg.setAttribute("viewBox", "0 0 " + f.w + " " + f.h);
    svg.innerHTML = "";
    function el(tag, attrs, text) {
      var e = document.createElementNS(NSV, tag);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      if (text) e.textContent = text;
      svg.appendChild(e); return e;
    }
    (f.rooms || []).forEach(function (r) { el("rect", { x: r.x, y: r.y, width: r.w, height: r.h, class: "p-room" }); });
    (f.zones || []).forEach(function (z) {
      var c = (z.cls || "").split(" ")[0] || "plain";
      el("rect", { x: z.x, y: z.y, width: z.w, height: z.h, class: "p-zone z-" + c, rx: .6 });
      if (z.t && !/door/.test(z.cls || "")) el("text", { x: z.x + z.w / 2, y: z.y + z.h / 2 + .6, class: "p-zt" }, z.t);
    });
    (f.names || []).forEach(function (n) { el("text", { x: n.x, y: n.y + 1.2, class: "p-name" }, n.t); });
    f.tables.forEach(function (t) {
      var id = t[0], o = t[3], st = tables[id] || { cap: 8, seats: [] };
      var tw = o === "v" ? f.vw : o === "h" ? f.hw : f.d * 1.15, th = o === "v" ? f.vh : o === "h" ? f.hh : f.d * .7;
      var used = Math.min(st.cap, st.seats.length), lvl = !st.cap ? "lx" : (free[id] || teach.indexOf(id) !== -1 || resv[id]) && used ? "lt" : used >= st.cap ? "l2" : used ? "l1" : "l0";
      var g = document.createElementNS(NSV, "g");
      g.setAttribute("class", "p-table " + lvl); g.setAttribute("data-t", id);
      var title = document.createElementNS(NSV, "title"); title.textContent = id + " · obsazeno " + used + " z " + st.cap; g.appendChild(title);
      var r = document.createElementNS(NSV, "rect");
      [["x", t[1] - tw / 2], ["y", t[2] - th / 2], ["width", tw], ["height", th], ["rx", .4]].forEach(function (a) { r.setAttribute(a[0], a[1]); });
      g.appendChild(r);
      if (st.cap && used && used < st.cap) {
        var b = document.createElementNS(NSV, "rect"), frac = used / st.cap;
        if (o === "v") { b.setAttribute("x", t[1] - tw / 2); b.setAttribute("y", t[2] + th / 2 - th * frac); b.setAttribute("width", tw); b.setAttribute("height", th * frac); }
        else { b.setAttribute("x", t[1] - tw / 2); b.setAttribute("y", t[2] - th / 2); b.setAttribute("width", tw * frac); b.setAttribute("height", th); }
        b.setAttribute("class", "p-fill"); g.appendChild(b);
      }
      var tx = document.createElementNS(NSV, "text");
      tx.setAttribute("x", t[1]); tx.setAttribute("y", t[2] + .55); tx.setAttribute("class", "p-tn");
      tx.textContent = id.split(" ")[1]; g.appendChild(tx);
      svg.appendChild(g);
    });
  }
  $("aplan-tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-f]"); if (!b) return;
    planFloor = b.dataset.f;
    Array.prototype.forEach.call(this.querySelectorAll("[data-f]"), function (x) { x.classList.toggle("on", x === b); });
    renderPlan();
  });
  $("aplan").addEventListener("click", function (e) {
    var g = e.target.closest("[data-t]"); if (!g) return;
    var id = g.getAttribute("data-t");
    state.q = id; $("search").value = id; state.tableExact = id; renderFilters(); renderRows();
    $("search").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  function filtered(ignoreStatus) {
    var q = slug(state.q.trim());
    return state.data.orders.filter(function (o) {
      if (!ignoreStatus && state.status !== "all" && bucket(o.status) !== state.status) return false;
      if (state.kind !== "all" && o.kind !== state.kind) return false;
      if (!q) return true;
      if (state.tableExact && state.q === state.tableExact) return o.items.some(function (i) { return i.table === state.tableExact; });
      var hay = slug([o.buyer, o.vs, o.contact, o.items.map(function (i) { return i.table; }).join(" "), o.tickets.join(" ")].join(" "));
      return hay.indexOf(q) !== -1;
    });
  }
  function renderFilters() {
    var base = filtered(true);
    $("filters").innerHTML = '<span class="flabel">Stav</span>' + STATUS.map(function (s) {
      var n = s[0] === "all" ? base.length : base.filter(function (o) { return bucket(o.status) === s[0]; }).length;
      return '<button class="chip' + (state.status === s[0] ? " on" : "") + '" data-s="' + s[0] + '">' + s[1] + "<em>" + n + "</em></button>";
    }).join("");
    $("kinds").innerHTML = '<span class="flabel">Jen</span>' + KINDS.map(function (k) {
      var n = state.data.orders.filter(function (o) { return o.kind === k[0]; }).length;
      return '<button class="chip' + (state.kind === k[0] ? " on" : "") + '" data-k="' + k[0] + '" title="Klikni znovu pro zrušení">' + k[1] + "<em>" + n + "</em></button>";
    }).join("");
  }
  $("filters").addEventListener("click", function (e) { var b = e.target.closest("[data-s]"); if (b) { state.status = b.dataset.s; renderFilters(); renderRows(); } });
  $("kinds").addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (b) { state.kind = state.kind === b.dataset.k ? "all" : b.dataset.k; renderFilters(); renderRows(); } });
  $("search").addEventListener("input", function () { state.q = this.value; state.tableExact = null; renderFilters(); renderRows(); });

  function placesText(o) {
    var p = o.items.map(function (i) { return i.table + (i.seats.length ? " (" + i.seats.slice().sort(function (a, b) { return a - b; }).join(",") + ")" : ""); });
    if (o.standing) p.push("stání " + o.standing + "×");
    return p.join(" · ") || "–";
  }
  function statusBadge(st) { return '<span class="badge b-' + slug(st).replace(/[^a-z]/g, "") + '">' + esc(st || "?") + "</span>"; }
  function kindBadge(k) { var t = { maturant: "Maturant", pokladna: "Pokladna", ucitel: "Učitel", "ručně": "Ostatní" }[k] || k; return '<span class="badge b-' + slug(k).replace(/[^a-z]/g, "") + '">' + t + "</span>"; }

  function renderRows() {
    var list = filtered(false);
    $("empty").hidden = list.length > 0;
    $("rows").innerHTML = list.map(function (o) {
      var bank = o.bank ? '<span class="ok-t">✓ ověřeno</span>' + (/MÁLO/.test(o.bank) ? '<small class="warn-t">zaplaceno méně</small>' : "")
        : o.status === "zaplaceno" && o.kind !== "ručně" ? '<span class="warn-t">neověřeno</span>' : '<span class="muted">–</span>';
      var sub = o.status === "rezervace" && o.expires ? "<small>platí do " + dt(o.expires) + "</small>" : o.paid ? "<small>" + dt(o.paid) + "</small>" : "";
      return '<tr data-key="' + keyOf(o) + '">' +
        '<td data-l="Vytvořeno">' + dt(o.created) + "</td>" +
        '<td data-l="Kupující"><b>' + esc(o.buyer || "–") + "</b><small>VS " + esc(o.vs || "–") + "</small></td>" +
        '<td data-l="Typ">' + kindBadge(o.kind) + "</td>" +
        '<td data-l="Místa">' + esc(placesText(o)) + "</td>" +
        '<td class="num" data-l="Ks">' + o.count + "</td>" +
        '<td class="num" data-l="Částka">' + kc(o.amount) + "</td>" +
        '<td data-l="Stav">' + statusBadge(o.status) + sub + "</td>" +
        '<td data-l="Banka">' + bank + "</td>" +
        '<td><button class="btn ghost">Detail</button></td></tr>';
    }).join("");
  }
  $("rows").addEventListener("click", function (e) { var tr = e.target.closest("tr[data-key]"); if (tr) openDetail(tr.dataset.key); });

  /* ---------- detail ---------- */
  function findOrder(key) { return (state.data.orders || []).filter(function (o) { return keyOf(o) === key; })[0]; }
  function asciiText(v) { return String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 .\-]/g, "").toUpperCase(); }
  function payBlock(o) {
    if (o.status === "zaplaceno" || o.status === "zdarma" || bucket(o.status) === "closed" || !o.amount) return "";
    if (!o.vs) return '<div class="paybox"><b>Platba</b><p class="muted">Tenhle nákup nemá variabilní symbol, takže banka platbu sama nespáruje. Po zaplacení ho označ ručně.</p></div>';
    var cfg = window.PLES_CONFIG || {}, svg = "";
    var msg = ("PLES 4FH " + asciiText(o.buyer)).slice(0, 60);
    try {
      var qr = qrcode(0, "M");
      qr.addData("SPD*1.0*ACC:" + cfg.iban + "*AM:" + Number(o.amount).toFixed(2) + "*CC:CZK*X-VS:" + o.vs + "*MSG:" + msg);
      qr.make();
      svg = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
    } catch (e) { svg = ""; }
    var text = "Účet: " + cfg.account + "\nVariabilní symbol: " + o.vs + "\nČástka: " + o.amount + " Kč\nZpráva: " + msg;
    return '<div class="paybox"><b>Platba QR kódem</b>' + (svg ? '<div class="qr">' + svg + "</div>" : "") +
      '<dl class="dl"><dt>Účet</dt><dd>' + esc(cfg.account) + "</dd><dt>VS</dt><dd><b>" + esc(o.vs) + "</b></dd><dt>Částka</dt><dd><b>" + kc(o.amount) + "</b></dd></dl>" +
      '<p class="muted">Když se zaplatí s tímhle variabilním symbolem, systém platbu do pár minut sám spáruje a označí jako zaplacenou.</p>' +
      '<button class="btn ghost" data-copy="' + esc(text) + '">Zkopírovat platební údaje</button></div>';
  }
  function openDetail(key) {
    var o = findOrder(key);
    if (!o) { closeDetail(); return; }
    state.openKey = key;
    var canPay = o.status !== "zaplaceno" && o.status !== "zdarma", canCancel = o.status !== "zrušeno" && o.status !== "vypršelo";
    $("drawer-body").innerHTML =
      '<p class="muted">' + kindBadge(o.kind) + " " + statusBadge(o.status) + "</p>" +
      "<h3>" + esc(o.buyer || "Bez jména") + "</h3>" +
      '<p class="muted">VS ' + esc(o.vs || "–") + "</p>" +
      '<dl class="dl">' +
      "<dt>Kontakt</dt><dd>" + esc(o.contact || "–") + "</dd>" +
      "<dt>Místa</dt><dd>" + esc(placesText(o)) + "</dd>" +
      "<dt>Vstupenek</dt><dd>" + o.count + "</dd>" +
      "<dt>Částka</dt><dd><b>" + kc(o.amount) + "</b></dd>" +
      "<dt>Vytvořeno</dt><dd>" + dt(o.created) + "</dd>" +
      (o.expires ? "<dt>Rezervace do</dt><dd>" + dt(o.expires) + "</dd>" : "") +
      "<dt>Zaplaceno</dt><dd>" + (o.paid ? dt(o.paid) : "–") + "</dd>" +
      "<dt>Banka (Fio)</dt><dd>" + esc(o.bank || "zatím bez platby") + "</dd>" +
      "<dt>Papírové lístky</dt><dd>" + esc(o.tickets.join(" · ") || "–") + "</dd>" +
      "<dt>Poznámka</dt><dd>" + esc(o.note || "–") + "</dd>" +
      "<dt>Řádky v tabulce</dt><dd>" + o.rows.join(", ") + "</dd>" +
      "</dl>" + payBlock(o) +
      '<div class="actions">' +
      (canPay ? '<button class="btn ok" data-op="paid">Označit jako zaplacené</button>' : "") +
      (canCancel ? '<button class="btn danger" data-op="cancel">Zrušit a uvolnit místa</button>' : "") +
      "</div>";
    $("drawer").hidden = false; $("drawer-bg").hidden = false;
  }
  function closeDetail() { state.openKey = null; $("drawer").hidden = true; $("drawer-bg").hidden = true; }
  $("drawer-x").addEventListener("click", closeDetail);
  $("drawer-bg").addEventListener("click", closeDetail);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDetail(); });
  $("drawer-body").addEventListener("click", function (e) {
    var cp = e.target.closest("[data-copy]");
    if (cp) { var t = cp.getAttribute("data-copy"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast("Platební údaje zkopírované ✓"); }, function () { window.prompt("Zkopíruj:", t); }); return; }
    var b = e.target.closest("[data-op]"); if (!b) return;
    var o = findOrder(state.openKey); if (!o) return;
    var op = b.dataset.op;
    var q = op === "cancel"
      ? "Opravdu zrušit nákup „" + (o.buyer || "bez jména") + "“ (" + o.count + " ks)? Místa se hned uvolní pro ostatní."
      : "Označit nákup „" + (o.buyer || "bez jména") + "“ (" + kc(o.amount) + ") jako zaplacený? Použij jen, když víš, že peníze přišly.";
    if (!confirm(q)) return;
    b.disabled = true; loading(true);
    authed({ action: "adminSet", rows: o.rows.join(","), op: op }).then(function (r) {
      loading(false);
      if (!r.ok) { b.disabled = false; toast(r.error || "Nepovedlo se.", true); return; }
      toast(op === "cancel" ? "Nákup zrušen, místa jsou volná ✓" : "Označeno jako zaplacené ✓");
      reload();
    }).catch(function () { loading(false); b.disabled = false; });
  });

  /* ---------- export ---------- */
  $("export").addEventListener("click", function () {
    if (!state.data) return;
    var head = ["Vytvořeno", "Kupující", "Typ", "VS", "Místa", "Počet", "Částka", "Stav", "Zaplaceno", "Banka", "Lístky", "Poznámka"];
    var lines = [head].concat(filtered(false).map(function (o) {
      return [dt(o.created), o.buyer, o.kind, o.vs, placesText(o), o.count, o.amount, o.status, o.paid ? dt(o.paid) : "", o.bank, o.tickets.join(" "), o.note];
    })).map(function (r) { return r.map(function (c) { return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(";"); });
    var blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "rezervace-ples-" + new Date().toISOString().slice(0, 10) + ".csv"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  });

  start();
})();
