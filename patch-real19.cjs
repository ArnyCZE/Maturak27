// v36: hloubka ostrosti a objektiv (i na mobilu), živí hosté, reakce na hráče, prostorový zvuk počítaný v kódu
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), m = fs.readFileSync("lide.mjs", "utf8"), h = fs.readFileSync("hra.html", "utf8"), bad = 0;
if (s.includes("/* OBJEKTIV v36 */")) { console.log("real19: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL19 NENALEZENO/VICKRAT:", n, a.slice(0, 120)); return; } set(t.replace(a, () => b)); };
const P = mk(() => s, (v) => { s = v; }), L = mk(() => m, (v) => { m = v; }), H = mk(() => h, (v) => { h = v; });
const cut = (from, to, b) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) { bad++; console.log("REAL19 usek", from.slice(0, 70)); return; } s = s.slice(0, i) + b + s.slice(j); };

/* ================= 1. OBJEKTIV ================= */
P('import { Reflector } from "three/addons/objects/Reflector.js";', 'import { Reflector } from "three/addons/objects/Reflector.js";\nimport { FullScreenQuad } from "three/addons/postprocessing/Pass.js";');
P("/* ---------- vykreslování ---------- */", `/* OBJEKTIV v36 */
// scéna se vykreslí i s hloubkou, dálka se rozostří v malém rozlišení a složí zpátky; hráč a blízké stoly zůstanou ostré
const LENS = (() => {
  if (!SHOWY || (LOWQ && Q.get("cocka") !== "1") || !renderer.capabilities.isWebGL2) return null;
  const gl = renderer.getContext(); if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;
  const HF = THREE.HalfFloatType, rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: MOBILE ? 2 : 4 }), a = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), b = a.clone(); rt.depthTexture = new THREE.DepthTexture(4, 4);
  const U = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, tA: { value: a.texture }, tB: { value: b.texture }, uF: { value: 3 }, uK: { value: 0 }, uP: { value: new THREE.Vector2(1, 1) }, uR: { value: new THREE.Vector2(0, 0) }, uCA: { value: 0 }, uT: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector2(camera.near, camera.far) } };
  const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", COC = "uniform sampler2D tD; uniform vec2 uN; uniform float uF, uK; float coc(vec2 p){ float d = texture2D(tD, p).x, z = uN.x * uN.y / (uN.y - d * (uN.y - uN.x)); return smoothstep(uF + 3.0, uF + 21.0, z) * uK; }\\n";
  const M = (f) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: "varying vec2 v;\\n" + f, depthTest: false, depthWrite: false }));
  const qA = M(COC + "uniform sampler2D tC; uniform vec2 uP; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -0.5 : 0.5, i == 0 || i == 2 ? -0.5 : 0.5); c += min(texture2D(tC, v + o * uP).rgb, vec3(5.0)); } gl_FragColor = vec4(c * 0.25, coc(v)); }");
  const qB = M("#define N " + (MOBILE ? 12 : 20) + "\\nuniform sampler2D tA; uniform vec2 uR; void main(){ vec4 c = texture2D(tA, v); vec3 s = c.rgb; float w = 1.0; for (int i = 1; i <= N; i++) { float f = float(i), r = sqrt(f / float(N)), a = f * 2.39996; vec4 q = texture2D(tA, v + vec2(cos(a), sin(a)) * r * uR * c.a); float k = (q.a >= c.a * 0.7 ? 1.0 : q.a + 0.01) * (1.0 + 0.35 * dot(q.rgb, vec3(0.33))); s += q.rgb * k; w += k; } gl_FragColor = vec4(s / w, c.a); }");
  const qC = M(COC + "uniform sampler2D tC, tB; uniform float uCA; uniform vec3 uT; void main(){ vec2 d = v - 0.5, o; float e = dot(d, d) * 4.0, k = uK > 0.01 ? smoothstep(0.03, 0.4, coc(v)) : 0.0; o = d * e * uCA; vec3 c; c.g = mix(texture2D(tC, v).g, texture2D(tB, v).g, k); c.r = mix(texture2D(tC, v + o).r, texture2D(tB, v + o).r, k); c.b = mix(texture2D(tC, v - o).b, texture2D(tB, v - o).b, k); c = c * (1.0 + uT * e * 0.3) + uT * e * 0.006; gl_FragColor = vec4(c, 1.0);\\n#include <tonemapping_fragment>\\n#include <colorspace_fragment>\\n}");
  const fw = new THREE.Vector3(), g3 = new THREE.Vector3(), tint = new THREE.Vector3(); let next = 0, glowV = 0;
  return {
    off: false, U,
    size(w, hh) { const W2 = Math.max(4, Math.floor(w)), H2 = Math.max(4, Math.floor(hh)), q = MOBILE ? 3 : 2; rt.setSize(W2, H2); a.setSize(Math.ceil(W2 / q), Math.ceil(H2 / q)); b.setSize(Math.ceil(W2 / q), Math.ceil(H2 / q)); U.uP.value.set(q / 2 / W2, q / 2 / H2); U.uR.value.set(0.0062 * H2 / W2, 0.0062); },
    step(dt, now) {
      const on = GFX.dof && mode === "free", av = avatars[avaI].g, f = tpv || SHOW.on ? Math.max(1.5, camera.position.distanceTo(g3.set(av.position.x, av.position.y + 1.2, av.position.z))) : 3.2, e = still || dt <= 0 ? 1 : 1 - Math.exp(-dt * 3.5);
      U.uF.value += (f - U.uF.value) * e; U.uK.value += ((on ? 1 : 0) - U.uK.value) * e;
      // odezva na blízká světla: teplá, studená nebo růžová u okrajů obrazu
      if (now > next || still) {
        next = now + 160; tint.set(0, 0, 0); glowV = 0; if (GFX.dof && mode !== "over") {
          fw.set(0, 0, -1).applyQuaternion(camera.quaternion); const C = camera.position, one = (x, y, z, R1, r, g, b2) => { g3.set(x - C.x, y - C.y, z - C.z); const d = g3.length(); if (d > R1) return; const k = Math.pow(1 - d / R1, 1.5) * (0.35 + 0.65 * Math.max(0, g3.dot(fw) / (d || 1))); glowV += k; tint.x += r * k; tint.y += g * k; tint.z += b2 * k; };
          lamps.forEach((l) => one(l.x, l.y, l.z, 4.5, 1, 0.6, 0.25)); one(X(762), 1.6, Z(339), 8, 1.2, 0.6, 0.2); one(X(764), 1.1, Z(364), 4, 0.3, 0.6, 1.1);
          const cx = Math.max(RAIL_W, Math.min(RAIL_E, C.x / S + 631)), cy = Math.max(327, Math.min(RAIL_S, C.z / S + 422)); one(X(cx), 3.3, Z(RAIL_S), 5, 0.25, 0.55, 1.2); one(X(RAIL_W), 3.3, Z(cy), 5, 0.25, 0.55, 1.2); one(X(RAIL_E), 3.3, Z(cy), 5, 0.25, 0.55, 1.2);
          if (C.y < 0) [606, 656].forEach((x) => [625, 665, 705, 745].forEach((y) => one(X(x), GL + 3.5, Z(y), 6, 1.1, 0.45, 0.8)));
          const q = Math.max(1, Math.max(tint.x, tint.y, tint.z)); tint.divideScalar(q); glowV = Math.min(1, glowV);
        }
      }
      U.uT.value.lerp(tint, e * 0.6); U.uCA.value += ((GFX.dof && mode !== "over" ? 0.0012 + 0.002 * glowV : 0) - U.uCA.value) * e * 0.6;
    },
    draw(to) {
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      if (U.uK.value > 0.01) { renderer.setRenderTarget(a); qA.render(renderer); renderer.setRenderTarget(b); qB.render(renderer); }
      renderer.setRenderTarget(to || null); qC.render(renderer);
    }
  };
})();

/* ---------- vykreslování ---------- */`);
P("{ type: THREE.HalfFloatType, samples: 4 }));\n  composer.addPass(new RenderPass(scene, camera));", "{ type: THREE.HalfFloatType, samples: LENS ? 0 : 4 }));\n  composer.addPass(LENS ? { enabled: true, needsSwap: false, clear: false, renderToScreen: false, setSize() {}, dispose() {}, render(r, wb, rb) { LENS.draw(rb); } } : new RenderPass(scene, camera));");
P("composer.setSize(w, h); } camera.aspect", "composer.setSize(w, h); } if (LENS) LENS.size(w * ratio, h * ratio); camera.aspect");
P("  if (composer) composer.render(); else renderer.render(scene, camera);", "  if (LENS) LENS.step(still ? 0 : Math.min(0.1, (now - (LENS.t || now)) / 1000), now), LENS.t = now;\n  if (composer) composer.render(); else if (LENS && !LENS.off) LENS.draw(null); else renderer.render(scene, camera);");
P("if (!still && GFX.ao && GFX.ao.enabled && fps < 42)", "if (!still && LENS && GFX.dof && fps < (GFX.dofU ? 24 : 42)) { GFX.dof = false; LENS.off = !composer; if (window.__dof) window.__dof(); } else if (!still && GFX.ao && GFX.ao.enabled && fps < 42)");
P("haze: 0.5,", "haze: 0.5, dof: !!LENS0, dofU: false,");
P("const GFX = {", 'const LENS0 = SHOWY && (!LOWQ || Q.get("cocka") === "1");\nconst GFX = {');
P("p(); dirty = 4; }); p(); };", "p(); dirty = 4; }); p(); return p; };");
P("  window.__eve(); window.__fps();\n}", `  window.__dof = sw("gDof", () => !!LENS && GFX.dof, (v) => { GFX.dof = v && !!LENS; GFX.dofU = v; if (LENS && v) LENS.off = false; });
  window.__eve(); window.__fps();
}`);

