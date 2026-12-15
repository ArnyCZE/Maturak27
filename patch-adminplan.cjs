// admin: plánek sálu s obsazeností stolů (jen pro čtení, klik na stůl = vyhledá jeho rezervace)
const fs = require("fs");
let h = fs.readFileSync("admin.html", "utf8");
if (h.indexOf('id="aplan"') === -1) {
  h = h.replace('    <!-- rezervace -->', `    <!-- plánek -->
    <section class="panel">
      <div class="panel-head">
        <h2>Plánek obsazenosti</h2>
        <div class="tools ptabs" id="aplan-tabs">
          <button class="chip on" data-f="ground">Přízemí</button>
          <button class="chip" data-f="gallery">Galerie</button>
        </div>
      </div>
      <div class="aplan-wrap"><svg id="aplan" class="aplan" xmlns="http://www.w3.org/2000/svg"></svg></div>
      <div class="alegend">
        <span><i class="l0"></i>volný stůl</span><span><i class="l1"></i>částečně obsazený</span>
        <span><i class="l2"></i>plný</span><span><i class="lt"></i>učitelé / zdarma</span>
        <span class="muted">Klikni na stůl a dole se ukážou jeho rezervace.</span>
      </div>
    </section>

    <!-- rezervace -->`);
  h = h.replace('<script src="admin.js', '<script src="plan.js?v=30"></script>\n<script src="admin.js');
}
h = h.replace(/admin\.js\?v=\d+/, "admin.js?v=5").replace(/admin\.css\?v=\d+/, "admin.css?v=4");
fs.writeFileSync("admin.html", h);

let s = fs.readFileSync("admin.js", "utf8");
if (s.indexOf("function renderPlan") === -1) {
  const fn = String.raw`  var planFloor = "ground";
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
`;
  s = s.replace("  function filtered(ignoreStatus) {", fn + "  function filtered(ignoreStatus) {");
  s = s.replace("function render() { renderHealth(); renderKpis(); renderHalls();", "function render() { renderHealth(); renderKpis(); renderHalls(); renderPlan();");
  // přesné hledání stolu (aby „VS 1“ nenašlo i VS 10–19)
  s = s.replace("      if (!q) return true;\n", "      if (!q) return true;\n      if (state.tableExact && state.q === state.tableExact) return o.items.some(function (i) { return i.table === state.tableExact; });\n");
  s = s.replace('$("search").addEventListener("input", function () { state.q = this.value;', '$("search").addEventListener("input", function () { state.q = this.value; state.tableExact = null;');
  fs.writeFileSync("admin.js", s);
}
let c = fs.readFileSync("admin.css", "utf8");
if (c.indexOf(".aplan") === -1) {
  c += `
/* plánek obsazenosti */
.aplan-wrap{overflow-x:auto;background:#0f0d0a;border:1px solid var(--line);border-radius:8px;padding:10px}
.aplan{display:block;width:100%;min-width:760px;height:auto}
.p-room{fill:#17140f;stroke:#4a4132;stroke-width:.25}
.p-zone{fill:rgba(155,145,125,.08);stroke:rgba(155,145,125,.25);stroke-width:.15}
.z-solid{fill:rgba(230,184,79,.14);stroke:rgba(230,184,79,.4)}
.z-floor-dance{fill:rgba(230,184,79,.05);stroke:rgba(230,184,79,.25);stroke-dasharray:.8 .5}
.z-void{fill:#0f0d0a;stroke:none}
.z-door{fill:rgba(63,178,127,.25);stroke:none}
.z-cloak,.z-bar{fill:rgba(230,184,79,.1)}
.z-nowall{fill:#17140f;stroke:none}
.p-zt{fill:var(--muted);font-size:1.5px;text-anchor:middle;font-family:Inter,sans-serif}
.p-name{fill:var(--gold);font-size:1.6px;font-weight:600;font-family:Inter,sans-serif}
.p-table{cursor:pointer}
.p-table rect{stroke-width:.18}
.p-table.l0 rect{fill:#26211a;stroke:#6b604c}
.p-table.l1 rect{fill:#26211a;stroke:var(--amber)}
.p-table.l1 .p-fill{fill:rgba(227,163,59,.55);stroke:none}
.p-table.l2 rect{fill:var(--green);stroke:var(--green)}
.p-table.lt rect{fill:var(--blue);stroke:var(--blue)}
.p-table.lt .p-fill{fill:rgba(255,255,255,.25);stroke:none}
.p-table.lx rect{fill:transparent;stroke:#3a3327;stroke-dasharray:.4 .3}
.p-table:hover rect{stroke:var(--gold-hi);stroke-width:.35}
.p-tn{fill:#f2ecdf;font-size:1.45px;font-weight:700;text-anchor:middle;font-family:Inter,sans-serif;pointer-events:none}
.p-table.l2 .p-tn,.p-table.lt .p-tn{fill:#0b0a08}
.alegend{display:flex;flex-wrap:wrap;gap:14px;margin-top:10px;font-size:13px;color:var(--muted);align-items:center}
.alegend i{display:inline-block;width:14px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px;border:1px solid}
.alegend .l0{background:#26211a;border-color:#6b604c}.alegend .l1{background:rgba(227,163,59,.55);border-color:var(--amber)}
.alegend .l2{background:var(--green);border-color:var(--green)}.alegend .lt{background:var(--blue);border-color:var(--blue)}
.ptabs .chip.on{background:var(--gold);color:#17130a;border-color:var(--gold)}
`;
  fs.writeFileSync("admin.css", c);
}
console.log("adminplan:", h.indexOf('id="aplan"') !== -1, h.indexOf("plan.js?v=30") !== -1, s.indexOf("renderPlan();") !== -1, s.indexOf("state.tableExact = null") !== -1);
