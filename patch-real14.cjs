// v31: temná filmová nálada: mapa místního světla, opar, paprsky s prachem, nižší celkové světlo, lesklejší bar a parket
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), h = fs.readFileSync("hra.html", "utf8"), bad = 0;
if (s.includes("/* NÁLADA v31 */")) { console.log("real14: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL14 NENALEZENO/VICKRAT:", n, a.slice(0, 110)); return; } set(t.replace(a, () => b)); };
const P = mk(() => s, (v) => { s = v; }), H = mk(() => h, (v) => { h = v; });

/* --- mapa místního světla pro všechny materiály: jeden obrázek místo desítek lamp --- */
P("/* ---------- základ ---------- */", `/* NÁLADA v31 */
// obrázek shora: kde je od čeho světlo. Tři patra pod sebou: přízemí, galerie, venek. Cena na výkon skoro nulová.
const VOL = { k: { value: SEL ? 0 : 1 }, tm: { value: 0 }, op: { value: 1 }, px: { value: 400 }, cone: null, c: document.createElement("canvas") }; VOL.c.width = 512; VOL.c.height = 1142;
VOL.t = new THREE.CanvasTexture(VOL.c); VOL.t.flipY = false; VOL.t.generateMipmaps = false; VOL.t.minFilter = THREE.LinearFilter; VOL.t.colorSpace = THREE.NoColorSpace; VOL.u = { value: VOL.t };
if (!SEL) {
  const C = THREE.ShaderChunk, add = (q) => { q.uniforms.uLM = VOL.u; q.uniforms.uLk = VOL.k; }, base = function (q) { add(q); };
  C.lights_pars_begin = "uniform sampler2D uLM; uniform float uLk;\\n" + C.lights_pars_begin;
  C.lights_fragment_end += \`
  { mat3 lmR = transpose( mat3( viewMatrix ) ); vec3 lmP = cameraPosition - lmR * vViewPosition, lmN = lmR * normal; vec2 lmQ = ( lmP.xz + lmN.xz * 0.55 ) / 0.1525 + vec2( 631.0, 422.0 );
    float lmO = step( 600.0, lmP.z / 0.1525 + 422.0 ), lmU = clamp( ( lmQ.x - 450.0 ) / 364.0, 0.004, 0.996 ), lmV = clamp( ( lmQ.y - 300.0 ) / 305.0, 0.005, 0.995 ) * 430.0, lmT = smoothstep( 2.7, 3.45, lmP.y );
    float lmX = 860.0 + clamp( ( lmQ.y - 600.0 ) / 200.0, 0.006, 0.994 ) * 282.0;
    vec3 lmA = texture2D( uLM, vec2( lmU, mix( lmV, lmX, lmO ) / 1142.0 ) ).rgb, lmB = texture2D( uLM, vec2( lmU, mix( lmV + 430.0, lmX, lmO ) / 1142.0 ) ).rgb; vec3 lmC = mix( lmA, lmB, lmT );
    float lmH = lmP.y - ( lmO > 0.5 ? -3.6 : lmT > 0.5 ? 3.5 : 0.0 );
    lmC = lmC * lmC * 3.2 * uLk * ( 0.62 + 0.38 * lmN.y ) * mix( 0.6, 1.0, smoothstep( 0.05, 0.7, lmH ) ) * mix( 1.0, 0.45, smoothstep( 2.2, 4.4, lmH ) );
    reflectedLight.directDiffuse += lmC * BRDF_Lambert( material.diffuseColor ); }
\`;
  Object.defineProperty(THREE.Material.prototype, "onBeforeCompile", { configurable: true, get() { return this.__obc || base; }, set(f) { this.__obc = function (q, r) { f.call(this, q, r); add(q); }; } });
}
/* ---------- základ ---------- */`);

