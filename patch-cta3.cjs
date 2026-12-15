// oprava: tlačítko pod hodinami se vložilo DOVNITŘ obrázku hodin (za vnořený svg koně) → hodiny bez loga, čísel a ručiček.
// Teď za celý obrázek hodin a bez změny rozložení hodin. Starší patch-topbar vkládá původní tlačítko do textu – to se tu vždy odstraní.
const fs = require("fs");
const CTA = '<div class="seats-cta clock-cta"><a class="pill" href="#mista">Obsazenost míst</a></div>';
const OLD = '<div class="seats-cta"><a class="pill" href="#mista">Obsazenost míst</a></div>';
let h = fs.readFileSync("index.html", "utf8");
h = h.split("\n      " + OLD).join("").split(OLD).join("");
h = h.split("\n      " + CTA).join("").split(CTA).join("");
const bc = h.indexOf('<div class="big-clock">');
const hint = h.indexOf('<a class="scroll-hint', bc);
const end = h.lastIndexOf("</svg>", hint) + 6;
h = h.slice(0, end) + "\n      " + CTA + h.slice(end);
h = h.replace(/uprava\.css\?v=\d+/, "uprava.css?v=16");
fs.writeFileSync("index.html", h);

let c = fs.readFileSync("uprava.css", "utf8");
c = c.replace(".hero .big-clock { display: flex; flex-direction: column; align-items: center; }\n", "");
c = c.replace(".hero .clock-cta { margin-top: 1.6rem; text-align: center; opacity: 0; animation: ctaIn .8s ease 2.6s forwards; }",
  ".hero .big-clock { position: relative; }\n.hero .clock-cta { position: absolute; left: 50%; top: 100%; margin-top: 1rem; white-space: nowrap; opacity: 0; transform: translateX(-50%); animation: ctaIn .8s ease 2.6s forwards; }");
c = c.replace("@keyframes ctaIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }",
  "@keyframes ctaIn { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }");
c = c.replace("@media (max-width: 700px) { .hero .clock-cta { width: 100%; margin-top: 1.2rem; } }",
  "@media (max-width: 700px) { .hero .clock-cta { position: static; transform: none; margin-top: 1.2rem; text-align: center; animation-name: ctaInM; } @keyframes ctaInM { from { opacity: 0; } to { opacity: 1; } } }");
fs.writeFileSync("uprava.css", c);

const inner = h.slice(bc, h.indexOf('<a class="scroll-hint', bc));
console.log("cta3: tlačítek", (h.match(/clock-cta/g) || []).length, "| staré v textu:", h.indexOf(OLD) !== -1, "| za koncem svg:", inner.lastIndexOf("</svg>") < inner.indexOf("clock-cta"),
  "| css:", c.indexOf("top: 100%") !== -1);
