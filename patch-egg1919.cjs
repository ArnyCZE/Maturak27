// vstup pro organizátory až od 19:19
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
s = s.replace('var ORG_AT = new Date("2026-12-15T19:00:00+01:00")', 'var ORG_AT = new Date("2026-12-15T19:19:00+01:00")');
fs.writeFileSync("maturanti.js", s);
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=12");
fs.writeFileSync("maturanti.html", h);
console.log("egg1919:", s.indexOf("T19:19:00+01:00") !== -1, s.indexOf("T19:00:00+01:00") === -1, h.indexOf("maturanti.js?v=12") !== -1);
