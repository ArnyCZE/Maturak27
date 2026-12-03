// LS 46 pryč, fotokoutek podle plánku p. Vašíčka (v řadě se stoly VS 43–41)
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
p = p.split('colAt("LS", [46, 47, 48, 49, 50], 7.4, [46.7, 50, 53.4, 56.7, 60.1], "h"),   // na místě LS 44 a 45 je fotokoutek')
     .join('colAt("LS", [47, 48, 49, 50], 7.4, [50, 53.4, 56.7, 60.1], "h"),   // LS 44–46 zrušené, je tam fotokoutek');
p = p.split('{ t: "Fotokoutek", s: "Foto", x: 2.5, y: 38.6, w: 10, h: 6.6, cls: "photo" },')
     .join('{ t: "Fotokoutek", s: "Foto", x: 2.5, y: 37.6, w: 12.5, h: 4.8, cls: "photo" },');
fs.writeFileSync("plan.js", p);
let h = fs.readFileSync("maturanti.html", "utf8"), i = fs.readFileSync("index.html", "utf8");
h = h.split("plan.js?v=24").join("plan.js?v=25"); i = i.split("plan.js?v=24").join("plan.js?v=25");
fs.writeFileSync("maturanti.html", h); fs.writeFileSync("index.html", i);
console.log("ls46:", p.indexOf('"LS", [47, 48') !== -1, p.indexOf("y: 37.6, w: 12.5") !== -1, i.indexOf("plan.js?v=25") !== -1);
