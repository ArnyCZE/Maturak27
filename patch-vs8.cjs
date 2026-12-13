// Velký sál: stoly po 8 místech (dřív po 6)
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
p = p.split("seats: { VS: 6, LS: 8, PS: 8, G: 8 },").join("seats: { VS: 8, LS: 8, PS: 8, G: 8 },");
p = p.split('{ t: "Velký sál · po 6", x: 21.5, y: 3.8 },').join('{ t: "Velký sál · stoly po 8", x: 21.5, y: 3.8 },');
fs.writeFileSync("plan.js", p);
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8"); h = h.split("plan.js?v=29").join("plan.js?v=30"); fs.writeFileSync(f, h);
});
let i = fs.readFileSync("index.html", "utf8");
console.log("vs8:", p.indexOf("VS: 8,") !== -1, p.indexOf("Velký sál · stoly po 8") !== -1, i.indexOf("plan.js?v=30") !== -1, "| zmínky 'po 6' v index:", (i.match(/po 6/g) || []).length);
