// ovládací centrum: CSS 3D nahrazeno opravdovou 3D scénou (three.js) – ovládání myší/prsty, galerie, lidé, výzdoba
const fs = require("fs");
let h = fs.readFileSync("konzole.html", "utf8");
if (h.indexOf('id="stage3"') === -1) {
  h = h.replace('<div class="stage" id="stage"><div class="plane" id="plane"></div></div>', '<div class="stage3" id="stage3"></div>');
  h = h.replace("Přízemí v 3D, každý stůl podle obsazenosti. Pohni myší a scéna se natočí.",
    "Přízemí i galerie ve 3D, stoly podle obsazenosti, u stolů hosté, na parketu tančí maturanti. Táhni myší, kolečkem přibližuj.");
  // staré natáčení CSS scény pryč (prvky už neexistují)
  const a = h.indexOf('  (function () {\n    var stage = $("stage")');
  if (a !== -1) { const b = h.indexOf("  function load() {", a); h = h.slice(0, a) + h.slice(b); }
  h = h.replace('plane.innerHTML = html.join("");', 'window.__ideon = { tables: r.tables, orders: r.orders }; window.dispatchEvent(new Event("ideon-data"));');
  h = h.replace("</style>", `
  .hero3d { grid-template-columns: 300px 1fr !important; }
  .stage3 { position: relative; height: 560px; border-radius: 16px; overflow: hidden; background: radial-gradient(ellipse at 50% 40%, #1d1a12, #0c0d0d 70%); }
  .stage3 canvas { display: block; cursor: grab; touch-action: none; }
  .stage3:fullscreen { height: 100vh; border-radius: 0; }
  .s3-ui { position: absolute; top: 12px; right: 12px; display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; max-width: 90%; }
  .s3-ui button { font: inherit; font-size: 12px; font-weight: 500; padding: .4rem .7rem; border-radius: 10px; cursor: pointer;
    background: rgba(12,13,13,.7); color: var(--text); border: 1px solid rgba(212,175,55,.3); backdrop-filter: blur(8px); }
  .s3-ui button.on { background: var(--goldgrad, #d4af37); color: #1a1306; border-color: #d4af37; }
  .s3-hint { position: absolute; left: 14px; bottom: 12px; font-size: 11px; color: var(--muted); background: rgba(12,13,13,.6); padding: 4px 8px; border-radius: 8px; }
  .s3-tip { position: absolute; pointer-events: none; padding: 6px 10px; border-radius: 10px; font-size: 12px; background: rgba(12,13,13,.92); border: 1px solid #d4af37; }
  .s3-err { color: var(--muted); text-align: center; padding-top: 200px; }
  @media (max-width: 1100px) { .hero3d { grid-template-columns: 1fr !important; } .stage3 { height: 420px; } }
</style>`);
  h = h.replace('<script src="nav.js?v=1"></script>', '<script src="nav.js?v=1"></script>\n<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>\n<script type="module" src="ideon3d.mjs?v=1"></script>');
  fs.writeFileSync("konzole.html", h);
}
console.log("3d2:", h.indexOf('id="stage3"') !== -1, h.indexOf('$("stage")') === -1, h.indexOf("ideon-data") !== -1, h.indexOf("ideon3d.mjs") !== -1, h.indexOf('id="plane"') === -1);
