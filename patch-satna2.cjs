// šatna: nápis se vejde, VSTUP svisle uvnitř úzkého vchodu
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
const a = '{ t: "vstup", s: "", x: 120.2, y: 4.5, w: 1.6, h: 5, cls: "door" },';
const b = '{ t: "vstup", s: "", x: 120.2, y: 4, w: 1.6, h: 8, cls: "door vdoor" },';
if (p.indexOf(a) !== -1) { p = p.split(a).join(b); fs.writeFileSync("plan.js", p); }
let u = fs.readFileSync("uprava.css", "utf8");
if (u.indexOf(".zone.vdoor") === -1) {
  u += "\n/* svislý vchod do šatny maturantů + nápis šatny se vejde */\n" +
    ".plan .zone.vdoor { writing-mode: vertical-rl; text-orientation: mixed; font-size: .42rem; letter-spacing: .1em; padding: 0; overflow: hidden; }\n" +
    ".plan .zone.cloak { font-size: .58rem; letter-spacing: .04em; overflow: hidden; overflow-wrap: anywhere; padding: 3px; }\n" +
    ".plan.turned .zone.vdoor { writing-mode: horizontal-tb; font-size: .36rem; }\n" +
    ".plan.turned .zone.cloak { font-size: .44rem; letter-spacing: 0; }\n";
  fs.writeFileSync("uprava.css", u);
}
let h = fs.readFileSync("maturanti.html", "utf8"), i = fs.readFileSync("index.html", "utf8");
h = h.split("plan.js?v=21").join("plan.js?v=22").split("uprava.css?v=8").join("uprava.css?v=9");
i = i.split("plan.js?v=21").join("plan.js?v=22").split("uprava.css?v=8").join("uprava.css?v=9");
fs.writeFileSync("maturanti.html", h); fs.writeFileSync("index.html", i);
console.log("šatna2:", p.indexOf("vdoor") !== -1, i.indexOf("uprava.css?v=9") !== -1, h.indexOf("plan.js?v=22") !== -1);
