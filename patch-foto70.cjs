// stůl PS 70 zrušen → fotokoutek
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
const a = 'at("PS", [66, 67, 68, 69, 70], [80.9, 86.4, 97.4, 105.9, 113.9], 48.4, "v"),';
const b = 'at("PS", [66, 67, 68, 69], [80.9, 86.4, 97.4, 105.9], 48.4, "v"),   // na místě PS 70 je fotokoutek';
if (p.indexOf(a) !== -1) {
  p = p.split(a).join(b);
  p = p.replace('{ t: "Fotokoutek", s: "Foto", x: 2.5, y: 30.5, w: 12, h: 6.5, cls: "photo" },',
    '{ t: "Fotokoutek", s: "Foto", x: 2.5, y: 30.5, w: 12, h: 6.5, cls: "photo" },\n' +
    '          { t: "Fotokoutek", s: "Foto", x: 109.5, y: 44.8, w: 9, h: 7.4, cls: "photo" },');
  fs.writeFileSync("plan.js", p);
}
let h = fs.readFileSync("maturanti.html", "utf8"), i = fs.readFileSync("index.html", "utf8");
h = h.split("plan.js?v=20").join("plan.js?v=21"); i = i.split("plan.js?v=20").join("plan.js?v=21");
fs.writeFileSync("maturanti.html", h); fs.writeFileSync("index.html", i);
console.log("foto70:", p.indexOf('"PS", [66, 67, 68, 69],') !== -1, (p.match(/Fotokoutek/g) || []).length, i.indexOf("plan.js?v=21") !== -1);
