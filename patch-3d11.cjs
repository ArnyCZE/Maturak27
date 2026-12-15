// nápis „Zvukaři“ pryč (písmo Cinzel neumí Ř)
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const A = '    label("Zvukaři", sInfo.x, 5.2, sInfo.z, 0.5);\n';
if (s.indexOf(A) !== -1) { s = s.replace(A, ""); fs.writeFileSync("ideon3d.mjs", s); }
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=10"); fs.writeFileSync(f, h); });
console.log("3d11:", s.indexOf('label("Zvukaři"') === -1);
