// 3D podle virtuální prohlídky Ideonu (ideon-pardubice.cz/virtualni-prohlidka):
// severní zeď s okny zakrytými černými závěsy a bílými pilíři (bez galerie), černý závěs za podiem,
// galerie má bílé zábradlí s modrým LED pásem, bar s červeným pultem,
// schody u podia klesají od galerie do sálu (stejně jako u baru), oboje podél okenní zdi.
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
s = s.replace("dir = Math.sign(podX - wx) || 1;", 'dir = k === "left" ? 1 : -1;   /* podle prohlídky: oboje schody klesají do sálu */');
if (s.indexOf("/* podle virtuální prohlídky */") === -1) {
  const A = s.indexOf("  /* ---------- lidé ---------- */");
  const NEW = `  /* podle virtuální prohlídky */
  (function () {
    const hx0 = hall ? px(hall.x) : -OX, hx1 = hall ? px(hall.x + hall.w) : OX, hz0 = hall ? pz(hall.y) : -OZ;
    const L = bounds.left, R = bounds.right, B = bounds.bottom;
    const x0 = Math.min(hx0, L ? L.x0 : hx0), x1 = Math.max(hx1, R ? R.x1 : hx1);
    let wz = hz0;
    [L, R].forEach((b) => { if (b) wz = Math.min(wz, b.z0 - 4.2); });
    wz -= 0.3;
    const W = x1 - x0, H = 13, cxw = (x0 + x1) / 2;
    function plane(w, h, m, x, y, z, ry) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.position.set(x, y, z); if (ry) p.rotation.y = ry;
      scene.add(p); return p;
    }
    const cc = document.createElement("canvas"); cc.width = 256; cc.height = 4;
    const cg = cc.getContext("2d");
    for (let i = 0; i < 256; i++) {
      const v = 12 + Math.round(16 * (0.5 + 0.5 * Math.sin(i / 256 * Math.PI * 2 * 8)));
      cg.fillStyle = "rgb(" + v + "," + v + "," + (v + 5) + ")"; cg.fillRect(i, 0, 1, 4);
    }
    function curtain(w) {
      const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 6), 1);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
    }
    // okenní (severní) zeď – viditelná jen zevnitř sálu, zvenku průhledná
    plane(W, H, mat(0xe3ded2, { roughness: 0.95 }), cxw, H / 2, wz);
    const bays = Math.max(4, Math.round(W / 8.5)), bw = W / bays;
    for (let i = 0; i < bays; i++) plane(bw - 1.3, 5.6, curtain(bw - 1.3), x0 + (i + 0.5) * bw, 2.8, wz + 0.06);
    for (let i = 0; i <= bays; i++) plane(1.1, H, mat(0xf7f3ea, { roughness: 0.9 }), x0 + i * bw, H / 2, wz + 0.1);
    // černý závěs za podiem
    const pod = zonesOf("solid")[0];
    if (pod) {
      const sx = px(pod.x) - 0.5, sw = pod.h + 8, scz = pz(pod.y + pod.h / 2);
      plane(sw, 9.5, curtain(sw), sx, 4.75, scz, Math.PI / 2);
      scene.add(box(0.3, 0.5, sw, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), sx + 0.1, 9.6, scz));
    }
    // galerie: bílé zábradlí s modrým LED pásem
    const fasM = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    const ledM = new THREE.MeshBasicMaterial({ color: 0x55b8ff });
    function fascia(x, z, len, alongX) {
      if (len <= 0) return;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.6), fasM);
      f.position.set(x, GY - 0.35, z); if (!alongX) f.rotation.y = Math.PI / 2;
      galleryGroup.add(f);
      galleryGroup.add(box(alongX ? len : 0.14, 0.18, alongX ? 0.14 : len, ledM, x, GY - 0.95, z));
    }
    if (L) fascia(L.x1, (L.z0 + L.z1) / 2, L.z1 - L.z0, false);
    if (R) fascia(R.x0, (R.z0 + R.z1) / 2, R.z1 - R.z0, false);
    if (B) { const a = L ? L.x1 : B.x0, b2 = R ? R.x0 : B.x1; fascia((a + b2) / 2, B.z0, b2 - a, true); }
    // bar: červený pult jako ve skutečnosti
    zonesOf("bar").forEach((z) => {
      scene.add(box(0.14, 2.0, z.h - 0.4, mat(0xa32a1c, { roughness: 0.45, emissive: 0x2a0602 }), px(z.x) - 0.09, 1.0, pz(z.y + z.h / 2)));
    });
  })();

`;
  s = s.slice(0, A) + NEW + s.slice(A);
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=18"); fs.writeFileSync(f, h); });
console.log("3d20:", s.indexOf("/* podle virtuální prohlídky */") !== -1, s.indexOf('dir = k === "left"') !== -1, s.indexOf("/* podle virtuální prohlídky */") < s.indexOf("/* ---------- lidé ---------- */"));
