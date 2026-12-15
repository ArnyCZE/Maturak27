// pravý fotokoutek podle náčrtu: vpravo za Pravým sálem, pod rohem galerie
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
s = s.replace('if (c === "photo" && z.x > 100) Object.assign(z, { x: 120.5 - z.w - 0.2, y: 44.5 });',
  'if (c === "photo" && z.x > 100) Object.assign(z, { x: 122.5, y: 44.5, w: 9, h: 8 });');
fs.writeFileSync("ideon3d.mjs", s);
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=17"); fs.writeFileSync(f, h); });
console.log("3d19:", s.indexOf("x: 122.5, y: 44.5") !== -1);
