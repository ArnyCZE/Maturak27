// levá strana: LS 44 a 45 pryč → fotokoutek na jejich místě, zeď mezi nimi a Levým sálem pryč
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
function rep(a, b) { if (p.indexOf(a) !== -1) p = p.split(a).join(b); else console.log("NENALEZENO:", a.slice(0, 60)); }
if (p.indexOf("nowall") === -1) {
  rep('colAt("LS", [44, 45, 46, 47, 48, 49, 50], 7.4, [40.1, 43.4, 46.7, 50, 53.4, 56.7, 60.1], "h"),',
      'colAt("LS", [46, 47, 48, 49, 50], 7.4, [46.7, 50, 53.4, 56.7, 60.1], "h"),   // na místě LS 44 a 45 je fotokoutek');
  rep('{ t: "Zázemí účinkujících", s: "Zázemí účink.", x: 2.5, y: 11, w: 12, h: 18.5 },\n' +
      '          { t: "Fotokoutek", s: "Foto", x: 2.5, y: 30.5, w: 12, h: 6.5, cls: "photo" },',
      '{ t: "Zázemí účinkujících", s: "Zázemí účink.", x: 2.5, y: 11, w: 12, h: 25 },\n' +
      '          { t: "", x: 1.2, y: 43.2, w: 19.1, h: 2.2, cls: "nowall" },\n' +
      '          { t: "Fotokoutek", s: "Foto", x: 2.5, y: 38.6, w: 10, h: 6.6, cls: "photo" },');
  fs.writeFileSync("plan.js", p);
}
let u = fs.readFileSync("uprava.css", "utf8");
if (u.indexOf(".zone.nowall") === -1) {
  u += "\n/* bez zdi mezi levou stranou a Levým sálem */\n.plan .zone.nowall { border: 0; background: #050403; border-radius: 0; pointer-events: none; }\n";
  fs.writeFileSync("uprava.css", u);
}
let h = fs.readFileSync("maturanti.html", "utf8"), i = fs.readFileSync("index.html", "utf8");
h = h.split("plan.js?v=23").join("plan.js?v=24").split("uprava.css?v=9").join("uprava.css?v=10");
i = i.split("plan.js?v=23").join("plan.js?v=24").split("uprava.css?v=9").join("uprava.css?v=10");
fs.writeFileSync("maturanti.html", h); fs.writeFileSync("index.html", i);
console.log("levý:", p.indexOf('"LS", [46, 47') !== -1, p.indexOf("nowall") !== -1, (p.match(/Fotokoutek/g) || []).length, i.indexOf("plan.js?v=24") !== -1);
