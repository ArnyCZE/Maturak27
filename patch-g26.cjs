// G 26 zrušen → projekce (spojená s projekcí na místě G 27)
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
function rep(a, b) { if (p.indexOf(a) !== -1) p = p.split(a).join(b); }
rep('{ t: "Projekce", x: 93.5, y: 27, w: 9, h: 6, cls: "solid" }', '{ t: "Projekce", x: 93.5, y: 27, w: 9, h: 12, cls: "solid" }');
rep('column("G", [26, 25, 24, 23], 98, 36, 6),', 'column("G", [25, 24, 23], 98, 42, 6),   // G 26 a G 27 = projekce');
rep('{ t: "Proj.", x: galleryRow[4] - 2.9, y: 100.5, w: 5.8, h: 5, cls: "solid" }', '{ t: "Projekce", s: "Proj.", x: galleryRow[3] - 2.9, y: 100.5, w: galleryRow[4] - galleryRow[3] + 5.8, h: 5, cls: "solid" }');
rep('row("G", [23, 24, 25, 26], galleryRow.slice(0, 4), 103),', 'row("G", [23, 24, 25], galleryRow.slice(0, 3), 103),');
fs.writeFileSync("plan.js", p);
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8"); h = h.split("plan.js?v=25").join("plan.js?v=26"); fs.writeFileSync(f, h);
});
console.log("g26:", p.indexOf('"G", [25, 24, 23]') !== -1, p.indexOf("w: 9, h: 12") !== -1, p.indexOf('"G", [23, 24, 25], galleryRow.slice(0, 3)') !== -1, p.indexOf("galleryRow[3] - 2.9") !== -1);
