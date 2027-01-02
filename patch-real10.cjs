// v27: auta s lakem, asfalt, světlo lamp na zemi, tanečníci nezacloní kameru
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), m = fs.readFileSync("lide.mjs", "utf8"), bad = 0;
if (s.includes("/* AUTA v27 */")) { console.log("real10: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL10 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } set(t.replace(a, () => b)); };
const P = mk(() => s, (v) => { s = v; }), L = mk(() => m, (v) => { m = v; });
P("m.g.rotation.y = t * m.sp + m.ph; });", "m.g.rotation.y = t * m.sp + m.ph; m.g.visible = mode === \"over\" || Math.hypot(m.g.position.x - camera.position.x, m.g.position.z - camera.position.z) > 0.95 || camera.position.y > 2.6; });");
P("ground = glow(0x0c0e14)", `ground = (() => { const g = new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (c) => { c.fillStyle = "#14161c"; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const v = 14 + R() * 26; c.fillStyle = "rgba(" + v + "," + (v + 1) + "," + (v + 6) + ",.7)"; c.fillRect(R() * 512, R() * 512, 1.6, 1.6); } c.strokeStyle = "rgba(4,5,8,.8)"; c.lineWidth = 1.4; for (let i = 0; i < 7; i++) { let x = R() * 512, y = R() * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 60; y += (R() - 0.3) * 40; c.lineTo(x, y); } c.stroke(); } }) }); g.userData.met = 3.2; g.map.wrapS = g.map.wrapT = THREE.RepeatWrapping; return g; })()`);
const a = s.indexOf("    const m = mat(c, 0.25, 0.5), w = mat(0x0a0d14, 0.1, 0.6)"), b = s.indexOf("    [-4, 4].forEach((a) => { slab(x + a - 1.2, y + d * 14,", a);
if (a < 0 || b < 0) { bad++; console.log("REAL10 auta nenalezena"); }
else s = s.slice(0, a) + `    /* AUTA v27 */
    const m = LOWQ ? mat(c, 0.25, 0.5) : new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, envMap: envTex, envMapIntensity: 1.1 }), w = LOWQ ? mat(0x0a0d14, 0.1, 0.6) : new THREE.MeshPhysicalMaterial({ color: 0x0a0f18, metalness: 0.2, roughness: 0.04, clearcoat: 1, envMap: envTex, envMapIntensity: 1.5 }), t = mat(0x0b0b0d, 0.9), rim = mat(0xb9bec6, 0.25, 0.9), d = i % 2 ? 1 : -1;
    const ext = (p, wd, bv, mt) => { const sh = new THREE.Shape(); p.forEach((q, k) => k ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); const g = new THREE.ExtrudeGeometry(sh, { depth: wd - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -(wd - 2 * bv) / 2); g.rotateY(-Math.PI / 2 * d); const q = new THREE.Mesh(g, mt); q.position.set(X(x), GL, Z(y)); add(q, A); };
    const arc = (cx) => Array.from({ length: 9 }, (_, k) => { const a = Math.PI * (1 - k / 8); return [cx + Math.cos(a) * 0.4, 0.3 + Math.sin(a) * 0.38]; });
    ext([[-2.05, 0.3], ...arc(-1.37), ...arc(1.37), [2.05, 0.3], [2.08, 0.56], [1.95, 0.7], [0.95, 0.86], [-1.5, 0.92], [-2.02, 0.84], [-2.08, 0.5]], 1.74, 0.05, m);
    ext([[-1.45, 0.9], [0.92, 0.88], [0.18, 1.27], [-0.72, 1.3]], 1.42, 0.06, w); ext([[-0.72, 1.33], [0.14, 1.3], [0.1, 1.34], [-0.7, 1.37]], 1.28, 0.03, m);
    [-1, 1].forEach((a) => [-9, 9].forEach((b) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 28), t), r = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.235, 10), rim); [q, r].forEach((u) => { u.rotation.z = Math.PI / 2; u.position.set(X(x + a * 5.1), GL + 0.33, Z(y + b)); add(u, A); }); }));
` + s.slice(b);
P("  const RN = MOBILE ? 260 : 700", "  // kaluž světla pod každou lampou\n  [606, 656].forEach((x) => [625, 665, 705, 745].forEach((y) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: softT, color: 0xff9fc4, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); q.rotation.x = -Math.PI / 2; q.position.set(X(x), GL + 0.045, Z(y)); arrive.add(q); }));\n  const RN = MOBILE ? 260 : 700");
P("* smoothstep(0.0, 0.25, uW) * e,", "* smoothstep(0.0, 0.25, uW) * e * smoothstep(2.68, 2.85, abs(vW.x)),");
L("if (p && !now) {", "if (p && !now && !f.hned) {");
P("  LIDE = L;\n}", "  figs.forEach((f) => { f.hned = still; });\n  LIDE = L;\n}");
P("if (!SEL && Q.get(\"lide\") !== \"0\") try", "if (Q.get(\"malo\") === \"1\") { folk.visible = false; const l = []; scene.traverse((o) => { if (o.isPointLight) l.push(o); }); l.forEach((o) => o.parent.remove(o)); }\nif (!SEL && Q.get(\"lide\") !== \"0\") try");
P("./lide.mjs?v=26", "./lide.mjs?v=27");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s); fs.writeFileSync("lide.mjs", m);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=27")));
console.log("REAL10 v27 OK");
