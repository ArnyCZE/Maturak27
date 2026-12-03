// úprava plánku podle Arnošta (3. 12.): účinkující + fotokoutek vlevo, šatna maturantů a vstup nahoru doprava,
// levé schody klikací na galerii; stůl VS 5 pro zvukaře
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
function rep(a, b) { if (p.indexOf(a) !== -1) p = p.split(a).join(b); }
rep('{ t: "Schody na galerii", s: "Schody", x: 2.5, y: 3, w: 15, h: 6, cls: "stairs" },',
    '{ t: "Schody na galerii ↑", s: "Schody ↑", x: 2.5, y: 3, w: 15, h: 6, cls: "stairs to-gallery" },');
rep('{ t: "Toalety pro účinkující", s: "WC účink.", x: 2.5, y: 20, w: 12, h: 4.8 },\n' +
    '          { t: "Šatna účinkujících 1", s: "Šatna 1", x: 2.5, y: 24.8, w: 12, h: 4.9 },\n' +
    '          { t: "Šatna účinkujících 2", s: "Šatna 2", x: 2.5, y: 29.7, w: 12, h: 6.4 },',
    '{ t: "Účinkující (WC + šatny)", s: "Účink.", x: 2.5, y: 11, w: 12, h: 18.5 },\n' +
    '          { t: "Fotokoutek", s: "Foto", x: 2.5, y: 30.5, w: 12, h: 6.5, cls: "photo" },');
rep('{ t: "Schody na galerii ↑", s: "Schody ↑", x: 95, y: 3.4, w: 37, h: 6.2, cls: "stairs to-gallery" },',
    '{ t: "Schody na galerii ↑", s: "Schody ↑", x: 95, y: 3.4, w: 24.5, h: 6.2, cls: "stairs to-gallery" },');
rep('{ t: "Šatna maturantů (pod schody)", s: "Šatna mat.", x: 121, y: 9.6, w: 11, h: 20.2 },',
    '{ t: "Šatna maturantů", s: "Šatna mat.", x: 121, y: 3, w: 11, h: 10 },');
rep('{ t: "vstup", s: "", x: 120.2, y: 17, w: 1.6, h: 6, cls: "door" },',
    '{ t: "vstup", s: "", x: 120.2, y: 4.5, w: 1.6, h: 5, cls: "door" },');
fs.writeFileSync("plan.js", p);
console.log("plan2:", p.indexOf("Fotokoutek") !== -1, p.indexOf('x: 2.5, y: 3, w: 15, h: 6, cls: "stairs to-gallery"') !== -1,
  p.indexOf('"Šatna maturantů", s: "Šatna mat.", x: 121, y: 3') !== -1, p.indexOf("x: 120.2, y: 4.5") !== -1, p.indexOf("w: 24.5") !== -1);

// zvukař: hláška u stolu VS 5 (config.reservedNotes), před hláškou pro učitele
const R = 'var RESNOTE = (window.PLES_CONFIG && window.PLES_CONFIG.reservedNotes) || {};';
["maturanti.js", "app.js"].forEach(function (f) {
  let j = fs.readFileSync(f, "utf8");
  if (j.indexOf("reservedNotes") === -1) {
    j = j.replace("var TEACH = ", R + "\n  var TEACH = ");
    j = j.split('TEACH.indexOf(openId) !== -1 ? "Tento stůl je rezervovaný pro učitele."').join('RESNOTE[openId] ? RESNOTE[openId] : TEACH.indexOf(openId) !== -1 ? "Tento stůl je rezervovaný pro učitele."');
    j = j.split('else if (TEACH.indexOf(openId) !== -1) noteEl').join('else if (RESNOTE[openId]) noteEl.textContent = RESNOTE[openId];\n    else if (TEACH.indexOf(openId) !== -1) noteEl');
    fs.writeFileSync(f, j);
  }
  console.log(f, "zvukař:", (j.match(/RESNOTE\[openId\]/g) || []).length);
});
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace("maturanti.js?v=3", "maturanti.js?v=4").replace("config.js?v=17", "config.js?v=18").replace("plan.js?v=18", "plan.js?v=19").replace("maturanti.css?v=1", "maturanti.css?v=2");
fs.writeFileSync("maturanti.html", h);
let i = fs.readFileSync("index.html", "utf8");
i = i.split("app.js?v=26").join("app.js?v=27").split("config.js?v=17").join("config.js?v=18").split("plan.js?v=18").join("plan.js?v=19").split("uprava.css?v=6").join("uprava.css?v=7");
fs.writeFileSync("index.html", i);
h = h.split("uprava.css?v=6").join("uprava.css?v=7"); fs.writeFileSync("maturanti.html", h);
let u = fs.readFileSync("uprava.css", "utf8");
if (u.indexOf(".zone.photo") === -1) {
  u += "\n/* fotokoutek na plánku */\n.plan .zone.photo { border-style: solid; background: rgba(230,184,79,.14); color: var(--gold-hi); }\n";
  fs.writeFileSync("uprava.css", u);
}
console.log("verze:", h.indexOf("plan.js?v=19") !== -1, i.indexOf("plan.js?v=19") !== -1, i.indexOf("uprava.css?v=7") !== -1);
