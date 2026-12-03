// šatna maturantů výraznější: vyšší políčko, plná zlatá výplň, větší písmo
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
const a = '{ t: "Šatna maturantů", s: "Šatna mat.", x: 121, y: 3, w: 11, h: 10 },';
const b = '{ t: "Šatna maturantů", s: "Šatna maturantů", x: 121, y: 3, w: 11.5, h: 16, cls: "cloak" },';
if (p.indexOf(a) !== -1) { p = p.split(a).join(b); fs.writeFileSync("plan.js", p); }
let u = fs.readFileSync("uprava.css", "utf8");
if (u.indexOf(".zone.cloak") === -1) {
  u += "\n/* šatna maturantů – výrazně */\n" +
    ".plan .zone.cloak { background: var(--metal, #e6b84f); color: #1a1406; border: 0; font-size: .7rem; letter-spacing: .12em; line-height: 1.25; padding: 2px; z-index: 1; }\n" +
    ".plan.turned .zone.cloak { font-size: .5rem; letter-spacing: .04em; }\n";
  fs.writeFileSync("uprava.css", u);
}
let h = fs.readFileSync("maturanti.html", "utf8"), i = fs.readFileSync("index.html", "utf8");
h = h.split("plan.js?v=19").join("plan.js?v=20").split("uprava.css?v=7").join("uprava.css?v=8");
i = i.split("plan.js?v=19").join("plan.js?v=20").split("uprava.css?v=7").join("uprava.css?v=8");
fs.writeFileSync("maturanti.html", h); fs.writeFileSync("index.html", i);
console.log("šatna:", p.indexOf('cls: "cloak"') !== -1, h.indexOf("plan.js?v=20") !== -1, i.indexOf("uprava.css?v=8") !== -1);
