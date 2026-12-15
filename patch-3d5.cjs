// oprava: blok schodů používal „crowd“ a „anim“ dřív, než byly vytvořené → 3D spadlo. Přesun za jejich vytvoření.
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const A = s.indexOf("  /* schody od galerie */"), ANIM = s.indexOf("  const anim = [];");
if (A !== -1 && ANIM !== -1 && A < ANIM) {
  const E = s.indexOf("\n  });", A) + "\n  });".length;
  const block = s.slice(A, E);
  s = s.slice(0, A) + s.slice(E);
  const at = s.indexOf("  const anim = [];");
  const lineEnd = s.indexOf("\n", at) + 1;
  s = s.slice(0, lineEnd) + block + "\n" + s.slice(lineEnd);
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=4"); fs.writeFileSync(f, h); });
const a2 = s.indexOf("/* schody od galerie */"), n2 = s.indexOf("const anim = [];"), c2 = s.indexOf("const crowd = new THREE.Group();");
console.log("3d5: schody za anim/crowd:", a2 > n2 && a2 > c2);
