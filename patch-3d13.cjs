// disko koule pryč (reflektory zůstávají)
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const A = "    disco.position.set(cx, 13, cz);\n    scene.add(disco);";
if (s.indexOf("disco.visible = false;") === -1) {
  if (s.indexOf(A) === -1) throw new Error("nenalezeno disco");
  s = s.replace(A, A + "\n    disco.visible = false;");
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=12"); fs.writeFileSync(f, h); });
console.log("3d13:", s.indexOf("disco.visible = false;") !== -1);
