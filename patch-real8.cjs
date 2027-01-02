// v26: vlasy, pohled za hráčem, váha při chůzi, kamera s pružinou, mokrá dlažba, panel Grafika, povrchy z vlastního webu
const fs = require("fs");
if (!fs.existsSync("textury/book_pattern_nor_gl.jpg")) { console.log("real8: chybí textury, čekám"); return; }
let m = fs.readFileSync("lide.mjs", "utf8"), s = fs.readFileSync("pohled.mjs", "utf8"), h = fs.readFileSync("hra.html", "utf8"), bad = 0;
if (s.includes("/* GRAFIKA v26 */")) { console.log("real8: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL8 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } set(t.replace(a, () => b)); };
const L = mk(() => m, (v) => { m = v; }), P = mk(() => s, (v) => { s = v; }), H = mk(() => h, (v) => { h = v; });
/* --- vlasy a hlava --- */
L("  const angle = (a) => Math.atan2", `  // konečky vlasů dobíhají za hlavou a lehce se hýbou
  function hair(f) {
    const hd = f.root.getObjectByName("Bip01_Head"); f.head = hd; if (!hd || !f.lady) return; const hy = new V3(); f.root.updateMatrixWorld(true); hd.getWorldPosition(hy); f.root.worldToLocal(hy);
    f.uh = { sway: { value: new THREE.Vector2() }, tm: { value: Math.random() * 9 } };
    f.root.traverse((k) => { if (!k.isMesh || !/_opacity/.test(k.material.name)) return; const old = k.material.onBeforeCompile, mt = k.material.clone(); mt.name = k.material.name; k.material = mt;
      mt.onBeforeCompile = (q) => { old(q); Object.assign(q.uniforms, { uHs: f.uh.sway, uHt: f.uh.tm }); q.vertexShader = "uniform vec2 uHs; uniform float uHt;\\n" + q.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\\n float hw = smoothstep( " + (hy.y + 0.1).toFixed(3) + ", " + (hy.y - 0.13).toFixed(3) + ", transformed.y ) * ( 1.0 - smoothstep( 0.07, 0.1, transformed.z ) ); transformed.xz += hw * ( uHs + 0.0035 * vec2( sin( uHt * 2.1 + transformed.y * 21.0 ), cos( uHt * 1.7 + transformed.x * 25.0 ) ) );"); };
      mt.customProgramCacheKey = () => "vlasy" + hy.y.toFixed(3); });
  }
  const hb = new THREE.Quaternion(), hr = new THREE.Quaternion(), YY = new V3(0, 1, 0);
  // hosté zblízka otočí hlavu za hráčem, nejvýš o 50 stupňů
  function gaze(f, to, on, dt) {
    const k = f.head; if (!k) return; if (!f.hs) { f.hs = new THREE.Quaternion(9, 9, 9, 9); f.h0 = new THREE.Quaternion(); f.lk = 0; } if (k.quaternion.equals(f.hs)) k.quaternion.copy(f.h0); else f.h0.copy(k.quaternion);
    k.getWorldPosition(pa); const e = f.root.matrixWorld.elements, ry = Math.atan2(e[8], e[10]), a = angle(Math.atan2(to.x - pa.x, to.z - pa.z) - ry), t = on && Math.abs(a) < 1.9 ? Math.max(-0.87, Math.min(0.87, a * 0.75)) : 0; f.lk += (t - f.lk) * Math.min(1, dt * 3.2);
    if (Math.abs(f.lk) > 0.005) { k.parent.getWorldQuaternion(hb); hr.setFromAxisAngle(YY, f.lk).multiply(hb); k.quaternion.premultiply(hb.invert().multiply(hr)); } f.hs.copy(k.quaternion);
  }
  const angle = (a) => Math.atan2`);
L("    if (f.lean) { const g", "    if (f.uh) { f.uh.sway.value.set(Math.max(-0.045, Math.min(0.045, e[0] * 0.3)), Math.max(-0.045, Math.min(0.03, e[1] * 0.3))); f.uh.tm.value += dt; }\n    if (f.hit) { f.hit = Math.max(0, f.hit - dt * 2.2); f.root.rotation.x = -Math.sin(f.hit * 3) * 0.09 * f.hit; }\n    if (f.lean) { const g");
L("cloth(f); f.step =", "{ cloth(f); hair(f); } f.gaze = (to, on, dt) => gaze(f, to, on, dt); f.step =");
/* --- povrchy z vlastního webu --- */
P('"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/" + n + "/" + n + "_" + k + "_1k.jpg"', '"textury/" + n + "_" + k + ".jpg"');
/* --- váha při chůzi, náraz do lidí --- */
P("  const n = Math.hypot(f, r);\n  if (n > 0.08) {", "  if (!still && !FR.pulse) { const k = 1 - Math.exp(-dt * (f || r ? 7.5 : 10)); f = FR.vf = (FR.vf || 0) + (f - (FR.vf || 0)) * k; r = FR.vr = (FR.vr || 0) + (r - (FR.vr || 0)) * k; }\n  const n = Math.hypot(f, r);\n  if (n > 0.08) {");
P("< Math.hypot(X(FR.x) - m.g.position.x, Z(FR.y) - m.g.position.z)) return false; }", "< Math.hypot(X(FR.x) - m.g.position.x, Z(FR.y) - m.g.position.z)) { bump(m.g); return false; } }");
P("function tryMove(dx, dy) {", `const CAM = { x: 0, z: 0, vx: 0, vz: 0, roll: 0, yaw: 0, shake: 0, on: false }; let bumpT = 0;
function bump(g) {
  const n = performance.now(); if (n - bumpT < 700 || !LIDE) return; bumpT = n; if (!CALM) CAM.shake = keys.run ? 1 : 0.4;
  figs.forEach((f) => { if (f.g !== g && f.g.parent !== g) return; f.hit = 1; if (f.ph) { const a = f.ph.x - X(FR.x), b = f.ph.z - Z(FR.y), l = Math.hypot(a, b) || 1; f.ph.vx += a / l * 2.6; f.ph.vz += b / l * 2.6; } });
}
function tryMove(dx, dy) {`);
/* --- kamera: pružina, širší záběr při běhu, náklon v zatáčce, otřes při nárazu --- */
P("if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * 0.25; camera.updateProjectionMatrix(); }\n  const av = avatars[avaI];", `const fw = fov + (!still && !CALM && moving && keys.run ? 7 : 0); if (Math.abs(camera.fov - fw) > 0.05) { camera.fov += (fw - camera.fov) * (fw === fov && camera.fov <= fov ? 0.25 : 1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
  if (!snap && !CALM) { const w = dt > 0 ? Math.max(-3, Math.min(3, Math.atan2(Math.sin(yaw - CAM.yaw), Math.cos(yaw - CAM.yaw)) / dt)) : 0; CAM.roll += ((moving ? w * 0.011 : 0) - CAM.roll) * (1 - Math.exp(-dt * 5)); CAM.shake *= Math.exp(-dt * 6); camera.rotateZ(CAM.roll + Math.sin(dt2 * 47) * 0.006 * CAM.shake); camera.rotateX(Math.sin(dt2 * 39) * 0.008 * CAM.shake); } CAM.yaw = yaw;
  const far1 = Math.hypot(hx - CAM.x, hz - CAM.z) > 1.1; if (snap || CALM || far1) { CAM.x = hx; CAM.z = hz; CAM.vx = CAM.vz = 0; } else { const n = Math.ceil(dt / 0.012) || 1, q = dt / n; for (let i = 0; i < n; i++) { CAM.vx += ((hx - CAM.x) * 190 - CAM.vx * 25) * q; CAM.vz += ((hz - CAM.z) * 190 - CAM.vz * 25) * q; CAM.x += CAM.vx * q; CAM.z += CAM.vz * q; } }
  const av = avatars[avaI];`);
P("    cp.set(hx + ox * side, FR.cy + 1.62, hz + oz * side);", "    const cs = camOk(CAM.x / S + 631, CAM.z / S + 422, FR.cy + 1.6) ? 1 : 0; cp.set((cs ? CAM.x : hx) + ox * side, FR.cy + 1.62, (cs ? CAM.z : hz) + oz * side);");
/* --- hlavy za hráčem --- */
P("f.mx.update(f.ok ? f.wait : 0.001); f.wait = 0; f.ok = 1; }", "f.mx.update(f.ok ? f.wait : 0.001); f.wait = 0; f.ok = 1; if (!still && d < 7 && f.g !== avatars[avaI].g) f.gaze(camera.position, d < 4.2 && /talk|listen|idle/.test(f.cur), dt); }");
/* --- zrcadlo parketu: nastavitelný lesk --- */
P("tN: { value: null } },", "tN: { value: null }, uG: { value: 1 } },");
P("uniform sampler2D tDiffuse; uniform sampler2D tN; varying", "uniform sampler2D tDiffuse; uniform sampler2D tN; uniform float uG; varying");
P("gl_FragColor = vec4(c / s, f);", "gl_FragColor = vec4(c / s, min(0.95, f * uG));");
/* --- mokrá dlažba a déšť před Ideonem --- */
P("// živé stíny: každý snímek", `let puddle = null, rain = null;
if (SHOWY && !LOWQ) {
  const pw = 150 * S, ph = 150 * S; puddle = new Reflector(new THREE.PlaneGeometry(pw, ph), { textureWidth: MOBILE ? 384 : 1024, textureHeight: MOBILE ? 320 : 640, clipBias: 0.003, shader: { name: "dlazba",
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uW: { value: 0.55 }, uT: { value: 0 } },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform float uW, uT; varying vec4 vU; varying vec3 vW; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ vec2 p = vW.xz; float a = n(p * 0.55) * 0.65 + n(p * 1.7) * 0.35, pud = smoothstep(0.78 - uW * 0.5, 0.86 - uW * 0.5, a); vec2 r = (vec2(n(p * 9.0 + uT * 1.6), n(p * 9.0 - uT * 1.3 + 7.0)) - 0.5) * 0.02 * uW; vec2 u = vU.xy / vU.w + r + (1.0 - pud) * (vec2(h(floor(p * 60.0)), h(floor(p * 60.0) + 3.0)) - 0.5) * 0.03; vec3 c = vec3(0.0); float s = 0.0; for (int i = -2; i <= 2; i++) { float w = 1.0 / (1.0 + float(i * i) * 0.5); c += min(texture2D(tDiffuse, u + vec2(0.0, float(i) * mix(0.014, 0.002, pud))).rgb, vec3(4.0)) * w; s += w; } vec3 V = normalize(cameraPosition - vW); float f = 0.06 + 0.9 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.4); float e = smoothstep(0.0, 2.0, 11.4 - abs(vW.x)); gl_FragColor = vec4(c / s, clamp(f * (pud + 0.35 * (1.0 - pud)) * smoothstep(0.0, 0.25, uW) * e, 0.0, 0.92));\\n#include <tonemapping_fragment>\\n#include <colorspace_fragment>\\n}" } });
  puddle.material.transparent = true; puddle.material.depthWrite = false; puddle.rotation.x = -Math.PI / 2; puddle.position.set(X(631), GL + 0.03, Z(678)); puddle.visible = false; scene.add(puddle);
  const RN = MOBILE ? 260 : 700, rp = new Float32Array(RN * 6); for (let i = 0; i < RN; i++) { const x = X(631) + (Math.random() - 0.5) * 24, y = GL + Math.random() * 8, z = Z(612) + Math.random() * 24; rp.set([x, y, z, x + 0.015, y + 0.32, z], i * 6); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3)); rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaebfe0, transparent: true, opacity: 0.22, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
}
function stepWet(dt) {
  if (!puddle) return; const on = mode !== "over" && GFX.mirror && camera.position.z > Z(560) && camera.position.y > GL + 0.1; puddle.visible = on && GFX.wet > 0.02; rain.visible = on && GFX.wet > 0.6; puddle.material.uniforms.uW.value = GFX.wet; puddle.material.uniforms.uT.value += dt;
  if (rain.visible && !still) { const a = rain.geometry.attributes.position, p = a.array, v = 9 * dt; for (let i = 0; i < p.length; i += 6) { p[i + 1] -= v; p[i + 4] -= v; if (p[i + 1] < GL) { p[i + 1] += 8; p[i + 4] += 8; } } a.needsUpdate = true; }
}
// živé stíny: každý snímek`);
P("const GFX = { mirror: !!mirror, ao: null };", "const GFX = { mirror: !!mirror, ao: null, wet: 0.5, eve: 0.5, bloom: true, fps: 0 };");
P("  frameId++; if (dots &&", "  frameId++; stepWet(Math.min(0.1, Math.max(0, t - (stepReal.t || t)))); stepReal.t = t; if (dots &&");
P("  orbit.enabled = over && !flying;\n}", "  orbit.enabled = over && !flying; hemi.userData.i = hemi.intensity; if (window.__eve) window.__eve();\n}");
P("tF = now; frames = 0; if (!still && GFX.ao", "tF = now; frames = 0; GFX.fps = Math.round(fps); if (window.__fps) window.__fps(); if (!still && GFX.ao");
P("loop(); $(\"load\").hidden = true;", `/* GRAFIKA v26 */
if ($("bGfx")) {
  const box = $("gfx"), rng = (id, f) => $(id).addEventListener("input", (e) => { f(+e.target.value / 100); dirty = 4; }), sw = (id, get, set) => { const b = $(id), p = () => { b.setAttribute("aria-checked", get() ? "true" : "false"); }; b.addEventListener("click", () => { set(!get()); p(); dirty = 4; }); p(); };
  $("bGfx").addEventListener("click", () => { const o = box.hidden; box.hidden = !o; $("bGfx").setAttribute("aria-expanded", o ? "true" : "false"); });
  window.__eve = () => { const e = GFX.eve; hemi.intensity = (hemi.userData.i || hemi.intensity) * (1.45 - e * 0.9); renderer.toneMappingExposure = 1.28 - e * 0.26; }; window.__fps = () => { $("gFps").textContent = still ? "úsporný režim" : GFX.fps + " snímků/s"; };
  rng("gEve", (v) => { GFX.eve = v; window.__eve(); }); rng("gWet", (v) => { GFX.wet = v; }); rng("gGlo", (v) => { if (mirror) mirror.material.uniforms.uG.value = v * 2; });
  const bp = () => composer && composer.passes.find((p) => p.strength !== undefined && p.threshold !== undefined); sw("gBlo", () => !!(bp() && bp().enabled), (v) => { if (bp()) bp().enabled = v; }); sw("gSha", () => DYN.on, (v) => { DYN.on = v && !LOWQ; }); sw("gRef", () => GFX.mirror, (v) => { GFX.mirror = v && !!mirror; });
  window.__eve(); window.__fps();
}
loop(); $("load").hidden = true;`);
H('<div id="card" aria-live="polite"></div>', `<div id="gfx" hidden role="group" aria-label="Nastavení grafiky">
  <div class="gr"><b>Grafika</b><span id="gFps"></span></div>
  <label>Večer <small>světlejší až noční</small><input type="range" id="gEve" min="0" max="100" value="50"></label>
  <label>Lesk parketu<input type="range" id="gGlo" min="0" max="100" value="50"></label>
  <label>Déšť venku <small>sucho až lijavec</small><input type="range" id="gWet" min="0" max="100" value="50"></label>
  <button class="sw" id="gBlo" role="switch"><span>Záře světel</span><i></i></button>
  <button class="sw" id="gSha" role="switch"><span>Živé stíny</span><i></i></button>
  <button class="sw" id="gRef" role="switch"><span>Odlesky na zemi</span><i></i></button>
</div>
<div id="card" aria-live="polite"></div>`);
H('  <button class="btn on" id="bSound"', '  <button class="btn on" id="bGfx" aria-expanded="false" aria-controls="gfx" aria-label="Nastavení grafiky"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg><span>Grafika</span></button>\n  <button class="btn on" id="bSound"');
H("</style>", `  #gfx { position:fixed; right:24px; top:72px; width:272px; max-width:calc(100vw - 16px); padding:16px; border-radius:20px; display:grid; gap:8px; background:var(--card); border:1px solid var(--line); -webkit-backdrop-filter:blur(20px) saturate(1.3); backdrop-filter:blur(20px) saturate(1.3); z-index:5; } #gfx[hidden] { display:none; }
  #gfx .gr { display:flex; justify-content:space-between; align-items:baseline; } #gfx .gr b { font-size:16px; line-height:24px; font-weight:600; } #gfx .gr span, #gfx small { font-size:12px; line-height:16px; color:var(--mut); font-weight:500; font-variant-numeric:tabular-nums; }
  #gfx label { display:grid; grid-template-columns:auto 1fr; gap:0 8px; align-items:baseline; } #gfx small { text-align:right; } #gfx input { grid-column:1/-1; width:100%; height:32px; margin:0; accent-color:var(--gold); }
  .sw { display:flex; justify-content:space-between; align-items:center; min-height:40px; padding:0; background:none; border:0; text-align:left; } .sw i { width:40px; height:24px; border-radius:12px; background:rgba(255,255,255,.16); position:relative; transition:background .2s; } .sw i::after { content:""; position:absolute; left:3px; top:3px; width:18px; height:18px; border-radius:50%; background:#fff; transition:transform .2s; } .sw[aria-checked="true"] i { background:var(--gold); } .sw[aria-checked="true"] i::after { transform:translateX(16px); }
  .show #gfx, .walking #gfx, .flying #gfx { display:none; } @media (max-width:700px) { #gfx { right:8px; top:56px; } }
  @media (pointer:fine) { #grade::after { content:""; position:absolute; inset:0; opacity:.07; mix-blend-mode:overlay; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.4 -.2'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E"); } }
</style>`);
P("./lide.mjs?v=25", "./lide.mjs?v=26");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("lide.mjs", m); fs.writeFileSync("pohled.mjs", s); fs.writeFileSync("hra.html", h);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=26")));
console.log("REAL8 v26 OK");
