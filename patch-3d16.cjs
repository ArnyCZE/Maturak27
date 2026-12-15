// 3D: bar zastrčený pod pravou galerií hned vedle schodů, šatna maturantů za ním (jen ve 3D, plánek beze změny)
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 70)); s = s.replace(a, b); };
if (s.indexOf("/* bar pod galerií */") === -1) {
  R("  const zones = G.zones || [];", `  /* bar pod galerií */
  const zones = (G.zones || []).map((z) => Object.assign({}, z));
  (function () {
    const gx = 20.5 + (98 - 17) * 1.37;                       // osa pravého křídla galerie v plánku
    const y0 = 3 + (12 - 1) * 0.725 - 1.5;                    // hned za podestou se schody
    zones.forEach((z) => {
      const c = (z.cls || "").split(" ")[0];
      if (c === "bar") Object.assign(z, { x: gx - 3.9, y: y0, w: 3.4, h: 19 });
      if (c === "cloak") Object.assign(z, { x: gx - 0.2, y: y0, w: 4.1, h: 19 });
      if (/vdoor/.test(z.cls || "") && z.x > 119) z.cls = "door nowall";   // původní vstup do šatny
    });
  })();`);
  // šatna: pult a věšáky s kabáty (bez postav – ty se tvoří až v sekci lidé)
  R(`    } else if (cls[0] === "cloak") {
      scene.add(box(z.w, 0.2, z.h, mat(0x2b2617), cx, 0.1, cz));`, `    } else if (cls[0] === "cloak") {
      scene.add(box(z.w, 0.2, z.h, mat(0x2b2617), cx, 0.1, cz));
      scene.add(box(0.5, 1.3, z.h - 2, mat(0x23201a, { metalness: 0.4 }), px(z.x) + 0.4, 0.65, cz), edges(0.5, 1.3, z.h - 2, px(z.x) + 0.4, 0.65, cz, GOLD, 0.7));
      for (let r = 0; r < 3; r++) {
        const rx = px(z.x + 1.6 + r * 0.9), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, z.h - 3, 6), mat(0x888888, { metalness: 0.8 }));
        rod.rotation.x = Math.PI / 2; rod.position.set(rx, 4.2, cz);
        scene.add(rod);
        for (let k = 0; k < 9; k++) scene.add(box(0.25, 2.1, 0.7, mat([0x111111, 0x2b2b3a, 0x3a2418, 0x5a5a5a][(k + r) % 4]), rx, 3.05, pz(z.y + 2 + k * (z.h - 4) / 8)));
      }`);
  // šatnářka – až po vytvoření skupiny lidí
  R("  const anim = [];                                 // vše, co se hýbe\n", `  const anim = [];                                 // vše, co se hýbe
  const cloakZ = zonesOf("cloak")[0];
  if (cloakZ) {
    const att = person(false, true, { body: 0xf4f1ea });
    att.scale.setScalar(0.8); att.position.set(px(cloakZ.x) + 1.1, 0.1, pz(cloakZ.y + cloakZ.h / 2)); att.rotation.y = -Math.PI / 2;
    crowd.add(att);
  }
`);
  // barmani jen v úzké uličce mezi barem a šatnou
  s = s.replace("const fx2 = px(bar.x) - 1.3, back = px(bar.x + bar.w) + 0.6;", "const fx2 = px(bar.x) - 1.3, back = px(bar.x + bar.w) + 0.15;");
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=15"); fs.writeFileSync(f, h); });
const ai = s.indexOf("const cloakZ"), ci = s.indexOf("const crowd = new THREE.Group();"), bi = s.indexOf("const BODY");
console.log("3d16:", s.indexOf("/* bar pod galerií */") !== -1, "| pořadí ok:", ai > ci && ai > bi);
