// 3D v3: společné CSS, nová verze modulu v ovládacím centru + sekce „Ideon ve 3D“ na hlavní stránce
const fs = require("fs");
const IMAP = '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>';
let k = fs.readFileSync("konzole.html", "utf8");
if (k.indexOf("ideon3d.css") === -1) k = k.replace("</head>", '<link rel="stylesheet" href="ideon3d.css?v=1">\n</head>');
k = k.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=2");
k = k.replace("Táhni myší, kolečkem přibližuj.", "Klikni na stůl a uvidíš místa i kdo si je zarezervoval.");
fs.writeFileSync("konzole.html", k);

let h = fs.readFileSync("index.html", "utf8");
if (h.indexOf('id="ideon3d"') === -1) {
  const sec = `<section class="ideon3d" id="ideon3d">
    <div class="wrap">
      <h2>Ideon ve 3D</h2>
      <p class="i3-lead">Prohlédni si sál, jak bude vypadat na plese, i s živou obsazeností stolů. Klikni na stůl a uvidíš volná místa.</p>
      <div class="stage3" id="stage3" data-public="1"></div>
    </div>
  </section>

  `;
  h = h.replace('<section class="tickets" id="vstupenky">', sec + '<section class="tickets" id="vstupenky">');
  h = h.replace("</head>", '<link rel="stylesheet" href="ideon3d.css?v=1">\n</head>');
  h = h.replace("</body>", IMAP + '\n<script type="module" src="ideon3d.mjs?v=2"></script>\n</body>');
}
h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=2");
fs.writeFileSync("index.html", h);
console.log("3d3:", k.indexOf("ideon3d.css") !== -1, k.indexOf("ideon3d.mjs?v=2") !== -1, "| index:", h.indexOf('id="ideon3d"') !== -1, h.indexOf("importmap") !== -1, (h.match(/importmap/g) || []).length,
  h.indexOf("plan.js") !== -1, h.indexOf("config.js") !== -1, h.indexOf('id="ideon3d"') < h.indexOf('id="vstupenky"'));