/* ================= 2. ŽIVÍ HOSTÉ ================= */
/* --- lide.mjs: kroky, telefon, sklenička, zavrtění hlavou --- */
L("const st = lim(pa.sub(pb).dot(AZ) / 0.55, 1) * s.walk;", `const raw = pa.sub(pb).dot(AZ), st = lim(raw / 0.55, 1) * s.walk, dr = raw - (s.rw || 0); s.rw = raw;
    if (f.onstep && s.walk > 0.2 && dr * (s.rd || 0) < 0 && raw * s.rd > 0 && Math.abs(raw) > 0.09 && s.t - (s.tc || 0) > 0.2) { s.tc = s.t; f.onstep(f); } if (Math.abs(dr) > 0.0015) s.rd = dr;     // noha právě došlápla`);
L("turn(hd, YY, s.look - tw * 0.8 + lagH);", "turn(hd, YY, s.look - tw * 0.8 + lagH + (w.shake ? Math.sin(s.t * 12.5) * 0.17 * w.shake : 0)); s.dn = (s.dn || 0) + ((w.down || 0) - (s.dn || 0)) * k(4); turn(hd, AX, s.dn * 0.42); prop(f, dt, w);");
L("  const shove = (f, x, z, v) =>", `  // sklenička nebo telefon v pravé ruce
  let PG = null; const pq = new THREE.Quaternion(), pm = new THREE.Matrix4(), pc = new V3();
  function prop(f, dt, w) {
    const kind = w.idle ? (f.cur === "drink" ? 1 : f.cur === "telefon" ? 2 : 0) : 0; f.pt = kind && kind === f.pk ? (f.pt || 0) + dt : 0; f.pk = kind; if (!f.pr && !kind) return; f.pr = f.pr || {};
    if (kind && f.pt > 0.4 && !f.pr[kind]) {
      if (!PG) PG = { g: [null, new THREE.LatheGeometry([[0.001, 0], [0.026, 0.002], [0.005, 0.01], [0.004, 0.075], [0.024, 0.1], [0.03, 0.135], [0.026, 0.17]].map((q) => new THREE.Vector2(q[0], q[1])), 12).translate(0, -0.06, 0), new THREE.BoxGeometry(0.072, 0.148, 0.008)], m: [null, new THREE.MeshStandardMaterial({ color: 0xe9c98a, transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0, side: THREE.DoubleSide, depthWrite: false }), [0, 1, 2, 3, 4, 5].map((i) => i === 4 ? new THREE.MeshBasicMaterial({ color: 0x8fb4e8 }) : new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.4 }))] };
      const hnd = f.root.getObjectByName("Bip01_R_Hand"), fin = f.root.getObjectByName("Bip01_R_Finger2") || hnd; if (!hnd) { f.pr[kind] = new THREE.Group(); return; } const p = f.pr[kind] = new THREE.Mesh(PG.g[kind], PG.m[kind]);
      hnd.updateWorldMatrix(true, true); hnd.getWorldPosition(pa); fin.getWorldPosition(pb); pc.copy(pa).lerp(pb, 1.05); hnd.getWorldQuaternion(pq).invert();
      if (kind === 2) { f.head = f.head || f.root.getObjectByName("Bip01_Head"); f.head.getWorldPosition(pa); pm.lookAt(pa, pc, YY); p.quaternion.setFromRotationMatrix(pm); pc.y += 0.04; } else p.quaternion.identity(); p.quaternion.premultiply(pq); p.position.copy(hnd.worldToLocal(pc)); p.scale.setScalar(1 / hnd.matrixWorld.getMaxScaleOnAxis()); hnd.add(p);
    }
    for (const n in f.pr) f.pr[n].visible = +n === kind && f.pt > 0.4;
  }
  const shove = (f, x, z, v) =>`);
