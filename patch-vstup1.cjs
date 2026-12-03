// vstup v levé stěně Velkého sálu mezi stolem VS 1 a podiem
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
const anchor = '{ t: "vstup", s: "", x: 19.7, y: 33.4, w: 1.6, h: 4.2, cls: "door vdoor" },';
if (p.indexOf("x: 19.7, y: 10.8") === -1 && p.indexOf(anchor) !== -1) {
  p = p.replace(anchor, '{ t: "vstup", s: "", x: 19.7, y: 10.8, w: 1.6, h: 3.9, cls: "door vdoor" },\n          ' + anchor);
  fs.writeFileSync("plan.js", p);
}
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8"); h = h.split("plan.js?v=27").join("plan.js?v=28"); fs.writeFileSync(f, h);
});
console.log("vstup1:", p.indexOf("x: 19.7, y: 10.8") !== -1);
