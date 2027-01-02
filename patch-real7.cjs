// v25: fyzika sukní (setrvačnost, roztočení, vlnění), náklon při chůzi, plastičtější látky
const fs = require("fs");
let m = fs.readFileSync("lide.mjs", "utf8"), s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (m.includes("/* FYZIKA v25 */")) { console.log("real7: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL7 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } set(t.replace(a, () => b)); };
const L = mk(() => m, (v) => { m = v; }), P = mk(() => s, (v) => { s = v; });
L("  // převod pohybů na konkrétní postavu", `  /* FYZIKA v25 */
  // každá sukně má vlastní pružinu: dolní lem dobíhá za tělem, při otočce se stáčí a rozšiřuje odstředivou silou
  function cloth(f) {
    const k = f.root.getObjectByName("sukne"); if (!k) return; const u = { sway: { value: new THREE.Vector2() }, twist: { value: 0 }, flare: { value: 0 }, wave: { value: 0 }, tm: { value: Math.random() * 9 } }, mt = k.material.clone(); k.material = mt; f.u = u;
    mt.onBeforeCompile = (q) => { Object.assign(q.uniforms, { uSway: u.sway, uTwist: u.twist, uFlare: u.flare, uWave: u.wave, uTm: u.tm });
      q.vertexShader = "uniform vec2 uSway; uniform float uTwist, uFlare, uWave, uTm;\\n" + q.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\\n float cw = pow( clamp( ( 1.0 - position.y ) / 0.95, 0.0, 1.0 ), 1.5 ); float ca = atan( position.z, position.x ); float tw = uTwist * cw; transformed.xz = mat2( cos( tw ), sin( tw ), -sin( tw ), cos( tw ) ) * transformed.xz; transformed.xz *= 1.0 + cw * ( uFlare + uWave * ( sin( ca * 5.0 - uTm * 5.0 + position.y * 5.0 ) + 0.6 * sin( ca * 3.0 + uTm * 3.4 ) ) ); transformed.xz += uSway * cw; transformed.y += cw * ( uFlare * 0.16 + dot( uSway, uSway ) * 0.5 );"); };
    mt.customProgramCacheKey = () => "sukne";
  }
  const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function physics(f, dt, x, z, ry) {
    const p = f.ph; if (!p || Math.hypot(x - p.x, z - p.z) > 1.2) { f.ph = { x, z, hx: x, hz: z, vx: 0, vz: 0, ry, a: ry, w: 0, sx: 0, sz: 0, om: 0 }; return; }
    if (dt <= 0) return; const n = Math.ceil(dt / 0.017), h = dt / n, vx = (x - p.x) / dt, vz = (z - p.z) / dt, om = angle(ry - p.ry) / dt, x0 = p.x, z0 = p.z, r0 = p.ry;
    for (let i = 1; i <= n; i++) { const tx = x0 + (x - x0) * i / n, tz = z0 + (z - z0) * i / n, ta = r0 + angle(ry - r0) * i / n;      // pružina s tlumením, pevný krok
      p.vx += ((tx - p.hx) * 62 - p.vx * 7.5 + vx * 3.2) * h; p.vz += ((tz - p.hz) * 62 - p.vz * 7.5 + vz * 3.2) * h; p.hx += p.vx * h; p.hz += p.vz * h; p.w += (angle(ta - p.a) * 46 - p.w * 6 + om * 2.6) * h; p.a += p.w * h; }
    const sp = Math.hypot(vx, vz), ax = vx - p.sx, az = vz - p.sz; p.sx += ax * Math.min(1, dt * 7); p.sz += az * Math.min(1, dt * 7); p.om += (om - p.om) * Math.min(1, dt * 6); p.x = x; p.z = z; p.ry = ry;
    const c = Math.cos(ry), q = Math.sin(ry), loc = (a, b) => [a * c - b * q, a * q + b * c], e = loc(p.hx - x, p.hz - z), l = Math.hypot(...e), k = l > 0.24 ? 0.24 / l : 1;
    if (f.u) { f.u.sway.value.set(e[0] * k, e[1] * k); f.u.twist.value = -Math.max(-0.7, Math.min(0.7, angle(p.a - ry))); f.u.flare.value = Math.min(0.34, p.om * p.om * 0.045 + sp * 0.03); f.u.wave.value = Math.min(0.05, 0.006 + sp * 0.014 + Math.abs(p.om) * 0.012); f.u.tm.value += dt; }
    if (f.lean) { const g = loc(ax, az); f.root.rotation.x = Math.max(-0.13, Math.min(0.13, g[1] * 0.07)); f.root.rotation.z = Math.max(-0.1, Math.min(0.1, -p.om * sp * 0.022)); }
  }
  // převod pohybů na konkrétní postavu`);
L("    return skinned(root, g, silk(color), [B.Bip01_Pelvis, B.Bip01_L_Thigh, B.Bip01_R_Thigh, B.Bip01_L_Calf, B.Bip01_R_Calf]);", "    const k = skinned(root, g, silk(color), [B.Bip01_Pelvis, B.Bip01_L_Thigh, B.Bip01_R_Thigh, B.Bip01_L_Calf, B.Bip01_R_Calf]); k.name = \"sukne\"; return k;");
L("f.speed = SPEED[T.lady]; all.push(f); return f;", "f.speed = SPEED[T.lady]; if (!o.LOWQ || o.fyzika) cloth(f); f.step = (dt, x, z, ry) => physics(f, dt, x, z, ry); all.push(f); return f;");
L("k = 1 + (dav ? 0.05 : 0.075) * sm(top - 0.1, 0.1, ys[j])", "k = 1 + (dav ? 0.06 : 0.1) * sm(top - 0.08, 0.1, ys[j])");
L("n.metalness = 0; rim", "n.metalness = 0; if (n.normalMap) n.normalScale.multiplyScalar(body ? 1.7 : 1.2); rim");
P("    f.serpa.visible = !!f.old && f.old.visible; f.drive(f, t); f.wait += dt;", "    f.serpa.visible = !!f.old && f.old.visible; f.drive(f, t); f.wait += dt;\n    if (!still) { const e = f.root.matrixWorld.elements, er = f.g.matrixWorld.elements; f.step(dt, seenF.x, seenF.z, Math.atan2(er[8], er[10])); }");
P("  avatars.forEach((a, i) => on(a.g,", "  figs.slice(-walkers.length).forEach((f) => { f.lean = true; });\n  avatars.forEach((a, i) => on(a.g,");
P("  talkers.forEach((g, i) => on(g, is(g), nx(is(g)),", "  figs.slice(-avatars.length).forEach((f) => { f.lean = true; });\n  talkers.forEach((g, i) => on(g, is(g), nx(is(g)),");
P("./lide.mjs?v=24", "./lide.mjs?v=25");
if (bad) { process.exitCode = 1; return; }
s = s.replace("const e = f.root.matrixWorld.elements, er", "const er");
fs.writeFileSync("lide.mjs", m); fs.writeFileSync("pohled.mjs", s);
let h = fs.readFileSync("lide-test.html", "utf8");
h = h.replace('  L.all.forEach((f) => { f.mx.update(+Q.get("t") || 0.4); });', '  L.all.forEach((f) => { f.mx.update(+Q.get("t") || 0.4); const sim = Q.get("sim"); if (sim) { f.lean = sim === "chuze"; let x = 0, z = 0, r = 0; const N = 90; for (let i = 0; i < N; i++) { if (sim === "otocka") r += 0.045; else if (i < 70) z += 0.02; f.step(1 / 60, x, z, r); } } });');
fs.writeFileSync("lide-test.html", h);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=25")));
console.log("REAL7 v25 OK", h.includes("otocka"));
