// nápis „Pan ředitel“ pryč (písmo Cinzel neumí Ř)
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const A = 'const dirLabel = label("Pan ředitel", 0, 5.2, 0, 0.55, director);';
if (s.indexOf("dirLabel.visible = false;") === -1) {
  if (s.indexOf(A) === -1) throw new Error("nenalezeno dirLabel");
  s = s.replace(A, A + "\n  dirLabel.visible = false;");
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=9"); fs.writeFileSync(f, h); });
console.log("3d10:", s.indexOf("dirLabel.visible = false;") !== -1);