L("    podava: [\"idle\",", "    telefon: [\"idle\", [[0, [-0.2, -0.92, 0.32], [0.3, 0.42, 0.85], [0.28, -0.94, 0.12], [-0.25, 0.05, 0.95]]]],\n    podava: [\"idle\",");
L("if (f.cur === c) return; const p = f.cur && ac[f.cur];", "if (f.cur === c) return; if (c === \"drink\") ac[c].time = 0; const p = f.cur && ac[f.cur];");

/* --- sedící hosté zblízka: dech, přesedání, otáčení hlavy, gesta rukou --- */
L("parts.push([g, m.material]); });\n", `parts.push([g, m.material, m]); });
    // druhá póza s rukou ve vzduchu, mezi kterou a klidem se plynule přechází
    const nk = new V3(); B.Bip01_Neck.getWorldPosition(nk); if (full) {
      point(root, B.Bip01_R_UpperArm, B.Bip01_R_Forearm, d3(-0.42, -0.62, 0.66)); point(root, B.Bip01_R_Forearm, B.Bip01_R_Hand, d3(0.12, 0.72, 0.68)); root.updateMatrixWorld(true);
      parts.forEach(([g, , m]) => { const s = m.geometry.attributes.position, p = new Float32Array(s.count * 3), v = new V3(); for (let i = 0; i < s.count; i++) { v.fromBufferAttribute(s, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); v.z -= 0.05; v.toArray(p, i * 3); } g.setAttribute("position2", new THREE.BufferAttribute(p, 3)); });
    }
`);
L("    return { lady, parts };\n", "    return { lady, parts, nk: [nk.y, nk.z - 0.05] };\n");
L("  /* BLÍZCÍ */", `  const sitT = { value: 0 }, ziv = new Map();
  function zive(m0, s) {
    const key = m0.uuid + s.nk[0].toFixed(3); if (ziv.has(key)) return ziv.get(key); const old = m0.onBeforeCompile, mt = m0.clone(), nk = { value: new THREE.Vector2(...s.nk) }, ck = m0.customProgramCacheKey();
    mt.onBeforeCompile = (q, r) => { old.call(m0, q, r); q.uniforms.uSt = sitT; q.uniforms.uNk = nk;
      q.vertexShader = "attribute vec3 position2; attribute vec4 aL; uniform float uSt; uniform vec2 uNk; float gA; vec3 rY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }\\n" + q.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\\n gA = aL.x * (0.8 * smoothstep(uNk.x - 0.04, uNk.x + 0.05, position.y) + 0.2 * smoothstep(0.62, uNk.x, position.y)); objectNormal = rY(objectNormal, gA);").replace("#include <begin_vertex>", "#include <begin_vertex>\\n transformed = mix(position, position2, aL.y); { vec3 gP = vec3(0.0, 0.0, uNk.y); transformed = rY(transformed - gP, gA) + gP; float gW = smoothstep(0.55, uNk.x + 0.1, position.y) * aL.w; transformed.x += gW * 0.016 * sin(uSt * 0.43 + aL.z); transformed.z += gW * (0.018 * sin(uSt * 0.31 + aL.z * 2.0) + 0.0035 * sin(uSt * 1.6 + aL.z)); }"); };
    mt.customProgramCacheKey = () => "ziv" + ck; ziv.set(key, mt); return mt;
  }
  /* BLÍZCÍ */`);
