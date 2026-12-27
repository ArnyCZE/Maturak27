/* VYGENEROVÁNO z maturanti.js (patch-osmilete.cjs), neupravovat ručně.
   Rezervace vstupenek pro osmileté maturanty, každý 1 lístek: třída → jméno ze seznamu → místa na plánku / stání → QR platba.
   Seznam maturantů, obsazenost i rezervace jdou přes Apps Script (config.js → api). */
(function () {
  "use strict";
  var RESNOTE = (window.PLES_CONFIG && window.PLES_CONFIG.reservedNotes) || {};
  var TEACH = (window.PLES_CONFIG && window.PLES_CONFIG.teacherTables) || [];
  var CFG = window.PLES_CONFIG;
  var API = CFG.api;
  var PAY = { iban: CFG.iban, account: CFG.account, price: CFG.price || 450 };
  var PLAN = window.IDEON_PLAN, SEATS = PLAN.seats, HALLS = PLAN.halls, FLOORS = PLAN.floors, MOBILE_FLOORS = PLAN.mobile || {};
  var STANDING = "Stání";
  var NS = "http://www.w3.org/2000/svg";
  var OFFLINE = "Rezervační systém teď neodpovídá – zkus to prosím za chvíli.";
  var mobileMQ = window.matchMedia("(max-width: 700px)");

  var classes = null;        // { "4.F": [{ p: "Beranová", j: "Adéla" }, …] }
  var me = null;             // { t, p, j }
  var hours = 72;            // jak dlouho platí rezervace (posílá skript)
  var taken = {}, standing = { cap: 0, used: 0 }, loaded = false;
  var cart = {}, cartStanding = 0;
  var currentFloor = "ground", openId = null;
  var busy = false;
  var MAXM = 1, mineHas = 0, openNow = false;
  var DEMO = /[?&]ukazka/.test(location.search), demoOrders = [];
  function noLimit() { return false; }
  function leftM() { return noLimit() ? 9999 : Math.max(0, MAXM - mineHas); }
  function limitMsg() { return mineHas ? "Svůj lístek už máš, na osobu je jen jeden." : "Na osobu je jen 1 lístek."; }
  var planEl = document.getElementById("plan");

  function $(id) { return document.getElementById(id); }
  function set(id, v) { $(id).textContent = v; }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function ticketsWord(n) { return n === 1 ? "vstupenka" : n > 1 && n < 5 ? "vstupenky" : "vstupenek"; }
  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null");
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
    return null;
  }
  function ascii(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 .\-]/g, "").toUpperCase();
  }
  function dateText(ms) {
    var d = new Date(ms);
    return d.getDate() + ". " + (d.getMonth() + 1) + ". v " + d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2);
  }

  /* JSONP volání skriptu (funguje i z GitHub Pages) */
  var apiSeq = 0;
  // ukázka: vymyšlená jména, nic se neposílá ani nezapisuje, obsazenost je skutečná
  function demo(p) {
    if (p.action === "maturanti") return { ok: true, skupina: "osmilete", open: true, max: 1, price: 450, hours: 72, classes: { "8.A": [{ p: "Ukázková", j: "Anna" }, { p: "Vzorový", j: "Petr" }], "8.B": [{ p: "Zkušební", j: "Eva" }] } };
    if (p.action === "mlist") return { ok: true, orders: demoOrders.filter(function (o) { return o.kdo === p.prijmeni; }) };
    if (p.action === "mrelease") { demoOrders = demoOrders.filter(function (o) { return o.vs !== p.vs; }); return { ok: true }; }
    if (p.action === "mhold") {
      var o = { kdo: p.prijmeni, vs: "UKÁZKA" + (demoOrders.length + 1), token: "x", amount: 450, status: "rezervace", standing: Number(p.standing) || 0, expiresAt: Date.now() + 72 * 36e5,
        items: String(p.items || "").split(";").filter(Boolean).map(function (x) { var k = x.split(":"); return { table: k[0], seats: k[1].split(",").map(Number) }; }) };
      demoOrders.push(o);
      return { ok: true, vs: o.vs, token: "x", amount: 450, expiresAt: o.expiresAt };
    }
    return null;
  }
  function api(params) {
    var u = DEMO ? demo(params) : null;
    if (u) return Promise.resolve(u);
    return new Promise(function (resolve) {
      var cb = "__mt" + Date.now() + "_" + (++apiSeq);
      var s = document.createElement("script"), settled = false;
      var timer = setTimeout(function () { done({ ok: false, error: OFFLINE }); }, 45000);
      function done(data) {
        if (settled) return;
        settled = true; clearTimeout(timer); s.remove();
        resolve(data && typeof data === "object" ? data : { ok: false, error: OFFLINE });
      }
      window[cb] = function (data) { delete window[cb]; done(data); };
      s.onerror = function () { done({ ok: false, error: OFFLINE }); };
      var q = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
      s.src = API + "?" + q + "&callback=" + cb;
      document.head.appendChild(s);
    });
  }
  /* rezervace při návalu: až 5 pokusů, mezi nimi náhodně 2–5 s (aby se lidé nepotkali znovu) */
  function holdRetry(params, n) {
    return api(params).then(function (res) {
      var busyErr = !res.ok && /vytížený|neodpovídá/.test(res.error || "");
      if (!busyErr || n >= 4) return res;
      $("mt-buy").textContent = "Hodně lidí najednou, zkouším znovu…";
      return new Promise(function (r) { setTimeout(r, 2000 + Math.random() * 3000); }).then(function () { return holdRetry(params, n + 1); });
    });
  }
  function who() { return { trida: me.t, prijmeni: me.p, jmeno: me.j }; }
  function withWho(o) { var w = who(); Object.keys(w).forEach(function (k) { o[k] = w[k]; }); return o; }

  /* ---------- 1. kdo jsem ---------- */
  function loadList() {
    api({ action: "maturanti", skupina: "osmilete" }).then(function (res) {
      if (!res.ok) { set("mt-who-msg", res.error || OFFLINE); setTimeout(loadList, 15000); return; }
      if (res.skupina !== "osmilete" || !res.classes || !Object.keys(res.classes).length) { set("mt-who-msg", "Prodej pro osmileté maturanty ještě není otevřený. Zkus to prosím později."); setTimeout(loadList, 60000); return; }
      openNow = !!res.open;
      if (!openNow && Date.now() >= OPEN_AT && Date.now() < OPEN_AT + 20 * 60000) {   // těsně po osmé: čeká se na odemčení, zkouší se samo
        set("mt-who-msg", "Otevíráme, vydrž pár vteřin…");
        setTimeout(loadList, 4000 + Math.random() * 3000);
        return;
      }
      classes = res.classes;
      if (res.price) PAY.price = res.price;
      if (res.hours) hours = res.hours;
      if (res.max) MAXM = res.max;
      var names = Object.keys(classes).sort();
      if (!names.length) { set("mt-who-msg", "Seznam maturantů je zatím prázdný."); return; }
      set("mt-who-msg", openNow ? "Vyber svou třídu:" : "Prodej teď není otevřený. Kdo už má lístek zarezervovaný, najde ho po výběru jména.");
      var box = $("mt-classes");
      box.innerHTML = "";
      names.forEach(function (t) {
        var b = document.createElement("button");
        b.type = "button"; b.textContent = t.replace(".", ". "); b.dataset.t = t;
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () { chooseClass(t); });
        box.appendChild(b);
      });
      var saved = store("os-me");
      if (saved && classes[saved.t] && classes[saved.t].some(function (m) { return m.p === saved.p && m.j === saved.j; })) {
        chooseClass(saved.t);
        $("mt-name").value = saved.p + "|" + saved.j;
        chooseName();
      }
    });
  }

  function chooseClass(t) {
    document.querySelectorAll("#mt-classes button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.t === t)); });
    var sel = $("mt-name");
    sel.innerHTML = '<option value="">— vyber se ze seznamu —</option>';
    classes[t].forEach(function (m) {
      var o = document.createElement("option");
      o.value = m.p + "|" + m.j; o.textContent = m.p + " " + m.j;
      sel.appendChild(o);
    });
    sel.dataset.t = t;
    $("mt-name-field").hidden = false;
    setMe(null);
  }

  $("mt-name").addEventListener("change", chooseName);
  function chooseName() {
    var sel = $("mt-name"), v = sel.value;
    if (!v) { setMe(null); return; }
    var parts = v.split("|");
    setMe({ t: sel.dataset.t, p: parts[0], j: parts[1] });
  }

  function setMe(m) {
    me = m;
    mineHas = 0;
    store("os-me", m);
    $("mt-me").hidden = !m;
    $("mt-pick").hidden = !m || !openNow;
    $("mt-orders").hidden = true;
    if (m) {
      $("mt-me").textContent = "Rezervuješ jako " + m.j + " " + m.p + " (" + m.t.replace(".", ". ") + ")";
      renderFloor(currentFloor);
      loadOrders();
    }
    renderCart();
  }

  /* ---------- tvoje rezervace ---------- */
  function loadOrders() {
    if (!me) return;
    var asked = me;
    api(withWho({ action: "mlist" })).then(function (res) {
      if (me !== asked || !res.ok || !res.orders) return;
      var list = res.orders.filter(function (o) { return o.status !== "zrušeno"; });
      mineHas = list.filter(function (o) { return o.status === "rezervace" || o.status === "zaplaceno"; }).reduce(function (a, o) {
        return a + o.standing + o.items.reduce(function (b, it) { return b + it.seats.length; }, 0); }, 0);
      $("mt-me").textContent = "Rezervuješ jako " + me.j + " " + me.p + " (" + me.t.replace(".", ". ") + ")" + (mineHas ? " · svůj lístek už máš" : openNow ? " · můžeš si koupit 1 lístek" : "");
      $("mt-pick").hidden = !openNow || mineHas >= MAXM;
      renderCart();
      $("mt-orders").hidden = !list.length;
      var box = $("mt-orders-list"), tokens = store("os-tokens") || {};
      box.innerHTML = "";
      list.forEach(function (o) {
        var count = o.standing + o.items.reduce(function (s, it) { return s + it.seats.length; }, 0);
        var what = o.items.map(function (it) { return "stůl " + it.table + " (místa " + it.seats.join(", ") + ")"; });
        if (o.standing) what.push(o.standing + "× na stání");
        var row = document.createElement("div");
        row.className = "mt-order";
        row.innerHTML = "<div><b>" + count + " " + ticketsWord(count) + " · " + o.amount + " Kč</b>" +
          '<span class="mt-badge ' + esc(o.status) + '">' + esc(o.status) + "</span>" +
          "<small>" + esc(what.join(" · ")) + "</small>" +
          "<small>VS " + esc(o.vs) + (o.status === "rezervace" ? " · zaplať do " + dateText(o.expiresAt) : "") + "</small></div>";
        if (o.status === "rezervace") {
          var b = document.createElement("button");
          b.type = "button"; b.className = "mt-link"; b.textContent = "Zobrazit QR kód";
          b.addEventListener("click", function () {
            showPay({ vs: o.vs, amount: o.amount, items: o.items, standing: o.standing, expiresAt: o.expiresAt, token: tokens[o.vs] || null });
          });
          row.appendChild(b);
          if (tokens[o.vs]) {
            var x = document.createElement("button");
            x.type = "button"; x.className = "mt-link danger mt-cancel-row"; x.textContent = "Zrušit rezervaci";
            x.addEventListener("click", function () {
              if (busy) return;
              if (!confirm("Opravdu zrušit tuto rezervaci? Místa se hned uvolní pro ostatní. Pokud jsi už zaplatil(a), nerušit!")) return;
              busy = true; x.disabled = true; x.textContent = "Ruším…";
              api({ action: "mrelease", vs: o.vs, token: tokens[o.vs] }).then(function (res) {
                busy = false;
                if (!res.ok) { x.disabled = false; x.textContent = "Zrušit rezervaci"; alert(res.error || OFFLINE); return; }
                var tk = store("os-tokens") || {}; delete tk[o.vs]; store("os-tokens", tk);
                refresh(); loadOrders();
              });
            });
            row.appendChild(x);
          } else {
            var n = document.createElement("small");
            n.textContent = "Zrušit jde z mobilu, kde jsi rezervoval(a). Jinak napiš organizátorům.";
            row.appendChild(n);
          }
        }
        box.appendChild(row);
      });
    });
  }

  /* ---------- obsazenost ---------- */
  function tableState(id) {
    var cap = SEATS[id.split(" ")[0]];
    var seats = (taken[id] || []).filter(function (s) { return s >= 1 && s <= cap; });
    return { cap: cap, used: seats.length, free: cap - seats.length, seats: seats };
  }
  function standingFree() { return Math.max(0, standing.cap - standing.used); }

  var lastState = "", failCount = 0, retryTimer = null;
  function hideEarly(tables) {
    var hu = (window.PLES_CONFIG || {}).hideUntil;
    if (!hu || Date.now() >= new Date(hu.at).getTime()) return tables;
    var out = {};
    Object.keys(tables).forEach(function (id) { out[id] = tables[id]; });
    hu.tables.forEach(function (id) { if (out[id]) out[id] = { cap: out[id].cap, seats: [] }; });
    return out;
  }
  function refresh() {
    return api({ action: "state" }).then(function (res) {
      if (!res.ok || !res.tables) { failCount++; set("seat-msg", failCount < 3 ? "Načítám aktuální obsazenost…" : (res.error || OFFLINE)); clearTimeout(retryTimer); retryTimer = setTimeout(refresh, failCount < 3 ? 3000 : 10000); return; }
      failCount = 0;
      res.tables = hideEarly(res.tables);
      var sig = JSON.stringify(res.tables);
      if (loaded && sig === lastState) return;
      lastState = sig; loaded = true;
      taken = {};
      Object.keys(res.tables).forEach(function (id) { taken[id] = (res.tables[id].seats || []).map(Number); });
      var st = res.tables[STANDING];
      standing = st ? { cap: Number(st.cap) || 0, used: (st.seats || []).length } : { cap: 0, used: 0 };
      // místa, která mezitím zabral někdo jiný, z výběru vyřadíme
      var dropped = false;
      Object.keys(cart).forEach(function (id) {
        var before = cart[id].length, t = taken[id] || [];
        cart[id] = cart[id].filter(function (n) { return t.indexOf(n) === -1; });
        if (cart[id].length !== before) dropped = true;
        if (!cart[id].length) delete cart[id];
      });
      if (cartStanding > standingFree()) { cartStanding = standingFree(); dropped = true; }
      set("seat-msg", "Obsazenost se aktualizuje automaticky.");
      renderFloor(currentFloor);
      if (openId) drawSeats();
      renderCart(dropped ? "Některá vybraná místa mezitím zabral někdo jiný – z výběru jsem je odebral." : "");
    });
  }

  /* ---------- plánek (stejný jako na hlavní stránce) ---------- */
  function pct(v, of) { return (v / of * 100) + "%"; }
  function add(cls, text, x, y, w, h, f) {
    var el = document.createElement("div");
    el.className = cls;
    if (text) el.textContent = text;
    el.style.left = pct(x, f.w); el.style.top = pct(y, f.h);
    if (w) el.style.width = pct(w, f.w);
    if (h) el.style.height = pct(h, f.h);
    planEl.appendChild(el);
    return el;
  }
  function renderFloor(key) {
    currentFloor = key;
    var small = mobileMQ.matches, mob = small ? MOBILE_FLOORS[key] : null;
    var f = mob || FLOORS[key], turned = small && !mob;
    if (turned && f.mob) f = Object.assign({}, f, f.mob);
    var frame = turned ? { w: f.h, h: f.w } : { w: f.w, h: f.h };
    function box(x, y, w, h) { return turned ? [f.h - y - h, x, h, w] : [x, y, w, h]; }
    planEl.innerHTML = "";
    planEl.classList.toggle("turned", small);
    planEl.classList.toggle("mobile", !!mob);
    planEl.style.aspectRatio = frame.w + " / " + frame.h;
    (f.rooms || []).forEach(function (r) { var b = box(r.x, r.y, r.w, r.h); add("room", "", b[0], b[1], b[2], b[3], frame); });
    (f.zones || []).forEach(function (z) {
      var b = box(z.x, z.y, z.w, z.h);
      var el = add("zone " + (z.cls || ""), small && z.s !== undefined ? z.s : z.t, b[0], b[1], b[2], b[3], frame);
      if (/to-gallery|to-ground/.test(z.cls || "")) {
        el.addEventListener("click", function () { switchFloor(/to-gallery/.test(z.cls) ? "gallery" : "ground"); });
      }
    });
    (f.names || []).forEach(function (n) {
      if (turned) add("hall-name", n.t, f.h - n.y - 2.4, n.x, 0, 0, frame);
      else add("hall-name", n.t, n.x, n.y, 0, 0, frame);
    });
    f.tables.forEach(function (t) {
      var id = t[0], s = tableState(id), o = t[3];
      var cx = turned ? f.h - t[2] : t[1], cy = turned ? t[1] : t[2];
      var tw = o === "v" ? f.vw : o === "h" ? f.hw : f.d * 1.15;
      var th = o === "v" ? f.vh : o === "h" ? f.hh : f.d * .7;
      if (turned && o) { var tmp = tw; tw = th; th = tmp; }
      var el = add("table" + (o === "v" ? " tall" : o === "h" ? " wide" : "") +
                   (!loaded ? " unknown" : s.free === 0 ? " full" : "") + (cart[id] && cart[id].length ? " incart" : ""),
                   "", cx, cy, tw, th, frame);
      el.style.setProperty("--p", Math.round(s.used / s.cap * 100));
      el.title = loaded ? id + " · volno " + s.free + " z " + s.cap : id;
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.innerHTML = "<span>" + id.split(" ")[1] + "</span>";
      el.addEventListener("click", function () { openTable(id); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openTable(id); }
      });
    });
  }
  function switchFloor(key) {
    document.querySelectorAll(".floor-tabs button").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.floor === key)); });
    renderFloor(key);
  }
  document.querySelectorAll(".floor-tabs button").forEach(function (b) {
    b.addEventListener("click", function () { switchFloor(b.dataset.floor); });
  });
  if (mobileMQ.addEventListener) mobileMQ.addEventListener("change", function () { renderFloor(currentFloor); });

  /* ---------- okénko se stolem ---------- */
  function seatPositions(cap) {
    var half = Math.ceil(cap / 2), pos = [];
    for (var i = 0; i < cap; i++) {
      var top = i < half, k = top ? i : i - half, n = top ? half : cap - half;
      pos.push({ x: 50 + (140 / (n + 1)) * (k + 1), y: top ? 26 : 134 });
    }
    return pos;
  }
  function openTable(id) {
    if (!loaded) return;
    openId = id;
    var s = tableState(id);
    set("mt-t-hall", HALLS[id.split(" ")[0]] + " · stůl pro " + s.cap);
    set("mt-t-title", "Stůl " + id);
    drawSeats();
    openModal("mt-table");
  }
  function drawSeats() {
    var svg = $("mt-seats"), s = tableState(openId), mine = cart[openId] || [];
    svg.innerHTML = "";
    var table = document.createElementNS(NS, "rect");
    table.setAttribute("x", 40); table.setAttribute("y", 52); table.setAttribute("width", 160); table.setAttribute("height", 56);
    table.setAttribute("rx", 8); table.setAttribute("class", "t-table");
    svg.appendChild(table);
    var label = document.createElementNS(NS, "text");
    label.setAttribute("x", 120); label.setAttribute("y", 85); label.setAttribute("class", "t-table-label");
    label.textContent = openId;
    svg.appendChild(label);
    seatPositions(s.cap).forEach(function (p, i) {
      var num = i + 1, isTaken = s.seats.indexOf(num) !== -1, isSel = mine.indexOf(num) !== -1;
      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "seat " + (isTaken ? "taken" : isSel ? "sel" : "free"));
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); c.setAttribute("r", 13);
      var t = document.createElementNS(NS, "text");
      t.setAttribute("x", p.x); t.setAttribute("y", p.y + 4.5);
      t.textContent = num;
      g.appendChild(c); g.appendChild(t);
      if (!isTaken) {
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", "Místo " + num);
        g.addEventListener("click", function () { toggleSeat(num); });
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleSeat(num); } });
      }
      svg.appendChild(g);
    });
    var note = RESNOTE[openId] ? RESNOTE[openId] : TEACH.indexOf(openId) !== -1 ? "Tento stůl je rezervovaný pro učitele." : s.free === 0 ? "Tento stůl je už celý obsazený." :
      mine.length ? "Vybráno u tohoto stolu: " + mine.length + " z " + s.free + " volných." :
      "Klepni na jedno volné (zlaté) místo. Volno " + s.free + " z " + s.cap + ".";
    set("mt-t-note", note);
    $("mt-t-all").hidden = true;   // jen 1 lístek na osobu
  }
  function toggleSeat(num) {
    var mine = cart[openId] || [], i = mine.indexOf(num);
    if (i === -1) { if (!leftM()) { renderCart(limitMsg()); return; } cart = {}; cartStanding = 0; mine = [num]; } else mine.splice(i, 1);
    if (mine.length) cart[openId] = mine; else delete cart[openId];
    drawSeats(); renderFloor(currentFloor); renderCart();
  }
  $("mt-t-all").addEventListener("click", function () {
    var s = tableState(openId), all = [];
    for (var n = 1; n <= s.cap; n++) if (s.seats.indexOf(n) === -1) all.push(n);
    var room = leftM() - (cartCount() - (cart[openId] || []).length);
    all = all.slice(0, Math.max(0, room));
    if (all.length) cart[openId] = all;
    if (room < s.free) renderCart(limitMsg());
    drawSeats(); renderFloor(currentFloor); renderCart();
  });

  /* ---------- stání ---------- */
  function renderStanding() {
    set("mt-st-count", cartStanding);
    set("mt-st-free", loaded ? "volných " + standingFree() + " z " + standing.cap : "");
    $("mt-st-minus").disabled = cartStanding <= 0;
    $("mt-st-plus").disabled = !loaded || cartStanding >= standingFree();
  }
  $("mt-st-minus").addEventListener("click", function () { if (cartStanding > 0) { cartStanding--; renderCart(); } });
  $("mt-st-plus").addEventListener("click", function () { if (cartStanding < standingFree()) { if (!leftM()) { renderCart(limitMsg()); return; } cart = {}; cartStanding = 1; renderFloor(currentFloor); renderCart(); } });

  /* ---------- souhrn ---------- */
  function cartCount() {
    return cartStanding + Object.keys(cart).reduce(function (s, id) { return s + cart[id].length; }, 0);
  }
  function renderCart(msg) {
    renderStanding();
    var n = cartCount(), list = $("mt-cart-list");
    $("mt-cart").hidden = !me || !n;
    list.innerHTML = "";
    Object.keys(cart).sort().forEach(function (id) {
      var li = document.createElement("li");
      li.innerHTML = "<span>Stůl <b>" + esc(id) + "</b> · místa " + cart[id].slice().sort(function (a, b) { return a - b; }).join(", ") + "</span>";
      var x = document.createElement("button");
      x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", "Odebrat stůl " + id);
      x.addEventListener("click", function () { delete cart[id]; renderFloor(currentFloor); renderCart(); });
      li.appendChild(x);
      list.appendChild(li);
    });
    if (cartStanding) {
      var li = document.createElement("li");
      li.innerHTML = "<span>Na stání: <b>" + cartStanding + "×</b></span>";
      list.appendChild(li);
    }
    set("mt-cart-count", n + " " + ticketsWord(n));
    set("mt-cart-sum", (n * PAY.price) + " Kč");
    if (msg !== undefined) set("mt-cart-msg", msg);
    $("mt-buy").disabled = busy || !n || n > leftM();
    if (n > leftM()) set("mt-cart-msg", limitMsg());
  }
  $("mt-clear").addEventListener("click", function () {
    cart = {}; cartStanding = 0; renderFloor(currentFloor); renderCart("");
  });

  $("mt-buy").addEventListener("click", function () {
    if (busy || !me || !cartCount()) return;
    busy = true;
    $("mt-buy").textContent = "Rezervuji…";
    renderCart("");
    var items = Object.keys(cart).map(function (id) { return id + ":" + cart[id].join(","); }).join(";");
    var snapshot = { items: Object.keys(cart).map(function (id) { return { table: id, seats: cart[id].slice() }; }), standing: cartStanding };
    holdRetry(withWho({ action: "mhold", items: items, standing: cartStanding }), 0).then(function (res) {
      busy = false;
      $("mt-buy").textContent = "Rezervovat a zobrazit QR kód";
      if (!res.ok) { renderCart("⚠️ " + (res.error || OFFLINE)); refresh(); return; }
      var tokens = store("os-tokens") || {};
      tokens[res.vs] = res.token;
      store("os-tokens", tokens);
      cart = {}; cartStanding = 0;
      renderCart("");
      showPay({ vs: res.vs, token: res.token, amount: res.amount, expiresAt: res.expiresAt, items: snapshot.items, standing: snapshot.standing, fresh: true });
      refresh(); loadOrders();
    });
  });

  /* ---------- QR platba ---------- */
  var payOrder = null;
  function showPay(o) {
    payOrder = o;
    var msg = ("PLES 4FH MATURANT " + ascii(me.j + " " + me.p)).slice(0, 60);
    var qrBox = $("mt-qr");
    if (DEMO) qrBox.textContent = "UKÁZKA: tady bude QR kód";
    else try {
      var qr = qrcode(0, "M");
      qr.addData("SPD*1.0*ACC:" + PAY.iban + "*AM:" + Number(o.amount).toFixed(2) + "*CC:CZK*X-VS:" + o.vs + "*MSG:" + msg);
      qr.make();
      qrBox.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch (e) {
      qrBox.textContent = "";
    }
    var count = o.standing + o.items.reduce(function (s, it) { return s + it.seats.length; }, 0);
    set("mt-p-kicker", o.fresh ? "Rezervováno ✓" : "Rezervace");
    set("mt-p-amount", o.amount + " Kč");
    var lines = o.items.map(function (it) { return "Stůl <b>" + esc(it.table) + "</b> · místa <b>" + it.seats.join(", ") + "</b>"; });
    if (o.standing) lines.push("Na stání: <b>" + o.standing + "×</b>");
    lines.push("Účet <b>" + esc(PAY.account) + "</b> · VS <b>" + esc(o.vs) + "</b>");
    $("mt-p-details").innerHTML = count + " " + ticketsWord(count) + "<br>" + lines.join("<br>");
    set("mt-p-note", "Naskenuj QR kód v aplikaci banky a zaplať. Místa jsou pro tebe zarezervovaná do " + dateText(o.expiresAt) +
      ". Když do té doby platba nedorazí, rezervace se zruší. Po zaplacení se rezervace sama změní na „zaplaceno“ (může to trvat i pár hodin).");
    $("mt-p-cancel").hidden = !o.token;
    openModal("mt-pay");
  }
  $("mt-p-cancel").addEventListener("click", function () {
    if (!payOrder || !payOrder.token || busy) return;
    if (!confirm("Opravdu zrušit tuto rezervaci? Místa se uvolní pro ostatní. Pokud jsi už zaplatil(a), nerušit!")) return;
    busy = true;
    api({ action: "mrelease", vs: payOrder.vs, token: payOrder.token }).then(function (res) {
      busy = false;
      if (!res.ok) { set("mt-p-note", "⚠️ " + (res.error || OFFLINE)); return; }
      var tokens = store("os-tokens") || {};
      delete tokens[payOrder.vs]; store("os-tokens", tokens);
      closeModal("mt-pay");
      refresh(); loadOrders();
    });
  });

  /* ---------- okénka ---------- */
  function openModal(id) {
    var m = $(id);
    m.hidden = false;
    document.body.style.overflow = "hidden";
    var x = m.querySelector(".mt-x"); if (x) x.focus();
  }
  function closeModal(id) {
    $(id).hidden = true;
    document.body.style.overflow = "";
    if (id === "mt-table") openId = null;
  }
  document.querySelectorAll(".mt-modal").forEach(function (m) {
    m.addEventListener("click", function (e) {
      if (e.target === m || e.target.closest("[data-close]")) closeModal(m.id);
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".mt-modal:not([hidden])").forEach(function (m) { closeModal(m.id); });
  });

  /* ---------- start ---------- */
  if (DEMO) {
    var d = document.createElement("p");
    d.className = "mt-card"; d.style.cssText = "text-align:center;font-weight:700";
    d.textContent = "UKÁZKA s vymyšlenými jmény. Nic se nerezervuje ani neplatí.";
    document.querySelector(".mt-main").prepend(d);
  }
  var OPEN_AT = new Date("2026-12-28T20:00:00+01:00").getTime(), zk = /[?&]odpocet=(\d+)/.exec(location.search);
  if (DEMO) OPEN_AT = zk ? Date.now() + zk[1] * 1000 : 0;
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function startApp() {
    $("mt-countdown").hidden = true; $("mt-who").hidden = false;
    renderFloor(currentFloor); renderCart(""); loadList(); refresh();
  }
  if (Date.now() < OPEN_AT) {
    $("mt-who").hidden = true; $("mt-countdown").hidden = false;
    (function tick() {
      var left = OPEN_AT - Date.now();
      if (left <= 0) { startApp(); return; }
      var t = Math.ceil(left / 1000);
      $("cd-h").textContent = pad2(Math.floor(t / 3600)); $("cd-m").textContent = pad2(Math.floor(t / 60) % 60); $("cd-s").textContent = pad2(t % 60);
      setTimeout(tick, left % 1000 + 5);
    })();
  } else startApp();
  setInterval(function () { if (!document.hidden) refresh(); }, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { refresh(); loadOrders(); } });
})();