/* --- míň plošného světla, místní světla slábnou se čtvercem vzdálenosti --- */
P("{ emissive: 0x4a3c2e }", "{ emissive: SEL ? 0x4a3c2e : 0x1a130d }");
P("emissive: 0x4a3828, shadowSide", "emissive: SEL ? 0x4a3828 : 0x1c140d, shadowSide");
P("lit(0xe4d6bf, 0x5a4632), stair = lit(0x6f665c, 0x2a221b)", "lit(0xe4d6bf, SEL ? 0x5a4632 : 0x21170f), stair = lit(0x6f665c, SEL ? 0x2a221b : 0x120e0b)");
P("lit(0x7d7368, 0x30271f)", "lit(0x7d7368, SEL ? 0x30271f : 0x15110d)");
P("lit(0xe9dfcd, 0x6a5540)", "lit(0xe9dfcd, SEL ? 0x6a5540 : 0x22180f)");
P("fasM.emissiveIntensity = 0.55;", "fasM.emissiveIntensity = SEL ? 0.55 : 0.34;");
P("new THREE.PointLight(c, i, d, 1.6);", "new THREE.PointLight(c, SEL ? i : i * 1.25, d, SEL ? 1.6 : 2);");
P("new THREE.SpotLight(0xffc27a, 170, 24, 0.5, 0.6, 1.7)", "new THREE.SpotLight(0xffc27a, SEL ? 170 : 270, 24, 0.5, 0.6, SEL ? 1.7 : 2)");
P("new THREE.SpotLight(c, 70, 14, 0.5, 0.8, 1.6)", "new THREE.SpotLight(c, SEL ? 70 : 135, 16, 0.5, 0.8, SEL ? 1.6 : 2)");
P("dl.intensity = HI ? 92 : 80;", "dl.intensity = HI ? 165 : 145;");
P("new THREE.SpotLight(0xffe0b8, 0, 7, 0.78, 0.85, 1.5)", "new THREE.SpotLight(0xffe0b8, 0, 7, 0.78, 0.9, 2)");
P("new THREE.Vector2(4, 4), 0.34, 0.55, 0.95)", "new THREE.Vector2(4, 4), 0.38, 0.6, 0.9)");
P("renderer.toneMappingExposure = 1.28 - e * 0.26; }", "renderer.toneMappingExposure = 1.06 - e * 0.28; }");
P("hemi.intensity = (hemi.userData.i || hemi.intensity) * (1.45 - e * 0.9); ", "");

/* --- lesk: bar, parket, dřevo --- */
P("0, 1.08, mat(0xb5301d, 0.4), {", "0, 1.08, mat(0xb5301d, 0.24, 0, { envMapIntensity: 0.6 }), {");
P("1.08, 1.13, mat(0x2a2320, 0.3));", "1.08, 1.13, mat(0x1b1512, 0.1, 0.15, { envMapIntensity: 1.5 }));\nif (!SEL) slab(755, 320, 755.35, 358, 0.05, 0.09, ledM, { recv: false });");
P("roughness: 0.62, envMap: envTex, envMapIntensity: 0.55 })", "roughness: SEL ? 0.62 : 0.5, envMap: envTex, envMapIntensity: SEL ? 0.55 : 0.85 })");

/* --- prach: nahrazený prachem v paprscích --- */
P("if (SHOWY && HI) { const l = []; for (let i = 0; i < 520; i++)", "if (SHOWY && HI && SEL) { const l = []; for (let i = 0; i < 520; i++)");

