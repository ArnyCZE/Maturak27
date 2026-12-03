// vstup v levé stěně Velkého sálu mezi podiem a stolem VS 43
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
const anchor = '{ t: "vstup", s: "", x: 36.5, y: 43.4, w: 10, h: 1.8, cls: "door" },';
if (p.indexOf("x: 19.7, y: 33.4") === -1 && p.indexOf(anchor) !== -1) {
  p = p.replace(anchor, '{ t: "vstup", s: "", x: 19.7, y: 33.4, w: 1.6, h: 4.2, cls: "door vdoor" },\n          ' + anchor);
  fs.writeFileSync("plan.js", p);
}
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8"); h = h.split("plan.js?v=26").join("plan.js?v=27"); fs.writeFileSync(f, h);
});
console.log("vstup43:", p.indexOf("x: 19.7, y: 33.4") !== -1);