L("const im = new THREE.InstancedMesh(g, m, NMAX);", "g.setAttribute(\"aL\", new THREE.InstancedBufferAttribute(new Float32Array(NMAX * 4), 4)); const im = new THREE.InstancedMesh(g, zive(m, s), NMAX);");
L("c[q.li]++;", "q.sl = c[q.li]++;");
L("  return {\n    far,", `  const rnd = Math.random;
  // kdo zrovna mluví, kam se kdo dívá a jestli si všiml hráče
  function live(dt, cam, me) {
    if (!big || !close.length) return; sitT.value += dt; const q2 = (v) => 1 - Math.exp(-dt * v);
    for (const q of close) {
      const a = q.A || (q.A = { look: 0, tl: 0, mix: 0, n: rnd() * 2, talk: 0, att: 0, cd: 0, ph: rnd() * 6.3, t: rnd() * 9 }); a.t += dt; a.n -= dt; a.att -= dt; a.cd -= dt;
      if (a.n < 0) { a.n = 1.8 + rnd() * 4.2; a.talk = 0; let b = null, bd = 2.3; for (const p of close) if (p !== q && p.A && p.A.talk && Math.abs(p.y - q.y) < 0.5) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; b = p; } }
        if (b && rnd() < 0.75) a.tl = lim(angle(Math.atan2(b.x - q.x, b.z - q.z) - q.ry), 0.85); else { a.tl = (rnd() - 0.5) * 1.3; if (!b && rnd() < 0.5) { a.talk = 1; a.n += 1.5; } } a.up = !a.talk && rnd() < 0.12 ? 0.9 : 0; }
      let to = a.tl; if (me) { const dx = me.x - q.x, dz = me.z - q.z, d = Math.hypot(dx, dz); if (Math.abs(me.y - q.y) < 1 && a.cd < 0 && (d < 1.9 || (me.v > 2.6 && d < 3.2))) { a.att = 1.5 + rnd() * 1.8; a.cd = a.att + 5 + rnd() * 7; } if (a.att > 0) { const w = angle(Math.atan2(dx, dz) - q.ry); if (Math.abs(w) < 2.2) to = lim(w, 0.95); } }
      a.look += (to - a.look) * q2(a.att > 0 ? 4.2 : 2.6); const gm = a.talk ? 0.34 + 0.24 * Math.sin(a.t * 2.3) + 0.14 * Math.sin(a.t * 5.1) : a.up; a.mix += (gm - a.mix) * q2(3);
      const dc = Math.hypot(q.x - cam.x, q.y + 1 - cam.y, q.z - cam.z), fd = Math.max(0, Math.min(1, (5.4 - dc) / 1.1)); big[q.li].forEach((m) => m.geometry.attributes.aL.setXYZW(q.sl, a.look * fd, Math.max(0, a.mix) * fd, a.ph, fd));
    }
    big.forEach((l) => l.forEach((m) => { if (m.count) m.geometry.attributes.aL.needsUpdate = true; }));
  }
  return {
    live, far,`);
P("./lide.mjs?v=35", "./lide.mjs?v=36");

/* --- pohled.mjs: kdo co dělá --- */
P("  const calm = [\"talk\", \"listen\", \"idle\", \"idle_breathe\"], loopOf", `  const hash = (a) => { const v = Math.sin(a * 78.233 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const GR = []; CHATS.forEach((c, id) => { const b = GR.length; for (let i = 0; i < c[2]; i++) GR.push({ id, b, n: c[2] }); });
  const calm = ["talk", "listen", "idle", "idle_breathe"], loopOf`);
