// projektor zavěšený pod spodní galerií u stropu, menší; kabel z kamery vede po galerii přímo k němu
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 70)); s = s.replace(a, b); };
if (s.indexOf("/* projektor pod galerií */") === -1) {
  R("const projBase = new THREE.Vector3(px(66.9), 0, pz(hall ? hall.y + hall.h : 44.3) - 2.5);",
    "/* projektor pod galerií */\n  const projBase = new THREE.Vector3(px(66.9), 0, bounds.bottom ? bounds.bottom.z0 + 1.3 : pz(44.3) - 2.5);");
  R("projector.position.set(projBase.x, projBase.y + 5.2, projBase.z);\n  projector.scale.setScalar(1.7);",
    "projector.position.set(projBase.x, GY - 1.35, projBase.z);\n  projector.scale.setScalar(0.75);");
  R("const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.6, 4.2, 10), mat(0x2a2a2a, { metalness: 0.5 }));\n  stand.position.set(projBase.x, projBase.y + 2.1, projBase.z);",
    "const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), mat(0x2a2a2a, { metalness: 0.5 }));\n  stand.position.set(projBase.x, GY - 0.8, projBase.z);");
  R('label("Projektor", projBase.x, projBase.y + 8.6, projBase.z, 0.6);', 'label("Projektor", projBase.x, GY - 3, projBase.z - 1, 0.45);');
  R("new THREE.Vector3(projBase.x, 0.15, edgeZ), new THREE.Vector3(projBase.x, 0.15, projBase.z), new THREE.Vector3(projBase.x, projBase.y + 4.2, projBase.z)",
    "new THREE.Vector3(projBase.x, GY - 0.6, projBase.z)");
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=6"); fs.writeFileSync(f, h); });
const h = fs.readFileSync("index.html", "utf8");
console.log("3d7:", s.indexOf("/* projektor pod galerií */") !== -1, "| tlačítek obsazenost v hero:", (h.slice(0, h.indexOf("<main")).match(/Obsazenost míst/g) || []).length);
