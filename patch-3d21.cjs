// 3D: pryč všechny nápisy kromě BACK TO THE FUTURE a názvů sálů (Velký/Levý/Pravý sál) – překrývaly se
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
if (s.indexOf("/* jen názvy sálů */") === -1) {
  s = s.replace("function label(text, x, y, z, scale = 1, parent = scene) {",
    "function label(text, x, y, z, scale = 1, parent = scene) {\n    /* jen názvy sálů */ if (!/sál/i.test(text)) { const d = new THREE.Sprite(); d.visible = false; return d; }");
}
s = s.replace('textTex("MATURITNÍ PLES 4.F & 4.H", 1400, 230, 120), transparent: true, side: THREE.DoubleSide }',
  'textTex("MATURITNÍ PLES 4.F & 4.H", 1400, 230, 120), transparent: true, side: THREE.DoubleSide, visible: false }');
fs.writeFileSync("ideon3d.mjs", s);
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=19"); fs.writeFileSync(f, h); });
console.log("3d21:", s.indexOf("/* jen názvy sálů */") !== -1, s.indexOf("side: THREE.DoubleSide, visible: false }") !== -1);
