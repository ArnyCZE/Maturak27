// 3D: pravý fotokoutek zastrčený úplně do rohu Pravého sálu (k rohu galerie), mimo průchod
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const A = '      if (c === "cloak") Object.assign(z, { x: gx - 0.2, y: y0, w: 4.1, h: 19 });';
if (s.indexOf("/* fotokoutek do rohu */") === -1) {
  if (s.indexOf(A) === -1) throw new Error("nenalezeno cloak");
  s = s.replace(A, A + '\n      if (c === "photo" && z.x > 100) Object.assign(z, { x: 120.5 - z.w - 0.2, y: 44.5 });   /* fotokoutek do rohu */');
  fs.writeFileSync("ideon3d.mjs", s);
}
console.log("3d18:", s.indexOf("/* fotokoutek do rohu */") !== -1);
