// 3D v14: na veřejné stránce bez fotky ředitele a bez mlíka/másla/soli; konfety na parketu; víc akce u baru
// (barmani, přípitky); kameraman za kamerou na galerii; fotograf s bleskem a kameraman obcházejí parket
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 70)); s = s.replace(a, b); };
if (s.indexOf("/* v14 */") === -1) {
  // 1) veřejně bez fotky a bez věcí na stole
  R("/* obličej 3d */\n  (function () {\n", "/* obličej 3d */\n  (function () {\n    if (PUBLIC) return;   /* v14 */\n");

  // 2) víc akce u baru
  R("  // fotokoutky – lidé pózují, blesk", `  /* víc akce u baru */
  if (bar) {
    const fx2 = px(bar.x) - 1.3, back = px(bar.x + bar.w) + 0.6;
    for (let i = 0; i < 2; i++) {
      const p = person(false, false, { body: 0xf4f1ea });
      p.scale.setScalar(0.85);
      crowd.add(p);
      anim.push({ type: "walk", p, ax: back, az: pz(bar.y + 2), bx: back, bz: pz(bar.y + bar.h - 2), ph: i * 3, sp: 0.35 });
    }
    for (let i = 0; i < (MOBILE ? 4 : 8); i++) {
      const p = person(Math.random() < 0.6, Math.random() < 0.5);
      p.scale.setScalar(0.85);
      const grp = Math.floor(i / 4), ang = (i % 4) / 4 * Math.PI * 2;
      const gx = fx2 - 5 - grp * 4, gz = pz(bar.y + bar.h * (0.3 + grp * 0.4));
      p.position.set(gx + Math.cos(ang) * 1.1, 0.1, gz + Math.sin(ang) * 1.1);
      p.lookAt(gx, 0.1, gz);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xf3d77a, transparent: true, opacity: 0.85, metalness: 0.3, roughness: 0.1 }));
      glass.position.set(0, 2.0, 0.55);
      p.add(glass);
      crowd.add(p);
      anim.push({ type: "cheer", p, glass, ph: grp * 1.7 });
    }
  }
  // fotokoutky – lidé pózují, blesk`);

  // 3) kameraman za kamerou na galerii
  R('    label("Kamera", cx, GY + 5.6, cz, 0.45, galleryGroup);', `    label("Kamera", cx, GY + 5.6, cz, 0.45, galleryGroup);
    const dirv = new THREE.Vector3(0, 0, 1).applyQuaternion(head.quaternion); dirv.y = 0; dirv.normalize();
    const op = person(false, false, { body: 0x111111, phones: true });
    op.scale.setScalar(0.78);
    op.position.set(cx - dirv.x * 1.5, GY + 0.05, cz - dirv.z * 1.5);
    op.lookAt(op.position.x + dirv.x, op.position.y, op.position.z + dirv.z);
    galleryGroup.add(op);`);

  // 4) fotograf a kameraman na parketu + konfety na zemi
  R("  /* ---------- výzdoba ---------- */", `  /* fotograf a kameraman na parketu, konfety na zemi */
  if (danceRect) {
    const cx = (danceRect.x0 + danceRect.x1) / 2, cz = (danceRect.z0 + danceRect.z1) / 2;
    const rx = (danceRect.x1 - danceRect.x0) / 2 + 1.2, rz = (danceRect.z1 - danceRect.z0) / 2 + 1.2;
    [["photo", 0], ["video", Math.PI]].forEach(([kind, ph]) => {
      const p = person(false, false, { body: 0x111111 });
      p.scale.setScalar(0.85);
      p.add(kind === "photo" ? box(0.45, 0.32, 0.3, mat(0x0a0a0a), 0, 2.55, 0.45) : box(0.4, 0.5, 0.9, mat(0x0a0a0a), 0.35, 2.75, 0.2));
      let fl = null;
      if (kind === "photo") { fl = new THREE.PointLight(0xffffff, 0, 12); fl.position.set(0, 2.8, 0.7); p.add(fl); }
      else { const r = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: 0xff2020 })); r.position.set(0.35, 3.05, 0.5); p.add(r); }
      crowd.add(p);
      anim.push({ type: "photog", p, fl, cx, cz, rx, rz, ph, sp: kind === "photo" ? 0.12 : 0.08 });
    });
    const N = MOBILE ? 150 : 450;
    const fc = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.02, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 }), N);
    const cols = [0xf3d77a, 0xffffff, 0x8c1c3a, 0xd4af37], q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      e.set(0, Math.random() * 6.3, 0); q.setFromEuler(e);
      v.set(rnd(danceRect.x0 - 1, danceRect.x1 + 1), 0.2, rnd(danceRect.z0 - 1, danceRect.z1 + 1));
      fc.setMatrixAt(i, new THREE.Matrix4().compose(v, q, one));
      fc.setColorAt(i, new THREE.Color(cols[i % 4]));
    }
    scene.add(fc);
  }
  /* ---------- výzdoba ---------- */`);

  // animace
  R('} else if (d.type === "walk") {', `} else if (d.type === "cheer") {
          const k = Math.max(0, Math.sin(t * 1.2 + d.ph));
          d.glass.position.y = 2.0 + k * 0.9; d.glass.position.z = 0.55 + k * 0.35;
        } else if (d.type === "photog") {
          const a = t * d.sp + d.ph;
          d.p.position.set(d.cx + Math.cos(a) * d.rx, 0.1, d.cz + Math.sin(a) * d.rz);
          d.p.lookAt(d.cx, 0.1, d.cz);
          if (d.fl) d.fl.intensity = ((t + d.ph) % 2.5) < 0.1 ? 60 : 0;
        } else if (d.type === "walk") {`);
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=14"); fs.writeFileSync(f, h); });
console.log("3d15:", s.indexOf("/* v14 */") !== -1, s.indexOf('"cheer"') !== -1, s.indexOf('"photog"') !== -1);
