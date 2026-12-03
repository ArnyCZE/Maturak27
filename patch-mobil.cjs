// mobil: větší stoly a čísla na otočeném plánku, bar uvnitř sálu a hezčí
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
if (p.indexOf("mob: {") === -1) {
  p = p.replace("vw: 2.9, vh: 4.8, hw: 8, hh: 2.2,", "vw: 2.9, vh: 4.8, hw: 8, hh: 2.2,\n        mob: { vw: 3.9, hh: 3.0 },   // na mobilu (otočený plánek) širší stoly kvůli čitelným číslům");
  p = p.replace('{ t: "Bar", x: 110, y: 11.8, w: 10.5, h: 18, cls: "bar" },', '{ t: "Bar", x: 110.4, y: 12.3, w: 9.3, h: 17, cls: "bar" },');
  fs.writeFileSync("plan.js", p);
}
const line = "var f = mob || FLOORS[key], turned = small && !mob;";
["app.js", "maturanti.js"].forEach(function (file) {
  let j = fs.readFileSync(file, "utf8");
  if (j.indexOf("f.mob)") === -1 && j.indexOf(line) !== -1) {
    j = j.replace(line, line + "\n    if (turned && f.mob) f = Object.assign({}, f, f.mob);");
    fs.writeFileSync(file, j);
  }
  console.log(file, "mob:", j.indexOf("f.mob)") !== -1);
});
let u = fs.readFileSync("uprava.css", "utf8");
if (u.indexOf("/* mobil čísla */") === -1) {
  u += "\n/* mobil čísla */\n" +
    ".plan.turned .table span { font-size: .66rem !important; font-weight: 800; letter-spacing: -.03em; }\n" +
    "@media (max-width: 380px) { .plan.turned .table span { font-size: .58rem !important; } }\n" +
    "/* bar */\n" +
    ".plan .zone.bar { border: 1.5px solid rgba(230,184,79,.75); border-radius: 10px;\n" +
    "  background: linear-gradient(160deg, rgba(244,207,99,.28), rgba(154,106,18,.12) 60%, rgba(0,0,0,.2));\n" +
    "  color: var(--gold-hi); letter-spacing: .35em; font-size: .7rem; box-shadow: inset 0 0 18px rgba(244,207,99,.15); }\n" +
    ".plan .zone.bar::before { content: \"🍸\"; display: block; font-size: 1.1rem; letter-spacing: 0; margin-bottom: .2rem; }\n" +
    ".plan.turned .zone.bar { font-size: .5rem; letter-spacing: .2em; }\n" +
    ".plan.turned .zone.bar::before { font-size: .8rem; }\n";
  fs.writeFileSync("uprava.css", u);
}
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8");
  h = h.split("plan.js?v=28").join("plan.js?v=29").split("uprava.css?v=10").join("uprava.css?v=11")
       .split("app.js?v=27").join("app.js?v=28").split("maturanti.js?v=4").join("maturanti.js?v=5");
  fs.writeFileSync(f, h);
  console.log(f, h.indexOf("plan.js?v=29") !== -1, h.indexOf("uprava.css?v=11") !== -1);
});
console.log("plan mob:", p.indexOf("mob: { vw") !== -1, p.indexOf("x: 110.4") !== -1);
