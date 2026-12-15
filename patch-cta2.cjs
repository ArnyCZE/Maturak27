// tlačítko „Obsazenost míst“ přesunuto z textu (kde ho překrývala animace „future“) pod hodiny
const fs = require("fs");
let h = fs.readFileSync("index.html", "utf8");
const CTA = '<div class="seats-cta"><a class="pill" href="#mista">Obsazenost míst</a></div>';
if (h.indexOf('class="seats-cta clock-cta"') === -1 && h.indexOf(CTA) !== -1) {
  h = h.replace("      " + CTA + "\n", "").replace(CTA, "");
  const a = h.indexOf('<div class="big-clock">'), b = h.indexOf("</svg>", a) + 6;
  h = h.slice(0, b) + '\n      <div class="seats-cta clock-cta"><a class="pill" href="#mista">Obsazenost míst</a></div>' + h.slice(b);
  fs.writeFileSync("index.html", h);
}
let c = fs.readFileSync("uprava.css", "utf8");
if (c.indexOf(".clock-cta") === -1) {
  c += `
/* tlačítko pod hodinami, objeví se až po úvodní animaci */
.hero .big-clock { display: flex; flex-direction: column; align-items: center; }
.hero .clock-cta { margin-top: 1.6rem; text-align: center; opacity: 0; animation: ctaIn .8s ease 2.6s forwards; }
@keyframes ctaIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@media (max-width: 700px) { .hero .clock-cta { width: 100%; margin-top: 1.2rem; } }
`;
  fs.writeFileSync("uprava.css", c);
}
h = h.replace(/uprava\.css\?v=\d+/, "uprava.css?v=15");
fs.writeFileSync("index.html", h);
console.log("cta2:", (h.match(/seats-cta/g) || []).length, h.indexOf("clock-cta") > h.indexOf('class="big-clock"'), h.indexOf("uprava.css?v=15") !== -1);