P("(f) => { f.loco(calm[i % 4], w.v); }", "(f) => { const r = w.wait > 0 && w.v < 0.1 ? hash(i * 3.1 + (w.got || 0) * 7.7) : 1; f.loco(r < 0.2 ? \"drink\" : r < 0.36 ? \"telefon\" : calm[i % 4], w.v); }");
P("(f, t) => { const k = (Math.floor(((t || 0) + i * 3.7) / 9) + i) % 3; f.play(k === 0 ? \"talk\" : k === 1 ? \"listen\" : \"idle\"); }", `(f, t = 0) => {
    const q = GR[i], r = hash(Math.floor((t + i * 5.3) / 11) * 1.7 + i * 9.1); if (!q) return f.play(r < 0.3 ? "talk" : r < 0.6 ? "listen" : "idle");
    const sp = q.b + Math.floor(hash(Math.floor((t + q.id * 2.3) / 6.5) + q.id * 31) * q.n), o = q.b + Math.floor(hash(Math.floor(t / 2.4) + i) * q.n); f.spk = i === sp ? (o === i ? null : talkers[o]) : talkers[sp];
    f.play(i === sp ? "talk" : r < 0.17 ? "drink" : r < 0.3 ? "telefon" : r < 0.65 ? "listen" : "idle");
  }`);
P("loopOf(g.children[1].geometry === armUp ? \"fotak\" : calm[i % 3])));", "g.children[1].geometry === armUp ? loopOf(\"fotak\") : (f, t = 0) => { const r = hash(Math.floor((t + i * 4.1) / 12) * 2.3 + i * 5.7); f.play(r < 0.34 ? \"drink\" : r < 0.5 ? \"telefon\" : calm[i % 3]); }));");
P("  figs.forEach((f) => { f.hned = still; });", "  figs.forEach((f) => { f.hned = still; if (f.kind === \"me\" || f.kind === \"walk\") f.onstep = stepSound; });");
P("WW.l = WW.r = 0; WW.look = null;", "WW.l = WW.r = 0; WW.look = null; WW.down = WW.shake = 0;");
P("WW.idle = /talk|listen|idle/.test(f.cur)", "WW.idle = /talk|listen|idle|drink|telefon/.test(f.cur)");
P("{ const l = Math.hypot(X(FR.x) - seenF.x, Z(FR.y) - seenF.z); if (l < (f.kind === \"walk\" ? 2.4 : 3.4) && (WW.idle || WW.walk)) WW.look = lookP.set(X(FR.x), 0, Z(FR.y)); }", `{
    // všimne si hráče, chvíli ho sleduje a zase se vrátí ke svému; po strčení se ohlédne a zavrtí hlavou
    const T0 = performance.now() / 1000, l = Math.hypot(X(FR.x) - seenF.x, Z(FR.y) - seenF.z), same = Math.abs(FR.h - seenF.y) < 1.2; if (same && l < (FR.v > 2.6 ? 3.8 : 2.3) && T0 > (f.cd || 0)) { f.att = T0 + 1.7 + Math.random() * 2; f.cd = f.att + 4 + Math.random() * 6; }
    const mad = (f.mad || 0) - T0; if (same && (WW.idle || WW.walk) && (T0 < (f.att || 0) || mad > 0 || (f.hold && f.hold()))) WW.look = lookP.set(X(FR.x), 0, Z(FR.y)); if (mad > 0.5 && mad < 1.9) WW.shake = Math.sin((mad - 0.5) / 1.4 * Math.PI) * (f.madk || 1);
  }`);
P("  return WW;\n}", "  if (!me && !WW.look && f.spk && WW.idle && f.cur !== \"telefon\") WW.look = lookP.copy(f.spk.position); if (f.cur === \"telefon\" && !WW.look) WW.down = 1;\n  return WW;\n}");
P("figs.slice(-walkers.length).forEach((f) => { f.lean = true; f.kind = \"walk\"; });", "figs.slice(-walkers.length).forEach((f, i) => { f.lean = true; f.kind = \"walk\"; f.hold = () => walkers[i].bs === 1; });");
P("  for (const f of figs) {\n    let p = f.g, vis = true;", "  if (!still) LIDE.live(dt, camera.position, mode === \"free\" && !SHOW.on ? { x: X(FR.x), y: FR.h, z: Z(FR.y), v: FR.v || 0 } : null);\n  for (const f of figs) {\n    let p = f.g, vis = true;");
P("    if (f.par === undefined) {", `    // proběhnutí těsně kolem: uhne ramenem a ohlédne se
    if (!still && mode === "free" && !SHOW.on && FR.v > 2.4 && /walk|talk|stoji/.test(f.kind) && Math.abs(seenF.y - FR.h) < 1) { const a = seenF.x - X(FR.x), b = seenF.z - Z(FR.y), l = Math.hypot(a, b) || 1, n = performance.now(); if (l < 0.95 && n > (f.bc || 0)) { f.bc = n + 1600; f.push(a / l, b / l, 1.1); f.mad = Math.max(f.mad || 0, n / 1000 + 1.9); f.madk = 0.55; sfx("latka", 0.7, seenF); } }
    if (f.par === undefined) {`);

