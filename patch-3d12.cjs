// obličej ředitele lépe usazený: výřez celé hlavy (čelo až brada), menší kolečko nad tělem, čepice posunutá výš, aby nezakrývala čelo
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 60)); s = s.replace(a, b); };
if (s.indexOf("/* obličej v2 */") === -1) {
  R("const w = img.width * 0.62, sx = img.width * 0.18, sy = img.height * 0.03;",
    "/* obličej v2 */ const w = img.width * 0.74, sx = img.width * 0.12, sy = img.height * 0.07;");
  R("face.scale.set(1.35, 1.35, 1);\n      face.position.y = 2.62;",
    "face.scale.set(1.15, 1.15, 1);\n      face.position.y = 2.78;\n      director.children.forEach((ch) => { if (ch !== face && ch.position.y > 2.85) ch.position.y += 0.42; });");
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=11"); fs.writeFileSync(f, h); });
s = s.replace(/reditel\.jpg\?v=\d+/, "reditel.jpg?v=1");
console.log("3d12:", s.indexOf("/* obličej v2 */") !== -1);
