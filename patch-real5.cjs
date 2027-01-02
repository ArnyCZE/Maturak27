// v23: bez nohou pod dlouhou sukní, podrobní sousedé u stolu
const fs = require("fs");
let m = fs.readFileSync("lide.mjs", "utf8"), s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (m.includes("/* BLÍZCÍ */")) { console.log("real5: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL5 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } set(t.replace(a, () => b)); };
const L = mk(() => m, (v) => { m = v; }), P = mk(() => s, (v) => { s = v; });
L("roughness: 0.34, metalness: 0.08, envMap: o.envTex, envMapIntensity: 0.75", "roughness: 0.43, metalness: 0.05, envMap: o.envTex, envMapIntensity: 0.55");
L("  function skinned(root, geo, mat, bones) {", `  // nohavice a nohy pod dlouhou sukní se nekreslí
  function noLegs(root) {
    root.traverse((m) => { if (!m.isSkinnedMesh || !/_body/.test(m.material.name)) return; const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, leg = [];
      for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (/Thigh|Calf/.test(m.skeleton.bones[si.getComponent(i, k)].name)) w += sw.getComponent(i, k); leg.push(w > 0.75); }
      const a = g.index.array, n = []; for (let i = 0; i < a.length; i += 3) if (!(leg[a[i]] && leg[a[i + 1]] && leg[a[i + 2]])) n.push(a[i], a[i + 1], a[i + 2]);
      m.geometry = g.clone(); m.geometry.setIndex(n); });
  }
  function skinned(root, geo, mat, bones) {`);
L("if (lady && L[2] !== undefined) skirt(root, B, pts, L[2], false); sash", "if (lady && L[2] !== undefined) { noLegs(root); skirt(root, B, pts, L[2], false); } sash");
L("  const sit = looks.map((L, li) => {\n    const lady = L[1], root = new THREE.Group(); root.add(klon(F[L[0] + \"-dav\"].scene));", "  const bake = (L, li, full) => {\n    const lady = L[1], root = new THREE.Group(); root.add(klon(F[L[0] + (full ? \"\" : \"-dav\")].scene));");
L("m.material = material(m.material, L, \"d\" + li); }); if (lady && L[2] !== undefined) skirt(root, B, pts, L[2], true);", "m.material = material(m.material, L, full ? li : \"d\" + li); }); if (lady && L[2] !== undefined) { noLegs(root); skirt(root, B, pts, L[2], true); }");
L("    return { lady, parts };\n  });\n  return {", `    return { lady, parts };
  };
  const sit = looks.map((L, li) => bake(L, li, false)), fine = looks.map((L, li) => bake(L, li, true));
  /* BLÍZCÍ */
  const NMAX = o.LO ? 14 : 28, DD = new THREE.Object3D(), ZR = new THREE.Matrix4().makeScale(0, 0, 0); let guests = [], close = [], big = null, sigN = "";
  const mtx = (q) => { DD.position.set(q.x, q.y, q.z); DD.rotation.set(0, q.ry, 0); DD.scale.setScalar(q.s); DD.updateMatrix(); return DD.matrix; };
  const far = () => { close.forEach((q) => q.v.meshes.forEach(([m, i]) => { m.setMatrixAt(i, mtx(q)); m.instanceMatrix.needsUpdate = true; })); close = []; sigN = ""; if (big) big.flat().forEach((m) => { m.count = 0; }); };
  return {
    far,
    near(cam, skip) {
      if (!big) return; const l = []; guests.forEach((q, i) => { if (q.v === skip) return; const d = Math.hypot(q.x - cam.x, q.y + 1 - cam.y, q.z - cam.z); if (d < 5.5) l.push([d, i]); });
      l.sort((a, b) => a[0] - b[0]); const pick = l.slice(0, NMAX).map((q) => q[1]).sort((a, b) => a - b), g = pick.join(); if (g === sigN) return;
      far(); sigN = g; close = pick.map((i) => guests[i]); const c = looks.map(() => 0);
      close.forEach((q) => { const k = mtx(q); big[q.li].forEach((m) => { m.setMatrixAt(c[q.li], k); }); c[q.li]++; q.v.meshes.forEach(([m, i]) => { m.setMatrixAt(i, ZR); m.instanceMatrix.needsUpdate = true; }); });
      big.forEach((a, li) => a.forEach((m) => { m.count = c[li]; m.instanceMatrix.needsUpdate = true; }));
    },`);
L("list.forEach((q) => { q.v.meshes = ms[q.li].map((m) => [m, q.ix]); }); return out;", `list.forEach((q) => { q.v.meshes = ms[q.li].map((m) => [m, q.ix]); }); guests = list; close = []; sigN = "";
      big = fine.map((s) => s.parts.map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, NMAX); im.count = 0; im.frustumCulled = false; im.receiveShadow = !o.LO; to.add(im); out.push(im); return im; })); return out;`);
P("function hideGuest(key) {\n", "function hideGuest(key) {\n  if (LIDE) LIDE.far();\n");
P("  const v = key && seatIndex[key]; if (!v) return;\n", "  const v = key && seatIndex[key]; if (!v) return; if (LIDE) LIDE.skip = v;\n");
P("const seenF = new THREE.Vector3();", "const seenF = new THREE.Vector3(); let nearT = 0;");
P("function stepPeople(dt, t) {\n", "function stepPeople(dt, t) {\n  if (still || (nearT -= dt) < 0) { nearT = 0.3; if (mode === \"over\" || flying) LIDE.far(); else LIDE.near(camera.position, ghost ? LIDE.skip : null); }\n");
P("./lide.mjs?v=22", "./lide.mjs?v=23");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("lide.mjs", m); fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=23")));
console.log("REAL5 v23 OK");