/* --- opar, paprsky, nástěnná světla --- */
P("/* LIDÉ v22 */", `if (!SEL) (() => {
  /* namalování mapy světla */
  const g = VOL.c.getContext("2d"), rows = [[0, 430, 300, 305], [430, 430, 300, 305], [860, 282, 600, 200]];
  const on = (r, f) => { const [y0, hh, p0, pl2] = rows[r], kx = 512 / 364, ky = hh / pl2; g.save(); g.beginPath(); g.rect(0, y0, 512, hh); g.clip(); g.globalCompositeOperation = "lighter"; f((x, y, rad, c, a) => { const px = (x - 450) * kx, py = y0 + (y - p0) * ky, q = rad * kx, l = g.createRadialGradient(px, py, 0, px, py, q); [[0, 1], [0.25, 0.78], [0.5, 0.42], [0.75, 0.13], [1, 0]].forEach((w) => l.addColorStop(w[0], "rgba(" + c + "," + a * w[1] + ")")); g.fillStyle = l; g.fillRect(px - q, py - q, q * 2, q * 2); }); g.restore(); };
  const WARM = "255,190,120", AMB = "255,160,80", COOL = "90,145,255", NEU = "255,225,190", ROSE = "255,150,190";
  g.fillStyle = "rgb(34,27,24)"; g.fillRect(0, 0, 512, 860); g.fillStyle = "rgb(20,24,44)"; g.fillRect(0, 860, 512, 282);
  const bay = Array.from({ length: BAYS }, (_, i) => H.x0 + (i + 0.5) * (H.x1 - H.x0) / BAYS);
  on(0, (o) => {
    for (let i = 0; i < 9; i++) o(520 + i * 27, 430, 20, WARM, 0.42); [[506, 340], [506, 385], [742, 340], [742, 385]].forEach((q) => o(q[0], q[1], 22, WARM, 0.4));
    [[465, 565], [700, 800]].forEach((r) => { for (let i = 0; i < 5; i++) [482, 516].forEach((y) => o(r[0] + (r[1] - r[0]) * i / 4, y, 19, WARM, 0.4)); });
    for (let i = 0; i < 6; i++) [612, 650].forEach((x) => o(x, 484 + i * 21, 20, WARM, 0.4));
    for (let i = 2; i < 11; i++) [316, 408].forEach((y) => o(505 + i * 21, y, 21, WARM, 0.2));
    ids.forEach((id) => { const t = tables[id]; if (t.base < 1) o(t.x / S + 631, t.z / S + 422, 15, AMB, 0.46); });
    o(590, 386, 46, WARM, 0.4); o(575, 366, 24, ROSE, 0.22); o(608, 405, 24, COOL, 0.26); o(536, 386, 30, AMB, 0.5);
    [325, 339, 353].forEach((y) => { o(758, y, 19, AMB, 0.5); o(754, y, 9, COOL, 0.3); }); o(762, 364, 12, COOL, 0.4);
    bay.forEach((x) => o(x - 18, 313, 17, COOL, 0.42)); BOOTHS.forEach((b) => o(b.x + b.d * 8, b.y, 24, NEU, 0.6));
  });
  on(1, (o) => {
    for (let i = 0; i < 13; i++) { const x = 505 + i * 21; o(x, 408, 22, WARM, 0.3); if (x < 540 || x > 720) o(x, 316, 24, WARM, 0.34); }
    ids.forEach((id) => { const t = tables[id]; if (t.base > 1) o(t.x / S + 631, t.z / S + 422, 14, AMB, 0.48); });
    for (let y = 330; y <= 415; y += 12) { o(RAIL_W + 3, y, 11, COOL, 0.22); o(RAIL_E - 3, y, 11, COOL, 0.22); } for (let x = 540; x < 724; x += 12) o(x, RAIL_S - 3, 11, COOL, 0.22);
    bay.forEach((x) => o(x, 311, 20, WARM, 0.3)); [330, 365, 400, 435].forEach((y) => { o(496, y, 15, WARM, 0.36); o(766, y, 15, WARM, 0.36); }); for (let i = 0; i < 6; i++) o(530 + i * 40, 455, 15, WARM, 0.36); o(590, 386, 40, NEU, 0.16);
  });
  on(2, (o) => {
    [606, 656].forEach((x) => [625, 665, 705, 745].forEach((y) => o(x, y, 30, ROSE, 0.5))); o(631, 603, 36, WARM, 0.62);
    for (let i = 0; i < 12; i++) o(473 + i * 29.5, 604, 20, WARM, 0.3); cars.forEach(([x, y], i) => o(x, y, 20, i % 2 ? "70,200,255" : "255,70,190", 0.3));
  });
  VOL.t.needsUpdate = true;

  /* paprsky: kužel, který k okrajům mizí, s jemně plujícím oparem */
  const shaft = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { uC: { value: new THREE.Color(c) }, uTm: VOL.tm, uOp: VOL.op },
    vertexShader: "uniform vec3 uC; varying vec3 vC, vN, vW; varying float vL; void main(){ mat4 m = modelMatrix;\\n#ifdef USE_INSTANCING\\n m = modelMatrix * instanceMatrix;\\n#endif\\n vC = uC;\\n#ifdef USE_INSTANCING_COLOR\\n vC *= instanceColor;\\n#endif\\n vL = 1.0 - uv.y; vN = mat3(m) * vec3(position.x, 0.0, position.z); vec4 w = m * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "uniform float uTm, uOp; varying vec3 vC, vN, vW; varying float vL; void main(){ vec3 d = cameraPosition - vW; float l = length(d), e = abs(dot(normalize(vN), d / l)); float n = sin(vW.x * 1.7 + uTm * 0.23) * sin(vW.y * 1.3 - uTm * 0.17 + vW.x) * sin(vW.z * 1.9 + uTm * 0.19); float a = uOp * e * e * e * pow(1.0 - vL, 1.35) * smoothstep(0.0, 0.03, vL) * smoothstep(0.5, 2.6, l) * (0.85 + 0.35 * n); gl_FragColor = vec4(vC, a);\\n#include <tonemapping_fragment>\\n#include <colorspace_fragment>\\n}" });
  beams.children.forEach((b) => { const c = b.material.color; b.material = shaft(c); b.material.uniforms.uC.value.multiplyScalar(0.3); });
  const geo = new THREE.CylinderGeometry(0.13, 1, 1, 20, 1, true).translate(0, -0.5, 0), put2 = (list, to) => { const im = new THREE.InstancedMesh(geo, shaft(0xffffff), list.length); list.forEach((q, i) => { D.position.set(q.x, q.y, q.z); D.rotation.set(q.rx || 0, 0, q.rz || 0); D.scale.set(q.r, q.l, q.r); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, new THREE.Color(q.c).multiplyScalar(q.a)); }); im.frustumCulled = false; im.renderOrder = 3; to.add(im); D.rotation.set(0, 0, 0); D.scale.setScalar(1); return im; };
  const IN = [], OU = [];
  for (let i = 0; i < 13; i++) [316, 408].forEach((y, k) => { const x = 505 + i * 21, g2 = x < RAIL_W || x > RAIL_E; if (MOBILE && (i + k) % 2) return; IN.push({ x: X(x), y: 7.48, z: Z(y), r: g2 ? 1 : 1.35, l: g2 ? 3.9 : 6.6, c: 0xffc98c, a: 0.16 }); });
  for (let i = 0; i < BAYS; i++) IN.push({ x: xL + i * bw + 0.4, y: 2.8, z: zN + 0.25, r: 0.75, l: 3.7, rx: -0.85, c: 0x6ea0ff, a: 0.3 });
  [325, 339, 353].forEach((y) => IN.push({ x: X(753.5), y: G0 - 0.05, z: Z(y), r: 0.75, l: 2.7, c: 0xffa95c, a: 0.22 }));
  if (!MOBILE) for (let i = 0; i < 9; i += 2) IN.push({ x: X(520 + i * 27), y: G0 - 0.04, z: Z(430), r: 0.8, l: 2.9, c: 0xffc98c, a: 0.14 });
  for (let i = 0; i < 4; i++) IN.push({ x: X(i % 2 ? 650 : 612), y: HS - 0.05, z: Z(484 + (i >> 1) * 42), r: 0.85, l: 3, c: 0xffc98c, a: 0.14 });
  VOL.cone = put2(IN, inside);
  [606, 656].forEach((x) => [625, 665, 705, 745].forEach((y) => OU.push({ x: X(x), y: GL + 3.45, z: Z(y), r: 1.75, l: 3.4, c: 0xffaccb, a: 0.3 }))); [615, 631, 647].forEach((x) => OU.push({ x: X(x), y: GL + 2.72, z: Z(604), r: 1.3, l: 3, rx: -0.35, c: 0xffc98c, a: 0.24 }));
  put2(OU, arrive);

  /* studené škvíry u závěsů a teplá nástěnná světla */
  inst(new THREE.BoxGeometry(0.06, 2.7, 0.02), glow(0x5f95ff), Array.from({ length: BAYS }, (_, i) => ({ x: xL + i * bw + 0.36, y: 1.42, z: zN + 0.2 })), { recv: false, to: inside });
  const sc = []; for (let i = 1; i < BAYS; i++) sc.push({ x: xL + i * bw, y: 2.75, z: zN + 0.72 }); [330, 365, 400, 435].forEach((y) => { sc.push({ x: xL + 0.08, y: FG + 1.95, z: Z(y) }); sc.push({ x: xR - 0.08, y: FG + 1.95, z: Z(y) }); }); for (let i = 0; i < 6; i++) sc.push({ x: X(530 + i * 40), y: FG + 1.95, z: zS - 0.08 });
  inst(new THREE.CylinderGeometry(0.055, 0.04, 0.24, 12), bulbM, sc, { recv: false, to: inside }); halo(sc, 1.25, 0xffb765, 0.42, inside);

  /* prach jen tam, kde na něj dopadá světlo */
  const motes = (list, per, to, c) => {
    const p = [], f = []; list.forEach((q) => { for (let i = 0; i < per; i++) { const k = 0.12 + 0.85 * Math.random(), a = Math.random() * 6.283, r = q.r * (0.13 + 0.87 * k) * Math.sqrt(Math.random()) * 0.85; D.position.set(Math.cos(a) * r, -k * q.l, Math.sin(a) * r).applyEuler(new THREE.Euler(q.rx || 0, 0, 0)); p.push(q.x + D.position.x, q.y + D.position.y, q.z + D.position.z); f.push(Math.random() * 6.283); } });
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute("ph", new THREE.Float32BufferAttribute(f, 1));
    const m = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTm: VOL.tm, uOp: VOL.op, uPx: VOL.px, uC: { value: new THREE.Color(c) } },
      vertexShader: "attribute float ph; uniform float uTm, uPx; varying float vA; void main(){ vec3 q = position + vec3(sin(uTm * 0.21 + ph * 3.0), sin(uTm * 0.16 + ph * 5.0) * 0.8, cos(uTm * 0.19 + ph * 2.0)) * 0.28; vec4 v = viewMatrix * modelMatrix * vec4(q, 1.0); float d = -v.z; gl_PointSize = clamp(0.022 * uPx * projectionMatrix[1][1] / max(d, 0.1), 1.0, 7.0); vA = (0.45 + 0.55 * sin(uTm * 0.9 + ph * 7.0)) * smoothstep(0.3, 1.2, d) * smoothstep(16.0, 6.0, d); gl_Position = projectionMatrix * v; }",
      fragmentShader: "uniform vec3 uC; uniform float uOp; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC, max(0.0, vA) * uOp * 0.6 * smoothstep(1.0, 0.1, r));\\n#include <tonemapping_fragment>\\n#include <colorspace_fragment>\\n}" })); m.frustumCulled = false; m.renderOrder = 4; to.add(m); D.position.set(0, 0, 0);
  };
  motes(IN, MOBILE ? 14 : 30, inside, 0xffdcae); motes(OU, MOBILE ? 10 : 22, arrive, 0xffc4dc);
  scene.remove(key.target); if (!LOWQ) [wallM, wallIn, white].forEach((m) => { m.roughness = 0.88; });
})();
// celkové světlo podle místa: uvnitř teplé a tlumené, venku studené
const MC = { a: new THREE.Color(0xffd9b0), b: new THREE.Color(0x7f9ce0), c: new THREE.Color(0x33241a), d: new THREE.Color(0x2b2340), e: new THREE.Color(0xffe2b8), f: new THREE.Color(0x8fabff), g: new THREE.Color(0x23170e), h: new THREE.Color(0x141a38) };
function stepMood(t) {
  if (SEL) return; const over = mode === "over", z = camera.position.z / S + 422, k = over ? 0 : Math.max(0, Math.min(1, (z - 560) / 50)), ev = 1.45 - GFX.eve * 0.9, hz = GFX.haze * 2;
  hemi.color.lerpColors(MC.a, MC.b, k); hemi.groundColor.lerpColors(MC.c, MC.d, k); key.color.lerpColors(MC.e, MC.f, k); scene.fog.color.lerpColors(MC.g, MC.h, k);
  hemi.intensity = (over ? 0.62 : 0.24 + 0.14 * k) * ev; key.intensity = (over ? 0.5 : 0.13 + 0.16 * k) * ev; VOL.k.value = over ? 0.85 : 1; scene.fog.density = over ? 0 : (0.02 + 0.003 * k) * Math.sqrt(hz);
  VOL.tm.value = t; VOL.op.value = hz; VOL.px.value = host.clientHeight * ratio * 0.5;
}

/* LIDÉ v22 */`);
P("  frameId++; stepWet(", "  stepMood(t); frameId++; stepWet(");
P("wet: 0.5, eve: 0.5,", "wet: 0.5, eve: 0.5, haze: 0.5,");
P("slow++; if (slow === 2) DYN.on = false;", "slow++; if (slow === 1 && VOL.cone) VOL.cone.count = Math.ceil(VOL.cone.count / 2); if (slow === 2) DYN.on = false;");
P('rng("gWet",', 'rng("gHaz", (v) => { GFX.haze = v; }); rng("gWet",');
H("  <label>Lesk parketu", '  <label>Opar a paprsky <small>čistý vzduch až mlha</small><input type="range" id="gHaz" min="0" max="100" value="50"></label>\n  <label>Lesk parketu');
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s); fs.writeFileSync("hra.html", h);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=31")));
console.log("REAL14 v31 OK");
