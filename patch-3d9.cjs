// pan ředitel: obličej z fotky (reditel.jpg, se souhlasem) – kulatý výřez jako „hlava“, otočený vždy ke kameře
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const A = "  crowd.add(director);\n";
if (s.indexOf("/* obličej ředitele */") === -1) {
  if (s.indexOf(A) === -1) throw new Error("nenalezeno crowd.add(director)");
  s = s.replace(A, A + `  /* obličej ředitele */
  (function () {
    const img = new Image();
    img.onload = () => {
      const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
      const g = c.getContext("2d");
      // výřez obličeje z fotky na výšku (hlava je v horní polovině)
      const w = img.width * 0.62, sx = img.width * 0.18, sy = img.height * 0.03;
      g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2); g.clip();
      g.drawImage(img, sx, sy, w, w, 0, 0, S, S);
      g.restore();
      g.lineWidth = 10; g.strokeStyle = "#d4af37"; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2); g.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
      face.scale.set(1.35, 1.35, 1);
      face.position.y = 2.62;
      director.add(face);
      director.children[1].visible = false;           // původní kulatá hlava
    };
    img.src = "reditel.jpg?v=1";
  })();
`);
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=8"); fs.writeFileSync(f, h); });
console.log("3d9:", s.indexOf("/* obličej ředitele */") !== -1, fs.existsSync("reditel.jpg") && fs.statSync("reditel.jpg").size);