/* --- strčení, zvuk nárazu --- */
P("f === p.f) f.push(nx, ny, run ? 3.6 + Math.random() * 1.2 : 0.7); else", "f === p.f) { f.push(nx, ny, run ? 3.6 + Math.random() * 1.2 : 0.7); const q = n / 1000; if (run) { f.mad = q + 2.7; f.madk = 1; } else f.att = Math.max(f.att || 0, q + 1.4); } else");
P("  if (!run) return; if (p.w) { p.w.kx = nx * 2.1;", "  sfx(run ? \"telo\" : \"latka\", run ? 1 : 0.6); if (!run) return; if (p.w) { p.w.kx = nx * 2.1;");
P("  pushOut(x, y, FR.h, PR, true); const f = canStand(OUT[0], OUT[1], FR.h, PR * 0.94, true); if (f === null) return false;", "  pushOut(x, y, FR.h, PR, true); if (Math.hypot(OUT[0] - x, OUT[1] - y) * S > 0.003) { const n = performance.now(); if (n - (FR.tc || 0) > 500 && FR.v > 0.7) sfx(\"thud\", Math.min(1, FR.v / 3)); FR.tc = n; }\n  const f = canStand(OUT[0], OUT[1], FR.h, PR * 0.94, true); if (f === null) return false;");

/* --- když hráč stojí v cestě: zpomalí, počká, obejde --- */
P("  // síly: odstup od lidí, vyhnutí doprava nebo doleva, odstup od stolů a zdí\n  let sx = 0, sy = 0, slow = 1;", `  // síly: odstup od lidí, vyhnutí doprava nebo doleva, odstup od stolů a zdí
  let sx = 0, sy = 0, slow = 1;
  if (me && !idle && Math.abs(me[2] - w.h) < 1) {
    const a = me[0] - w.x, b = me[1] - w.y, l = Math.hypot(a, b) || 1e-4, d = l * S, ahead = (a * gx + b * gy) / l;
    if (!w.bs && d < 1.35 && ahead > 0.75 && !(me[3] > 0.5)) { w.bs = 1; w.bt = rnd(0.6, 1.2); const c = gy * a - gx * b; w.sd = Math.abs(c) / l < 0.08 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(c); const ok = (q) => canStand(w.x - gy * q * 0.7 / S, w.y + gx * q * 0.7 / S, w.h) !== null; if (!ok(w.sd) && ok(-w.sd)) w.sd = -w.sd; }
    if (w.bs) { w.bt -= dt; if (d > 1.9 || ahead < -0.1) w.bs = 0; else if (w.bs === 1) { slow = d < 0.9 ? 0.02 : 0.2; w.st = 0; if (w.bt < 0) { w.bs = 2; w.bt = 3; } } else { const k = clamp1(1.9 - d); sx += -gy * w.sd * 1.25 * k; sy += gx * w.sd * 1.25 * k; if (w.bt < 0) w.bs = 0; } }
  } else w.bs = 0;`);
P("const me = mode === \"free\" && !SHOW.on ? [FR.x, FR.y, FR.h] : null; fillPeople();", "const me = mode === \"free\" && !SHOW.on ? [FR.x, FR.y, FR.h, FR.v || 0] : null; fillPeople();");

/* ================= 3. ZVUK ================= */
P("function sfx(n) {\n  const c = AU.ctx; if (!c || c.state !== \"running\" || AU.song === 2) return; const t = c.currentTime + 0.01, F = AU.fx;", `// zvuk v prostoru: zní z místa, kde se stal
function at3(x, y, z, gain) { const c = AU.ctx, p = c.createPanner(), g = c.createGain(); p.panningModel = "equalpower"; p.distanceModel = "inverse"; p.refDistance = 1.4; p.rolloffFactor = 1.3; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); g.gain.value = gain; g.connect(p); p.connect(AU.fx); setTimeout(() => { g.disconnect(); p.disconnect(); }, 1500); return g; }
// krok přesně při došlapu; vlastní podle rychlosti, cizí jen zblízka a potichu
function stepSound(f) {
  if (f.kind === "me") { if (mode !== "free" || SHOW.on) return; FR.ct = performance.now(); return sfx("step", f.sp / 1.75); }
  const c = AU.ctx; if (!c || c.state !== "running" || AU.mute || mode === "over" || !f.px || performance.now() < (AU.ns || 0)) return; const d = f.px.distanceTo(camera.position); if (d > 5.5) return; AU.ns = performance.now() + 90;
  const g = at3(f.px.x, f.px.y, f.px.z, 0.5), t = c.currentTime + 0.01, q = 0.85 + Math.random() * 0.3; hiss(t, 0.05, 0.05, "lowpass", 420 * q, g); if (f.lady) tone(1250 * q, t, 0.016, "triangle", 0.012, g, 800);
}
function sfx(n, k = 1, pos) {
  const c = AU.ctx; if (!c || c.state !== "running" || AU.mute) return; const t = c.currentTime + 0.01, F = pos ? at3(pos.x, pos.y + 1, pos.z, 1) : AU.fx;`);
