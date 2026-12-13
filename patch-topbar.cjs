// horní lišta na hlavní stránce: Obsazenost míst + Rezervace pro maturanty
const fs = require("fs");
let h = fs.readFileSync("index.html", "utf8");
if (h.indexOf('class="topbar"') === -1) {
  h = h.replace("<body>\n", '<body>\n\n<nav class="topbar" aria-label="Rychlé odkazy">\n' +
    '  <a href="#mista">Obsazenost míst</a>\n' +
    '  <a href="maturanti.html" class="tb-gold">Rezervace pro maturanty</a>\n' +
    '</nav>\n');
}
h = h.replace(/uprava\.css\?v=\d+/, "uprava.css?v=12");
fs.writeFileSync("index.html", h);
let u = fs.readFileSync("uprava.css", "utf8");
if (u.indexOf(".topbar") === -1) {
  u += "\n/* horní lišta s odkazy na obsazenost a rezervace */\n" +
    ".topbar { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 60; display: flex; gap: .5rem;\n" +
    "  padding: .35rem; background: rgba(0,0,0,.72); border: 1px solid rgba(230,184,79,.4); border-radius: 999px;\n" +
    "  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); box-shadow: 0 6px 24px rgba(0,0,0,.5); }\n" +
    ".topbar a { color: var(--gold-mid, #f4cf63); text-decoration: none; font-family: \"Montserrat\", sans-serif; font-weight: 600;\n" +
    "  font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; padding: .55rem 1rem; border-radius: 999px; white-space: nowrap;\n" +
    "  transition: background .2s, color .2s; }\n" +
    ".topbar a:hover { background: rgba(230,184,79,.15); }\n" +
    ".topbar a.tb-gold { background: var(--gold, #e6b84f); color: #14100a; }\n" +
    ".topbar a.tb-gold:hover { background: var(--gold-hi, #fff1b8); }\n" +
    "@media (max-width: 520px) { .topbar { top: 8px; gap: .25rem; } .topbar a { font-size: .6rem; letter-spacing: .06em; padding: .5rem .7rem; } }\n";
  fs.writeFileSync("uprava.css", u);
}
console.log("topbar:", h.indexOf('class="topbar"') !== -1, h.indexOf("uprava.css?v=12") !== -1, u.indexOf(".topbar") !== -1);
