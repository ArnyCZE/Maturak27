// 3D: hezčí postavy – nohy, boty, sako s košilí a motýlkem, šaty s nabíranou sukní, ruce s rameny a dlaněmi,
// krk, vlasy (u dam dlouhé), tanečníci zvedají ruce; hosté u stolů jako posazené postavy s vlasy
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 70)); s = s.replace(a, b); };
if (s.indexOf("/* postavy v2 */") === -1) {
  const A = s.indexOf("  function person(sash, dress, o = {}) {");
  const E = s.indexOf("\n  const crowd = new THREE.Group();");
  if (A === -1 || E === -1 || E < A) throw new Error("person nenalezen");
  const NEW = `  /* postavy v2 */
  const SEG = MOBILE ? 0.6 : 1, sg = (n) => Math.max(6, Math.round(n * SEG));
  const G_HEAD = new THREE.SphereGeometry(0.34, sg(18), sg(14));
  const G_LEG = new THREE.CylinderGeometry(0.13, 0.11, 1.15, sg(10));
  const G_SHOE = new THREE.BoxGeometry(0.24, 0.12, 0.42);
  const G_TORSO = new THREE.CylinderGeometry(0.44, 0.33, 1.15, sg(16));
  const G_SHOULDER = new THREE.SphereGeometry(0.17, sg(10), sg(8));
  const G_ARM = new THREE.CylinderGeometry(0.1, 0.085, 0.95, sg(8));
  const G_HAND = new THREE.SphereGeometry(0.1, 8, 6);
  const G_NECK = new THREE.CylinderGeometry(0.12, 0.14, 0.22, 8);
  const G_SKIRT = new THREE.CylinderGeometry(0.3, 0.8, 1.45, sg(22), 1, true);
  const G_BODICE = new THREE.CylinderGeometry(0.36, 0.29, 0.8, sg(16));
  const G_HAIR = new THREE.SphereGeometry(0.39, sg(16), sg(10), 0, Math.PI * 2, 0, Math.PI * 0.55);
  const G_HAIRLONG = new THREE.CylinderGeometry(0.35, 0.42, 0.75, sg(14), 1, true, Math.PI * 0.25, Math.PI * 1.5);
  const G_BOW = new THREE.BoxGeometry(0.22, 0.09, 0.05);
  const G_SHIRT = new THREE.PlaneGeometry(0.26, 0.55);
  const HAIRC = [0x1a120b, 0x3b2414, 0x6b4423, 0xb08850, 0x2a2a2a, 0x8a5a2b];
  function person(sash, dress, o = {}) {
    const g = new THREE.Group();
    const skin = mat(pick(SKIN), { roughness: 0.55 });
    const cloth = o.body || (dress ? pick(DRESS) : pick(SUIT));
    const clothM = mat(cloth, { roughness: dress ? 0.4 : 0.6, metalness: dress ? 0.18 : 0.05 });
    const torso = new THREE.Mesh(dress ? G_BODICE : G_TORSO, clothM);
    torso.position.y = dress ? 1.82 : 1.72;
    const head = new THREE.Mesh(G_HEAD, skin);
    head.position.y = 2.55; head.scale.set(1, 1.08, 1);
    g.add(torso, head);                                   // [0] tělo, [1] hlava – používá se dál
    const neck = new THREE.Mesh(G_NECK, skin); neck.position.y = 2.28; g.add(neck);
    if (dress) {
      const sk = new THREE.Mesh(G_SKIRT, mat(cloth, { roughness: 0.4, metalness: 0.18, side: THREE.DoubleSide }));
      sk.position.y = 0.72; g.add(sk);
    } else {
      [-0.17, 0.17].forEach((x) => {
        const l = new THREE.Mesh(G_LEG, mat(0x141518)); l.position.set(x, 0.62, 0); g.add(l);
        const sh = new THREE.Mesh(G_SHOE, mat(0x050505, { roughness: 0.3, metalness: 0.3 })); sh.position.set(x, 0.06, 0.08); g.add(sh);
      });
      const shirt = new THREE.Mesh(G_SHIRT, mat(0xf4f1ea)); shirt.position.set(0, 1.92, 0.405); shirt.rotation.x = -0.13; g.add(shirt);
      const bow = new THREE.Mesh(G_BOW, mat(Math.random() < 0.5 ? 0x111111 : GOLD, { metalness: 0.4 })); bow.position.set(0, 2.13, 0.43); g.add(bow);
    }
    const arms = [-1, 1].map((sd) => {
      const a = new THREE.Group(); a.position.set(sd * (dress ? 0.37 : 0.47), 2.12, 0);
      const sh = new THREE.Mesh(G_SHOULDER, dress ? skin : clothM);
      const arm = new THREE.Mesh(G_ARM, dress ? skin : clothM); arm.position.y = -0.48;
      const hand = new THREE.Mesh(G_HAND, skin); hand.position.y = -0.98;
      a.add(sh, arm, hand); a.rotation.z = sd * 0.1; g.add(a); return a;
    });
    g.userData.arms = arms;
    const hc = pick(HAIRC);
    const hair = new THREE.Mesh(G_HAIR, mat(hc, { roughness: 0.85 })); hair.position.y = 2.6; hair.rotation.x = -0.25; g.add(hair);
    if (dress) { const lh = new THREE.Mesh(G_HAIRLONG, mat(hc, { roughness: 0.85, side: THREE.DoubleSide })); lh.position.set(0, 2.32, -0.02); g.add(lh); }
    if (sash) {
      const s = new THREE.Mesh(SASH, mat(Math.random() < 0.6 ? GOLD : 0xf4f1ea, { metalness: 0.6, roughness: 0.3 }));
      s.scale.setScalar(0.8); s.position.y = 1.75; s.rotation.x = Math.PI / 2; s.rotation.y = 0.65;
      g.add(s);
    }
    if (o.cap) {                                   // akademická čepice učitele
      const cm = mat(o.cap === true ? 0x0d0d0f : o.cap, { metalness: o.cap === true ? 0.1 : 0.7, roughness: 0.4 });
      const a = new THREE.Mesh(CAPB, cm); a.position.y = 2.98;
      const b = new THREE.Mesh(CAPT, cm); b.position.y = 3.12; b.rotation.y = Math.PI / 4;
      const t = new THREE.Mesh(BALL, mat(GOLD, { metalness: 0.8, roughness: 0.3 })); t.position.set(0.55, 2.95, 0);
      g.add(a, b, t);
    }
    if (o.chain) {                                 // zlatý řetěz pana ředitele
      const c = new THREE.Mesh(CHAIN, mat(GOLD, { metalness: 0.9, roughness: 0.2, emissive: 0x3a2a05 }));
      c.position.y = 2.0; c.rotation.x = Math.PI / 2.4;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(GOLD, { metalness: 0.9, roughness: 0.2, emissive: 0x5a4208 }));
      m.position.set(0, 1.62, 0.47);
      g.add(c, m);
    }
    if (o.phones) {                                // sluchátka zvukaře
      const h = new THREE.Mesh(PHONES, mat(0x111111)); h.position.y = 2.6; h.scale.setScalar(0.8);
      const l = new THREE.Mesh(BALL, mat(0x222222)); l.scale.setScalar(1.6); l.position.set(-0.37, 2.55, 0);
      const r = l.clone(); r.position.x = 0.37;
      g.add(h, l, r);
    }
    return g;
  }`;
  s = s.slice(0, A) + NEW + s.slice(E);

  // tanečníci zvedají ruce, páry se drží
  R("          d.p.rotation.y = t * 1.5 + d.ph;", `          d.p.rotation.y = t * 1.5 + d.ph;
          if (d.p.userData.arms) { const k = Math.abs(Math.sin(t * d.sp + d.ph)); d.p.userData.arms[0].rotation.z = -(0.15 + k * 2.3); d.p.userData.arms[1].rotation.z = 0.15 + k * 2.3; }`);
  R("          d.a.rotation.y = d.b.rotation.y = -ang;", `          d.a.rotation.y = -ang; d.b.rotation.y = -ang + Math.PI;
          [d.a, d.b].forEach((q) => { if (q.userData.arms) { q.userData.arms[0].rotation.x = -1.1; q.userData.arms[1].rotation.x = -0.6; q.userData.arms[1].rotation.z = 0.9; } });`);

  // ředitelova hlava s fotkou menší podle nové hlavy
  s = s.replace("head.position.y = 2.68;\n      head.scale.set(0.95, 1.12, 0.95);", "head.position.y = 2.57;\n      head.scale.set(0.7, 0.8, 0.7);");

  // hosté u stolů: posazené postavy s rameny a vlasy
  R("new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.45, 1.3, 8), new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAXG);",
    "new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.36, 0.5, 4, sg(12)), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1 }), MAXG);");
  R("new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAXG);",
    "new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, sg(14), sg(10)), new THREE.MeshStandardMaterial({ roughness: 0.55 }), MAXG);\n  const gHair = new THREE.InstancedMesh(new THREE.SphereGeometry(0.33, sg(12), 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ roughness: 0.85 }), MAXG);");
  R("gHeads.setColorAt(i, tmpC.setHex(pick(SKIN))); }", "gHeads.setColorAt(i, tmpC.setHex(pick(SKIN))); gHair.setColorAt(i, tmpC.setHex(pick(HAIRC))); }");
  R("  gBodies.count = 0; gHeads.count = 0;\n  crowd.add(gBodies, gHeads);", "  gBodies.count = 0; gHeads.count = 0; gHair.count = 0;\n  crowd.add(gBodies, gHeads, gHair);");
  R("        gHeads.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 1.6, p[1]));",
    "        gHeads.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 1.62, p[1]));\n        gHair.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 1.68, p[1]));");
  R("    gBodies.count = gHeads.count = n;\n    gBodies.instanceMatrix.needsUpdate = gHeads.instanceMatrix.needsUpdate = true;",
    "    gBodies.count = gHeads.count = gHair.count = n;\n    gBodies.instanceMatrix.needsUpdate = gHeads.instanceMatrix.needsUpdate = gHair.instanceMatrix.needsUpdate = true;");
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=16"); fs.writeFileSync(f, h); });
const pi = s.indexOf("function person("), hi = s.indexOf("const HAIRC"), mi = s.indexOf("const MAXG");
console.log("3d17:", s.indexOf("/* postavy v2 */") !== -1, "| pořadí:", hi < pi && pi < mi, "| sg před MAXG:", s.indexOf("const SEG") < mi);
