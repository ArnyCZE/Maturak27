(function () {
  "use strict"; if (location.search === "?nahled") document.querySelector(".navrh").hidden = true;
  var $ = function (i) { return document.getElementById(i); }, NS = "http://www.w3.org/2000/svg", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function el(t, a, p, txt) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (txt !== undefined) e.textContent = txt; if (p) p.appendChild(e); return e; }
  function put(node, v) { v = String(v); if (node.textContent === v) return; node.textContent = ""; var s = document.createElement("span"); s.className = "pop"; s.textContent = v; node.appendChild(s); }

  /* hodiny a odpočet */
  for (var i = 0; i < 60; i++) if (i % 15) el("line", { x1: 200, x2: 200, y1: i % 5 ? 14 : 16, y2: i % 5 ? 22 : 36, class: "t" + (i % 5 ? "" : " h"), transform: "rotate(" + i * 6 + " 200 200)" }, $("rysky"));
  var START = new Date("2027-01-30T18:00:00+01:00").getTime(), cells = {}; document.querySelectorAll("#odpocet dd").forEach(function (d) { cells[d.dataset.k] = d; });
  function tick() {
    var n = new Date(), h = n.getHours(), m = n.getMinutes(), s = n.getSeconds(); $("rh").style.transform = "rotate(" + (h % 12 * 30 + m / 2) + "deg)"; $("rm").style.transform = "rotate(" + (m * 6 + s / 10) + "deg)"; $("rs").style.transform = "rotate(" + s * 6 + "deg)"; if (calm) $("rs").style.display = "none";
    var r = Math.max(0, Math.floor((START - n) / 1000)); put(cells.d, Math.floor(r / 86400)); put(cells.h, Math.floor(r / 3600) % 24); put(cells.m, Math.floor(r / 60) % 60); put(cells.s, r % 60);
  }
  tick(); setInterval(tick, 1000);

  /* plánek */
  var PLAN = window.IDEON_PLAN, TEACH = ["VS 10", "VS 14", "VS 18", "VS 22", "VS 26"], NOTE = { "VS 5": "Tento stůl je pro zvukaře." }, taken = null, floor = "ground", sel = null, mq = matchMedia("(max-width: 700px)");
  function state(id) { var cap = PLAN.seats[id.split(" ")[0]], t = taken && taken[id] || { seats: [], used: 0 }, used = Math.min(cap, Math.max(t.used, t.seats.length)); return { cap: cap, free: cap - used, seats: t.seats, guess: t.used > t.seats.length }; }
  function word(n) { return n === 1 ? "volné místo" : n > 1 && n < 5 ? "volná místa" : "volných míst"; }
  function draw(anim) {
    var small = mq.matches, mob = small && PLAN.mobile[floor], f = mob || PLAN.floors[floor], turn = small && !mob, W = turn ? f.h : f.w, H = turn ? f.w : f.h;
    var B = function (x, y, w, h) { return turn ? [f.h - y - h, x, h, w] : [x, y, w, h]; }, svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "group", "aria-label": "Plánek stolů" });
    f.rooms.forEach(function (r) { var b = B(r.x, r.y, r.w, r.h); el("rect", { x: b[0], y: b[1], width: b[2], height: b[3], class: "room", rx: 1 }, svg); });
    f.zones.forEach(function (z) { if (/void|nowall|door|faded/.test(z.cls || "") || !z.t) return; var b = B(z.x, z.y, z.w, z.h); el("rect", { x: b[0], y: b[1], width: b[2], height: b[3], class: "zone", rx: .8 }, svg); var t = (b[2] < 16 || small) && z.s ? z.s : z.t, fit = t.length * (small ? 1.35 : 1.02) < b[2]; t = t.replace(/\s*[↑↓]/g, ""); el("text", { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, class: "zt", transform: fit ? "" : "rotate(-90 " + (b[0] + b[2] / 2) + " " + (b[1] + b[3] / 2) + ")" }, svg, t); });
    f.tables.forEach(function (t) {
      var w = t[3] === "v" ? f.vw : t[3] === "h" ? f.hw : f.d * 1.15, h = t[3] === "v" ? f.vh : t[3] === "h" ? f.hh : f.d * .7; if (turn && f.mob) { if (t[3] === "v") w = f.mob.vw; if (t[3] === "h") h = f.mob.hh; }
      var b = B(t[1] - w / 2, t[2] - h / 2, w, h), s = state(t[0]), g = el("g", { class: "tb " + (!taken ? "" : s.free === 0 ? "n" : s.free < 3 ? "p" : "") + (sel === t[0] ? " on" : ""), tabindex: 0, role: "button", "aria-label": "Stůl " + t[0] + (taken ? ", " + s.free + " " + word(s.free) : "") }, svg);
      el("rect", { x: b[0], y: b[1], width: b[2], height: b[3], rx: .5 }, g); el("text", { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 }, g, t[0].split(" ")[1]);
      var go = function () { sel = t[0]; svg.querySelectorAll(".on").forEach(function (q) { q.classList.remove("on"); }); g.classList.add("on"); detail(); }; g.addEventListener("click", go); g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    var p = $("plan"); p.className = "plan" + (floor === "gallery" ? " g" : ""); p.replaceChildren(svg); if (anim) svg.classList.add("unblur");
  }
  function detail() {
    var box = $("stul"); box.replaceChildren(); if (!sel) { var q = document.createElement("p"); q.className = "mut"; q.textContent = "Zatím nemáš vybraný stůl."; box.appendChild(q); return; }
    var s = state(sel), h = document.createElement("h3"), p = document.createElement("p"); h.textContent = "Stůl " + sel; p.className = "mut"; p.textContent = NOTE[sel] || (TEACH.indexOf(sel) >= 0 ? "Stůl je rezervovaný pro učitele." : PLAN.halls[sel.split(" ")[0]] + ", " + s.free + " " + word(s.free)); box.append(h, p);
    if (taken && !NOTE[sel]) { var z = document.createElement("div"); z.className = "zidle unblur"; for (var i = 1; i <= s.cap; i++) { if (i === 5) z.appendChild(document.createElement("i")); var c = document.createElement("span"), n = s.seats.indexOf(i) >= 0 || (s.guess && i > s.free); if (n) c.className = "n"; c.textContent = i; c.title = n ? "obsazené" : "volné"; z.appendChild(c); } box.appendChild(z); }
  }
  function csv(t) { return t.trim().split(/\r?\n/).map(function (l) { var o = [], c = "", q = false; for (var i = 0; i < l.length; i++) { var x = l[i]; if (x === '"') { if (q && l[i + 1] === '"') { c += x; i++; } else q = !q; } else if (x === "," && !q) { o.push(c); c = ""; } else c += x; } o.push(c); return o; }); }
  function load() {
    return fetch("https://docs.google.com/spreadsheets/d/18tbTqbiRGQaAFtXcp2peYWdz93SIBP-x7r0L-sKOW_0/gviz/tq?tqx=out:csv&sheet=Web", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (x) {
      var rows = csv(x), T = {}, first = !taken; if (String(rows.shift()[0]).trim() !== "Stůl") throw 0; rows.forEach(function (r) { if (r[0]) T[r[0].trim()] = { used: parseInt(r[3], 10) || 0, cap: parseInt(r[2], 10) || 0, seats: String(r[5] || "").split(",").map(Number).filter(Boolean) }; });
      taken = T; var free = 0; ["ground", "gallery"].forEach(function (k) { PLAN.floors[k].tables.forEach(function (t) { free += state(t[0]).free; }); }); var st = T["Stání"]; put($("volno"), free); $("popis").textContent = word(free) + " u stolů" + (st && st.cap ? " a " + Math.max(0, st.cap - st.used) + " na stání" : ""); draw(first); detail();
    }).catch(function () { if (taken) return; $("volno").textContent = "–"; $("popis").textContent = "Obsazenost se teď nepodařilo načíst. Zkus to za chvíli."; draw(true); detail(); });
  }
  document.querySelectorAll(".patra button").forEach(function (b) { b.addEventListener("click", function () { floor = b.dataset.f; sel = null; document.querySelectorAll(".patra button").forEach(function (q) { q.setAttribute("aria-pressed", q === b); }); b.parentNode.classList.toggle("dva", floor === "gallery"); draw(true); detail(); }); });
  mq.addEventListener("change", function () { draw(); }); detail(); load(); setInterval(function () { if (!document.hidden) load(); }, 60000);

  /* sponzoři */
  fetch("sponzori.json").then(function (r) { return r.json(); }).then(function (l) { l.forEach(function (s) { var li = document.createElement("li"), a = document.createElement(s.u ? "a" : "div"); if (s.u) { a.href = s.u; a.target = "_blank"; a.rel = "noopener"; } if (s.d) a.className = "tm"; if (s.l) { var i = new Image(); i.src = "loga/" + s.l; i.alt = s.n; i.loading = "lazy"; a.appendChild(i); } else a.textContent = s.n; li.appendChild(a); $("loga").appendChild(li); }); });
})();