cut("  if (n === \"step\") {", "  if (n === \"door\")", `  if (n === "step") {                      // jinak zní parket, koberec, schody a chodník
    const wood = FR.h < 0.3 && FR.h > -0.1 && FR.x > 556 && FR.x < 624 && FR.y > 351 && FR.y < 421, out = FR.y > 600, hard = FR.h < -0.1 || (FR.h > 0.3 && FR.h < 3.3), heel = avatars[avaI].lady, v = (0.18 + 0.85 * Math.pow(Math.min(1.7, k), 1.25)) * (0.85 + Math.random() * 0.3), q = 0.87 + Math.random() * 0.26;
    if (out) { tone(78 * q, t, 0.05, "sine", 0.09 * v, F, 52); hiss(t, 0.05, 0.045 * v, "bandpass", 1900 * q, F); hiss(t + 0.03, 0.07, 0.02 * v, "highpass", 3600 * q, F); if (heel) tone(1700 * q, t, 0.016, "triangle", 0.03 * v, F, 1000); }
    else if (wood || hard) { tone((wood ? 118 : 86) * q, t, 0.07, "sine", 0.12 * v, F, 60 * q); hiss(t, 0.028, 0.07 * v, "bandpass", (heel ? 2900 : 1500) * q, F); if (heel) tone(1500 * q, t, 0.02, "triangle", 0.03 * v, F, 900); }
    else { hiss(t, 0.07, 0.055 * v, "lowpass", 380 * q, F); hiss(t + 0.02, 0.06, 0.008 * v, "bandpass", 2400 * q, F); }
  }
  if (n === "thud") { const q = 0.9 + Math.random() * 0.2; tone(92 * q, t, 0.13, "sine", 0.17 * k, F, 48); hiss(t, 0.07, 0.07 * k, "lowpass", 340 * q, F); if (k > 0.6) hiss(t + 0.03, 0.09, 0.012 * k, "bandpass", 2600, F); }
  if (n === "telo") { tone(74, t, 0.15, "sine", 0.2 * k, F, 44); hiss(t, 0.1, 0.1 * k, "lowpass", 420, F); hiss(t + 0.03, 0.2, 0.03 * k, "bandpass", 1500, F); }
  if (n === "latka") { const q = 0.85 + Math.random() * 0.3; hiss(t, 0.13, 0.03 * k, "bandpass", 1250 * q, F); hiss(t + 0.05, 0.15, 0.018 * k, "bandpass", 2300 * q, F); }
`);
P("if (FR.v > 0.4) sfx(\"step\"); }", "if (FR.v > 0.3 && performance.now() - (FR.ct || 0) > 700) sfx(\"step\", FR.v / 1.75); }");
P("function auStart() {\n  if (AU.song === 2) return;", "function auStart() {\n  if (AU.mute) return;");
cut("    // SKUTEČNÝ RUCH v14", "    AU.next = c.currentTime + 0.1;", `    // ŠUM SÁLU v36: žádné nahrávky. Růžový šum jako teplý podklad a šest hloučků, které "mluví" od skutečných stolů kolem hráče
    AU.can = c.createAnalyser(); AU.can.fftSize = 2048; AU.clp.connect(AU.can);
    const pb = c.createBuffer(1, c.sampleRate * 5, c.sampleRate), pd = pb.getChannelData(0); { let b0 = 0, b1 = 0, b2 = 0, br = 0; for (let i = 0; i < pd.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; br = (br + 0.02 * w) / 1.02; pd[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11 + br * 1.4; } const n = 2000; for (let i = 0; i < n; i++) { const k = i / n; pd[i] = pd[i] * k + pd[pd.length - n + i] * (1 - k); } }
    const loopN = (rate) => { const q = c.createBufferSource(); q.buffer = pb; q.loop = true; q.loopEnd = 5 - 2000 / c.sampleRate; q.playbackRate.value = rate; q.start(0, Math.random() * 4); return q; }, bpf = (f, q) => { const b2 = c.createBiquadFilter(); b2.type = "bandpass"; b2.frequency.value = f; b2.Q.value = q; return b2; };
    AU.warmF = bpf(360, 0.5); AU.warm = G(0.5, AU.crowd); loopN(0.9).connect(AU.warmF).connect(AU.warm);
    AU.mur = Array.from({ length: MOBILE ? 4 : 6 }, () => { const p = c.createPanner(); p.panningModel = "equalpower"; p.distanceModel = "inverse"; p.refDistance = 2; p.rolloffFactor = 1; p.connect(AU.crowd); const g = G(0, p), f1 = bpf(450, 1.6), f2 = bpf(1150, 3), g2 = G(0.3, g); f1.connect(g); f2.connect(g2); const n = loopN(0.8 + Math.random() * 0.4); n.connect(f1); n.connect(f2); const o = c.createOscillator(), og = G(0.16, f1); o.type = "sawtooth"; o.frequency.value = 130; o.connect(og); og.connect(f2); o.start(); return { p, g, f1, f2, o, id: null, till: 0, ph: 0, on: false, f0: 130 }; });
`);
P("const rgt = new THREE.Vector3();\nfunction auTick() {", `const rgt = new THREE.Vector3(), upL = new THREE.Vector3();
function murmur() {
  const c = AU.ctx, t = c.currentTime, L = camera.position, l = c.listener, now = performance.now(); rgt.set(0, 0, -1).applyQuaternion(camera.quaternion); upL.set(0, 1, 0).applyQuaternion(camera.quaternion);
  if (l.positionX) { const q = (p, v) => p.setTargetAtTime(v, t, 0.05); q(l.positionX, L.x); q(l.positionY, L.y); q(l.positionZ, L.z); q(l.forwardX, rgt.x); q(l.forwardY, rgt.y); q(l.forwardZ, rgt.z); q(l.upX, upL.x); q(l.upY, upL.y); q(l.upZ, upL.z); } else { l.setPosition(L.x, L.y, L.z); l.setOrientation(rgt.x, rgt.y, rgt.z, upL.x, upL.y, upL.z); }
  AU.warmF.frequency.setTargetAtTime(350 + 70 * Math.sin(now / 3900) + 40 * Math.sin(now / 1700), t, 0.5); AU.warm.gain.setTargetAtTime(0.5 + 0.13 * Math.sin(now / 5300) + 0.08 * Math.sin(now / 2100), t, 0.5);
  AU.mur.forEach((m) => {
    const q = m.id && tables[m.id], far = q && Math.hypot(q.x - L.x, q.z - L.z) > 10; if (!q || far || now > m.till) {
      const cand = ids.filter((id) => { const a = tables[id]; return id !== SOUND && Math.abs(a.base + 1.5 - L.y) < 2 && Math.hypot(a.x - L.x, a.z - L.z) < 8.5 && !AU.mur.some((o) => o.id === id); }); m.id = cand.length ? cand[Math.floor(Math.random() * cand.length)] : null; m.till = now + 8000 + Math.random() * 12000; m.f0 = Math.random() < 0.5 ? 95 + Math.random() * 35 : 165 + Math.random() * 50; m.on = false; m.ph = now + 400;
      if (m.id) { const a = tables[m.id]; if (m.p.positionX) { m.p.positionX.setTargetAtTime(a.x, t + 0.15, 0.03); m.p.positionY.setTargetAtTime(a.base + 1.1, t + 0.15, 0.03); m.p.positionZ.setTargetAtTime(a.z, t + 0.15, 0.03); } else m.p.setPosition(a.x, a.base + 1.1, a.z); }
    }
    if (now > m.ph) { m.on = Math.random() < 0.72; m.ph = now + (m.on ? 900 + Math.random() * 2600 : 300 + Math.random() * 1000); }
    m.g.gain.setTargetAtTime(m.id ? (m.on ? 0.3 + Math.random() * 0.7 : 0.05) : 0, t, 0.055); m.f1.frequency.setTargetAtTime(330 + Math.random() * 400, t, 0.07); m.f2.frequency.setTargetAtTime(900 + Math.random() * 900, t, 0.07); m.o.frequency.setTargetAtTime(m.f0 * (0.9 + Math.random() * 0.24), t, 0.12);
  });
}
function auTick() {`);
P("c.state !== \"running\" || AU.song === 2) return;\n  if (AU.next < c.currentTime) AU.next = c.currentTime + 0.05; while (AU.next", "c.state !== \"running\" || AU.mute) return;\n  if (AU.next < c.currentTime) AU.next = c.currentTime + 0.05; while (AU.song !== 2 && AU.next");
cut("  const big = mode === \"over\" || hall ? 1 : 0; AU.amb[0]", "  AU.clp.frequency", "  murmur();\n");
P("AU.amb.map((a) => a.el.readyState + \":\" + a.el.currentTime.toFixed(1) + (a.el.error ? \"ERR\" : \"\")).join(\" \")", "AU.mur.map((a) => a.id || \"-\").join(\",\")");
P('["Valčík", "Disco", "Vypnuto"]', '["Valčík", "Disco", "Bez hudby"]');
P("$(\"bSound\").innerHTML = (AU.song === 2 ? IC.mute : IC.note) +", "$(\"bSound\").innerHTML = IC.note +");
P("if (AU.song === 2) { ambPlay(false); if (AU.ctx) AU.ctx.suspend(); } else { auStart(); if (AU.ctx) AU.next = AU.ctx.currentTime + 0.12; } songLabel(); }", `auStart(); if (AU.ctx) AU.next = AU.ctx.currentTime + 0.12; songLabel(); }
const SPK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4Z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg>';
function muteLabel() { const b = $("bMute"); if (!b) return; b.innerHTML = (AU.mute ? IC.mute : SPK) + "<span>Zvuk</span>"; b.classList.toggle("on", !AU.mute); b.setAttribute("aria-pressed", AU.mute ? "false" : "true"); }
if ($("bMute")) { muteLabel(); $("bMute").addEventListener("click", () => { AU.mute = !AU.mute; if (AU.mute) { if (AU.ctx) AU.ctx.suspend(); } else auStart(); muteLabel(); }); }`);
P('e.target.closest("#bSound")', 'e.target.closest("#bMute")');

/* ================= ovládání ================= */
H('  <button class="btn on" id="bSound"', '  <button class="btn on" id="bMute" aria-pressed="true" aria-label="Zapnout nebo vypnout všechen zvuk">Zvuk</button>\n  <button class="btn on" id="bSound"');
H('title="Přepnout hudbu nebo vypnout zvuk"', 'title="Přepnout hudbu" aria-label="Přepnout hudbu"');
H('  <button class="sw" id="gBlo"', '  <button class="sw" id="gDof" role="switch"><span>Rozostření dálky</span><i></i></button>\n  <button class="sw" id="gBlo"');
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s); fs.writeFileSync("lide.mjs", m); fs.writeFileSync("hra.html", h);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=36")));
console.log("REAL19 v36 OK");
