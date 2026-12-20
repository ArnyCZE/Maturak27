/* Lístky podle stolů (stoly.html) – přehled, kdo sedí u kterého stolu a na kterém místě, pro nadepisování lístků.
   Jen čte data (akce „vydej“ skriptu), nic nemění. Přihlášení stejné jako výdej (jakýkoli aktivní účet z listu Pokladní). */
(function () {
  "use strict";
  var CFG = window.PLES_CONFIG || {}, API = CFG.api;
  var SKEY = "ples-vydej-session", NKEY = "ples-vydej-name", OKEY = "ples-vydej-org", DONEKEY = "ples-stoly-hotovo";
  var HALLS = [["VS", "Velký sál"], ["LS", "Levý sál"], ["PS", "Pravý sál"], ["G", "Galerie"], ["Stání", "Stání"]];
  var state = { data: null, q: "", st: "all", hall: "all", done: {} };
  try { state.done = JSON.parse(localStorage.getItem(DONEKEY) || "{}") || {}; } catch (e) { state.done = {}; }
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function slug(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dt(ms) { var d = new Date(ms || Date.now()); return d.getDate() + ". " + (d.getMonth() + 1) + ". " + d.getHours() + ":" + pad(d.getMinutes()); }
  function words(n, a, b, c) { return n === 1 ? a : n > 1 && n < 5 ? b : c; }
  function toast(msg, bad) { var t = $("toast"); t.textContent = msg; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 4000); }
  function loading(on) { $("loading").hidden = !on; }
  function kindOf(st) { return st === "zaplaceno" ? "paid" : st === "zdarma" ? "free" : (st === "rezervace" || st === "drženo") ? "wait" : null; }
  var LABEL = { paid: "zaplaceno", free: "zdarma", wait: "čeká na platbu" };
  var HALL_IDS = HALLS.map(function (h) { return h[0]; });
  function hallOf(t) { return t === "Stání" ? "Stání" : String(t).split(" ")[0]; }
  function tableSort(a, b) {
    var ha = HALL_IDS.indexOf(hallOf(a)), hb = HALL_IDS.indexOf(hallOf(b));
    if (ha !== hb) return ha - hb;
    return (parseInt(String(a).split(" ")[1], 10) || 0) - (parseInt(String(b).split(" ")[1], 10) || 0);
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
        var k = kindOf(x.status || o.status);
        if (!k || !x.table) return;
        var t = tables[x.table] = tables[x.table] || { id: x.table, people: [] };
        var seats = (x.seats || []).slice().sort(function (a, b) { return a - b; });
        t.people.push({ name: o.buyer || "bez jména", kind: k, seats: seats, count: x.count || seats.length || 1, tickets: x.tickets || "" });
      });
    });
    var list = Object.keys(tables).sort(tableSort).map(function (id) {
      var t = tables[id];
      t.people.sort(function (a, b) { return (a.seats[0] || 99) - (b.seats[0] || 99) || a.name.localeCompare(b.name, "cs"); });
      t.hall = hallOf(id);
      return t;
    });
    return { tables: list, now: r.now };
  }

  /* ---------- vykreslení ---------- */
  function peopleOf(t) { return t.people.filter(function (p) { return state.st !== "paid" || p.kind !== "wait"; }); }
  function visibleTables() {
    var q = slug(state.q.trim());
    return state.data.tables.filter(function (t) {
      if (state.hall !== "all" && t.hall !== state.hall) return false;
      if (state.st === "todo" && state.done[t.id]) return false;
      var people = peopleOf(t);
      if (!people.length) return false;
      if (!q) return true;
      if (slug(t.id).replace(/\s+/g, "") === q.replace(/\s+/g, "")) return true;
      return people.some(function (p) { return slug(p.name).indexOf(q) !== -1; });
    });
  }
  function render() {
    var all = state.data.tables, sum = { paid: 0, free: 0, wait: 0 }, done = 0, tables = 0;
    all.forEach(function (t) {
      if (t.id !== "Stání") { tables++; if (state.done[t.id]) done++; }
      t.people.forEach(function (p) { sum[p.kind] += p.count; });
    });
    $("sum").innerHTML =
      "<span>Zaplaceno <b>" + sum.paid + "</b> lístků</span>" +
      "<span>Zdarma <b>" + sum.free + "</b></span>" +
      "<span>Čeká na platbu <b>" + sum.wait + "</b></span>" +
      "<span>Hotové stoly <b>" + done + " z " + tables + "</b></span>";
    var hallsHere = HALLS.filter(function (h) { return all.some(function (t) { return t.hall === h[0]; }); });
    $("halls").innerHTML = '<button class="chip' + (state.hall === "all" ? " on" : "") + '" data-h="all">Všechny sály</button>' +
      hallsHere.map(function (h) { return '<button class="chip' + (state.hall === h[0] ? " on" : "") + '" data-h="' + h[0] + '">' + h[1] + "</button>"; }).join("");

    var q = state.q.trim(), list = visibleTables();
    $("empty").hidden = list.length > 0;
    $("list").innerHTML = list.map(function (t) { return card(t, q); }).join("");
  }
  function hi(name, q) {
    if (!q) return esc(name);
    var i = slug(name).indexOf(slug(q));
    if (i === -1) return esc(name);
    return esc(name.slice(0, i)) + "<mark>" + esc(name.slice(i, i + q.length)) + "</mark>" + esc(name.slice(i + q.length));
  }
  function card(t, q) {
    var people = peopleOf(t);
    var cnt = people.reduce(function (a, p) { return a + p.count; }, 0);
    var hallName = (HALLS.filter(function (h) { return h[0] === t.hall; })[0] || [0, ""])[1];
    var rows = people.map(function (p) {
      var where = t.id === "Stání" || !p.seats.length ? p.count + "×" : (p.seats.length > 1 ? "místa " : "místo ") + p.seats.join(", ");
      return '<tr><td class="n">' + esc(where) + '</td><td class="nm"><b>' + hi(p.name, q) + "</b>" +
        '<span class="st ' + p.kind + '">' + LABEL[p.kind] + "</span>" +
        (p.tickets ? "<small>lístky č. " + esc(p.tickets) + "</small>" : "") + "</td></tr>";
    }).join("");
    var isDone = !!state.done[t.id];
    return '<div class="tcard' + (isDone ? " done" : "") + '"><h3>' + esc(t.id) + ' <span class="cnt">' + cnt + " " + words(cnt, "lístek", "lístky", "lístků") + "</span>" +
      '<label><input type="checkbox" data-done="' + esc(t.id) + '"' + (isDone ? " checked" : "") + "> Hotovo</label></h3>" +
      '<div class="thall">' + esc(hallName) + "</div>" +
      '<table class="seats">' + rows + "</table></div>";
  }

  $("search").addEventListener("input", function () { state.q = this.value; render(); });
  $("halls").addEventListener("click", function (e) { var b = e.target.closest("[data-h]"); if (b) { state.hall = b.dataset.h; render(); } });
  $("stfilter").addEventListener("click", function (e) {
    var b = e.target.closest("[data-st]"); if (!b) return;
    state.st = b.dataset.st;
    Array.prototype.forEach.call(this.querySelectorAll("[data-st]"), function (x) { x.classList.toggle("on", x === b); });
    render();
  });
  $("list").addEventListener("change", function (e) {
    var c = e.target.closest("[data-done]"); if (!c) return;
    if (c.checked) state.done[c.dataset.done] = Date.now(); else delete state.done[c.dataset.done];
    localStorage.setItem(DONEKEY, JSON.stringify(state.done));
    render();
  });

  start();
})();
