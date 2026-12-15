// ovládací centrum: 3D plánek Ideonu s živou obsazeností (Gymnázium Dašická × Ideon)
const fs = require("fs");
let h = fs.readFileSync("konzole.html", "utf8");
if (h.indexOf('id="c-3d"') === -1) {
  h = h.replace("  <section class=\"grid g4\" id=\"kpis\"></section>", `  <section class="card hero3d" id="c-3d">
    <div class="h3d-text">
      <div class="crumb">Gymnázium Pardubice, Dašická × Ideon Pardubice</div>
      <h2>Ideon <span>živě</span></h2>
      <p class="sub">Přízemí v 3D, každý stůl podle obsazenosti. Pohni myší a scéna se natočí.</p>
      <div class="h3d-legend"><span><i class="l0"></i>volný</span><span><i class="l1"></i>částečně</span><span><i class="l2"></i>plný</span><span><i class="lt"></i>učitelé / zdarma</span></div>
      <div class="h3d-stats" id="h3d-stats"></div>
    </div>
    <div class="stage" id="stage"><div class="plane" id="plane"></div></div>
  </section>

  <section class="grid g4" id="kpis" style="margin-top:14px"></section>`);
  h = h.replace("</style>", `
  .hero3d { display: grid; grid-template-columns: 340px 1fr; gap: 10px; align-items: center; overflow: hidden; padding: 24px 26px; min-height: 380px;
    background: radial-gradient(600px 300px at 70% 60%, rgba(197,242,91,.10), transparent 70%), linear-gradient(180deg, rgba(255,255,255,.035), rgba(255,255,255,.01)), var(--panel); }
  .hero3d h2 { font-size: 40px; font-weight: 600; margin: 10px 0 6px; letter-spacing: -.02em; }
  .hero3d h2 span { color: var(--gold); }
  .h3d-legend { display: flex; flex-wrap: wrap; gap: 12px; margin: 16px 0; font-size: 12px; color: var(--muted); }
  .h3d-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
  .h3d-legend .l0, .t3 .f.l0 { background: #3a403c; } .h3d-legend .l1, .t3 .f.l1 { background: #e3a33b; }
  .h3d-legend .l2, .t3 .f.l2 { background: #c5f25b; } .h3d-legend .lt, .t3 .f.lt { background: #6aa6e8; }
  .h3d-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .h3d-stats div { padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,.04); border: 1px solid var(--line); }
  .h3d-stats b { display: block; font-size: 20px; } .h3d-stats small { color: var(--muted); font-size: 11px; }
  .stage { perspective: 1400px; height: 360px; display: grid; place-items: center; }
  .plane { position: relative; width: min(860px, 92%); aspect-ratio: 133 / 72; transform-style: preserve-3d;
    transform: rotateX(56deg) rotateZ(-28deg); transition: transform .25s ease-out;
    background: linear-gradient(135deg, #1b1f1d, #121413); border-radius: 10px; box-shadow: 0 40px 80px rgba(0,0,0,.6), 0 0 0 1px rgba(197,242,91,.15); }
  .plane > div { position: absolute; transform-style: preserve-3d; }
  .p3room { border: 1px solid rgba(238,240,236,.12); border-radius: 4px; background: rgba(255,255,255,.015); }
  .p3zone { border-radius: 3px; background: rgba(238,240,236,.05); display: grid; place-items: center; font-size: 9px; color: rgba(238,240,236,.45); text-align: center; overflow: hidden; }
  .p3zone.solid { background: rgba(197,242,91,.14); transform: translateZ(8px); box-shadow: 0 0 0 1px rgba(197,242,91,.35); color: var(--gold); }
  .p3zone.floor-dance { background: repeating-linear-gradient(45deg, rgba(197,242,91,.07) 0 6px, transparent 6px 12px); }
  .p3zone.bar { background: rgba(238,240,236,.1); transform: translateZ(10px); }
  .t3 .f { position: absolute; inset: 0; border-radius: 2px; }
  .t3 .f.b1 { transform: translateZ(2px); filter: brightness(.45); } .t3 .f.b2 { transform: translateZ(4px); filter: brightness(.6); }
  .t3 .f.b3 { transform: translateZ(6px); filter: brightness(.75); } .t3 .f.top { transform: translateZ(8px); box-shadow: 0 0 10px rgba(197,242,91,.0); }
  .t3 .f.top.l2 { box-shadow: 0 0 14px rgba(197,242,91,.55); }
  @media (max-width: 1100px) { .hero3d { grid-template-columns: 1fr; } .stage { height: 280px; } }
</style>`);
  h = h.replace("<script src=\"nav.js?v=1\"></script>", '<script src="plan.js?v=30"></script>\n<script src="nav.js?v=1"></script>');
  h = h.replace("    // stav lístků – donut", `    render3d(r, free);

    // stav lístků – donut`);
  h = h.replace("  function load() {", `  function render3d(r, free) {
    var P = window.IDEON_PLAN; if (!P) return;
    var f = P.floors.ground, plane = $("plane"), html = [], cfg = window.PLES_CONFIG || {}, teach = cfg.teacherTables || [], resv = cfg.reservedNotes || {};
    var freeT = {}; r.orders.forEach(function (o) { if (o.status === "zdarma") o.items.forEach(function (i) { freeT[i.table] = 1; }); });
    function pc(v, of) { return (v / of * 100).toFixed(3) + "%"; }
    function box(x, y, w, hh) { return "left:" + pc(x, f.w) + ";top:" + pc(y, f.h) + ";width:" + pc(w, f.w) + ";height:" + pc(hh, f.h); }
    (f.rooms || []).forEach(function (q) { html.push('<div class="p3room" style="' + box(q.x, q.y, q.w, q.h) + '"></div>'); });
    (f.zones || []).forEach(function (z) {
      var c = (z.cls || "").split(" ")[0];
      if (/door|nowall/.test(z.cls || "")) return;
      html.push('<div class="p3zone ' + c + '" style="' + box(z.x, z.y, z.w, z.h) + '">' + (z.w > 8 ? esc(z.s || z.t) : "") + "</div>");
    });
    var full = 0, part = 0, empty = 0;
    f.tables.forEach(function (t) {
      var id = t[0], o = t[3], s = r.tables[id] || { cap: 8, seats: [] }, used = Math.min(s.cap, s.seats.length);
      var tw = o === "v" ? f.vw : o === "h" ? f.hw : f.d * 1.15, th = o === "v" ? f.vh : o === "h" ? f.hh : f.d * .7;
      var lvl = (freeT[id] || teach.indexOf(id) !== -1 || resv[id]) && used ? "lt" : used >= s.cap ? "l2" : used ? "l1" : "l0";
      if (lvl === "l2" || lvl === "lt") full++; else if (lvl === "l1") part++; else empty++;
      html.push('<div class="t3" title="' + esc(id + " · " + used + "/" + s.cap) + '" style="' + box(t[1] - tw / 2, t[2] - th / 2, tw, th) + '">' +
        ["", "b1", "b2", "b3", "top"].map(function (k) { return '<div class="f ' + k + " " + lvl + '"></div>'; }).join("") + "</div>");
    });
    plane.innerHTML = html.join("");
    $("h3d-stats").innerHTML = '<div><b>' + full + '</b><small>plných stolů v přízemí</small></div><div><b>' + part + '</b><small>částečně obsazených</small></div>' +
      '<div><b>' + empty + '</b><small>úplně volných</small></div><div><b>' + num(free) + '</b><small>lístků zdarma</small></div>';
  }
  (function () {
    var stage = $("stage"), plane = $("plane"), idle = 0;
    stage.addEventListener("mousemove", function (e) {
      var b = stage.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      idle = Date.now();
      plane.style.transform = "rotateX(" + (56 - y * 18).toFixed(1) + "deg) rotateZ(" + (-28 + x * 30).toFixed(1) + "deg)";
    });
    setInterval(function () {
      if (Date.now() - idle < 4000 || document.hidden) return;
      var t = Date.now() / 4000;
      plane.style.transform = "rotateX(" + (54 + Math.sin(t) * 3).toFixed(1) + "deg) rotateZ(" + (-28 + Math.sin(t * .7) * 8).toFixed(1) + "deg)";
    }, 250);
  })();
  function load() {`);
  fs.writeFileSync("konzole.html", h);
}
console.log("3d:", h.indexOf('id="c-3d"') !== -1, h.indexOf("function render3d") !== -1, h.indexOf("render3d(r, free)") !== -1, h.indexOf("plan.js?v=30") !== -1);
