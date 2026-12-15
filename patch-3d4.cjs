// 3D v3: schody od konců galerie dozadu dolů (podle Arnoštova náčrtu), projektor větší na stojanu mezi sály u přední stěny velkého sálu
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 60)); s = s.replace(a, b); };
if (s.indexOf("/* schody od galerie */") === -1) {
  // staré schody podle plánku zrušit (vedly mimo galerii)
  R('} else if (cls[0] === "stairs") {', '} else if (cls[0] === "stairs" && false) {');
  R("  gPts.forEach((p) => addTable(p.id, p.x, p.z, 4.2, 2.4, GY, galleryGroup, \"Galerie\"));", `  gPts.forEach((p) => addTable(p.id, p.x, p.z, 4.2, 2.4, GY, galleryGroup, "Galerie"));
  /* schody od galerie */
  ["left", "right"].forEach((k) => {
    const b = bounds[k]; if (!b) return;
    const N = 12, len = 10, w = 4.2, cx = (b.x0 + b.x1) / 2, zTop = b.z0;
    for (let i = 0; i < N; i++) {
      const h = GY * (N - i) / N, z = zTop - (i + 0.5) * len / N;
      scene.add(box(w, h, len / N + 0.02, mat(0x34302a, { roughness: 0.6 }), cx, h / 2, z));
      scene.add(box(w, 0.06, 0.12, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), cx, h + 0.03, z + len / N / 2 - 0.06));
    }
    [-1, 1].forEach((sd) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, Math.hypot(len, GY), 6), mat(GOLD, { metalness: 0.8, roughness: 0.25 }));
      rail.position.set(cx + sd * (w / 2), GY / 2 + 1.2, zTop - len / 2);
      rail.rotation.x = -Math.atan2(GY, len) + Math.PI / 2;
      scene.add(rail);
    });
    label("Schody na galerii", cx, GY + 3, zTop - len / 2, 0.5);
    // lidé jdou po schodech nahoru a dolů
    for (let j = 0; j < 2; j++) {
      const p = person(Math.random() < 0.6, j === 1);
      p.scale.setScalar(0.75);
      crowd.add(p);
      anim.push({ type: "stairs", p, cx: cx + (j ? 0.9 : -0.9), zTop, len, ph: j * 3.1 + (k === "right" ? 1.5 : 0) });
    }
  });`);
  // animace chůze po schodech
  R('} else if (d.type === "walk") {', `} else if (d.type === "stairs") {
          const k = (Math.sin(t * 0.25 + d.ph) + 1) / 2, up = Math.cos(t * 0.25 + d.ph) > 0;
          d.p.position.set(d.cx, GY * (1 - k) + 0.1, d.zTop - k * d.len);
          d.p.rotation.y = up ? 0 : Math.PI;
        } else if (d.type === "walk") {`);
  // projektor: na stojanu mezi sály u přední stěny velkého sálu, větší
  R("const projBase = bounds.bottom ? new THREE.Vector3(px(66.9), GY, bounds.bottom.z0 + 1.4) : new THREE.Vector3(px(66.9), 0, pz(45));",
    "const projBase = new THREE.Vector3(px(66.9), 0, pz(hall ? hall.y + hall.h : 44.3) - 2.5);");
  R("projector.position.set(projBase.x, projBase.y + 2.4, projBase.z);", "projector.position.set(projBase.x, projBase.y + 5.2, projBase.z);\n  projector.scale.setScalar(1.7);");
  R("const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.9, 8), mat(0x333333));\n  stand.position.set(projBase.x, projBase.y + 0.95, projBase.z);",
    "const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.6, 4.2, 10), mat(0x2a2a2a, { metalness: 0.5 }));\n  stand.position.set(projBase.x, projBase.y + 2.1, projBase.z);");
  R('label("Projektor", projBase.x, projBase.y + 4.6, projBase.z, 0.45);', 'label("Projektor", projBase.x, projBase.y + 8.6, projBase.z, 0.6);');
  // kabel z kamery: po galerii ke spodnímu křídlu a pak dolů ke stojanu projektoru
  R("const y = GY + 0.12, path = new THREE.CurvePath();", "const y = GY + 0.12, path = new THREE.CurvePath(), edgeZ = bounds.bottom ? bounds.bottom.z0 + 0.3 : projBase.z;");
  R("new THREE.Vector3(cx, y, projBase.z), new THREE.Vector3(projBase.x, y, projBase.z), new THREE.Vector3(projBase.x, projBase.y + 1.9, projBase.z)",
    "new THREE.Vector3(cx, y, edgeZ), new THREE.Vector3(projBase.x, y, edgeZ), new THREE.Vector3(projBase.x, 0.15, edgeZ), new THREE.Vector3(projBase.x, 0.15, projBase.z), new THREE.Vector3(projBase.x, projBase.y + 4.2, projBase.z)");
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=3"); fs.writeFileSync(f, h); });
console.log("3d4:", s.indexOf("/* schody od galerie */") !== -1, s.indexOf('type === "stairs"') !== -1, s.indexOf("scale.setScalar(1.7)") !== -1);
