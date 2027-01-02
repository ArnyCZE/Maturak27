// v19: realistické povrchy (Poly Haven, CC0), odrazy, živé stíny, světla a prostorový zvuk pro hra.html / vyber.html
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("REÁLNÝ VZHLED v19")) { console.log("real: uz hotovo"); return; }
function rep(a, b) { const n = s.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } s = s.replace(a, () => b); }

rep('import { OutputPass } from "three/addons/postprocessing/OutputPass.js";', `import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { Reflector } from "three/addons/objects/Reflector.js";`);

/* --- textury --- */
rep("/* ---------- povrchy ---------- */", String.raw`/* ---------- REÁLNÝ VZHLED v19: fotografické povrchy z polyhaven.com, licence CC0 ----------
   herringbone_parquet, dirty_carpet (barva upravená), oak_veneer_01, beige_wall_001, book_pattern.
   Když se nenačtou, zůstanou původní kreslené povrchy. */
const T = await (async () => {
  const L = new THREE.TextureLoader(), out = {}, url = (n, k) => "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/" + n + "/" + n + "_" + k + "_1k.jpg";
  const one = (key, n, k, color) => new Promise((ok) => {
    const to = setTimeout(ok, 9000);
    L.load(url(n, k), (t) => { clearTimeout(to); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MOBILE ? 4 : 8; if (color) t.colorSpace = THREE.SRGBColorSpace; out[key] = t; ok(); }, undefined, () => { clearTimeout(to); ok(); });
  });
  const l = [["parquet", "herringbone_parquet", "diff", 1], ["carpet", "dirty_carpet", "diff", 1], ["oak", "oak_veneer_01", "diff", 1]];
  if (!LO) l.push(["parquetN", "herringbone_parquet", "nor_gl"], ["parquetR", "herringbone_parquet", "rough"], ["carpetN", "dirty_carpet", "nor_gl"], ["wallN", "beige_wall_001", "nor_gl"], ["fabricN", "book_pattern", "nor_gl"]);
  await Promise.all(l.map((q) => one(...q)));
  const ready = Object.assign({}, out);
  if (ready.carpet) try {                 // koberec: méně žluté, světlejší, ať sedí k Ideonu
    const im = ready.carpet.image, c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d"); g.drawImage(im, 0, 0, 1024, 1024);
    const d = g.getImageData(0, 0, 1024, 1024), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const v = p[i] * 0.3 + p[i + 1] * 0.5 + p[i + 2] * 0.2; p[i] = (v * 1.06 * 0.8 + p[i] * 0.2) * 1.75; p[i + 1] = (v * 0.8 + p[i + 1] * 0.2) * 1.68; p[i + 2] = (v * 0.95 * 0.8 + p[i + 2] * 0.2) * 1.68; }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; ready.carpet = t;
  } catch (e) { delete ready.carpet; }
  return ready;
})();
const txr = (t, x, y) => { if (!t) return null; const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
/* ---------- povrchy ---------- */`);

rep("function add(mesh, o = {}) {", String.raw`// souřadnice textury v metrech, aby měly všechny stěny a podlahy stejně velký vzor
function met(mesh) {
  const k = mesh.material.userData && mesh.material.userData.met, g = mesh.geometry; if (!k || mesh.isInstancedMesh || !/^(Box|Plane)Geometry$/.test(g.type)) return;
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, b = g.type === "BoxGeometry", ox = b ? mesh.position.x : 0, oy = b ? mesh.position.y : 0, oz = b ? mesh.position.z : 0;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz; if (Math.abs(n.getY(i)) > 0.5) u.setXY(i, x / k, -z / k); else if (Math.abs(n.getX(i)) > 0.5) u.setXY(i, z / k, y / k); else u.setXY(i, x / k, y / k); }
}
function add(mesh, o = {}) {
  met(mesh);`);

rep("const carpet = STD({ map: canvasTex(256, 256, carpetC, 26, 15), roughness: 1 });",
  `const carpet = T.carpet ? STD({ map: T.carpet, normalMap: T.carpetN || null, roughness: 0.96 }) : STD({ map: canvasTex(256, 256, carpetC, 26, 15), roughness: 1 });
if (T.carpet) carpet.userData.met = 1;`);
rep("const parquet = STD({\n  map: canvasTex(512, 512,", `const parquet = T.parquet ? STD({ map: T.parquet, color: 0xffe9d2, normalMap: T.parquetN || null, roughnessMap: T.parquetR || null, roughness: 0.62, envMap: envTex, envMapIntensity: 0.55 }) : STD({
  map: canvasTex(512, 512,`);
rep("const foldsC = (dark) =>", `if (T.parquet) parquet.userData.met = 3.4;
const foldsC = (dark) =>`);
rep("const drape = (w) => STD({ map: canvasTex(256, 4, foldsC(9), Math.max(1, Math.round(w / 2.4)), 1), roughness: 1, side: THREE.DoubleSide });",
  `// řasení závěsu má i plastický povrch, aby se na něm lámalo světlo
const foldsN = (g, w, h) => { const f = (i) => { const k = 0.5 + 0.5 * Math.sin(i / w * Math.PI * 2 * 7 + Math.sin(i / 19) * 0.7); return k * k; }; for (let i = 0; i < w; i++) { const d = (f(i - 1) - f(i + 1)) * 6, l = Math.hypot(d, 1); g.fillStyle = "rgb(" + Math.round(127.5 + 127.5 * d / l) + ",128," + Math.round(127.5 + 127.5 / l) + ")"; g.fillRect(i, 0, 1, h); } };
const drape = (w) => { const n = Math.max(1, Math.round(w / 2.4)), m = STD({ map: canvasTex(256, 4, foldsC(LO ? 9 : 17), n, 1), roughness: 0.82, side: THREE.DoubleSide }); if (!LO) { const t = canvasTex(256, 4, foldsN, n, 1); t.colorSpace = THREE.NoColorSpace; m.normalMap = t; } return m; };`);
rep("capM = mat(0xd9b27a, 0.5);", `capM = mat(0xd9b27a, 0.5);
if (T.wallN) [wallM, wallIn, white].forEach((m) => { m.normalMap = T.wallN; m.normalScale.set(0.7, 0.7); m.userData.met = 3; });
if (T.oak) [[woodM, 0xe0976a, 0.42], [capM, 0xffd9a8, 0.35]].forEach(([m, c, r]) => { m.map = T.oak; m.color.set(c); if (m.roughness) { m.roughness = r; m.envMapIntensity = 0.4; } m.userData.met = 1.83; });`);

/* --- látky --- */
rep("const clothMesh = inst(cloth, mat(0xf4efe6, 0.85), tl, { cast: true });", `const linen = mat(0xf4efe6, 0.85); if (T.fabricN) { linen.normalMap = txr(T.fabricN, 7, 3); linen.normalScale.set(0.6, 0.6); }
const clothMesh = inst(cloth, linen, tl, { cast: true });`);
rep("const clothMat = STD({ roughness: 0.65 }),", `const weave = T.fabricN ? { normalMap: txr(T.fabricN, 6, 6) } : {}, silkMat = STD({ roughness: 0.36, envMap: envTex, envMapIntensity: 0.55 });      // šaty se lesknou, saka jsou matná
const clothMat = STD(Object.assign({ roughness: 0.65 }, weave)),`);
rep("sk = solid(pick(SKIN), skinMat), cm = solid(c, clothMat);\n  const hair", "sk = solid(pick(SKIN), skinMat), cm = solid(c, lady ? silkMat : clothMat);\n  const hair");
rep("cm = solid(pick(lady ? DRESS : SUIT), clothMat)", "cm = solid(pick(lady ? DRESS : SUIT), lady ? silkMat : clothMat)");
rep("const g = new THREE.Group(), cm = solid(c, clothMat), dark", "const g = new THREE.Group(), cm = solid(c, lady ? silkMat : clothMat), dark");

/* --- světla --- */
rep("scene.add(new THREE.HemisphereLight(0xffe9cc, 0x9a7c5e, 1.0));", "const hemi = new THREE.HemisphereLight(0xffe9cc, 0x9a7c5e, 1.0); scene.add(hemi);\nscene.fog = new THREE.FogExp2(0x1c130b, 0);");
rep("// svítidla a řetězy – vidět jen zevnitř", `if (!LO) { pl(0xffc48a, 26, 17, X(655), 5.6, Z(372)); pl(0xffb070, 16, 13, X(520), 5.8, Z(372)); }
// svítidla a řetězy – vidět jen zevnitř`);
rep("const lampM = glow(0xfff0d2),", "const lampM = glow(0xfff0d2); if (!LO) lampM.color.multiplyScalar(1.9);\nconst");
rep("inst(new THREE.SphereGeometry(0.035, 8, 6), glow(0xffdf9e), bulbs,", "const bulbM = glow(0xffdf9e); if (!LO) bulbM.color.multiplyScalar(2.6);\ninst(new THREE.SphereGeometry(0.035, 8, 6), bulbM, bulbs,");
rep("inside.visible = !over; marks.visible = over;", "scene.fog.density = over || SEL ? 0 : 0.011; hemi.intensity = LO ? 1 : over ? 0.85 : 0.46;\n  inside.visible = !over; marks.visible = over;");
rep("new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide })", "new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false })");

/* --- nové prvky scény --- */
rep("/* ---------- vykreslování ---------- */", String.raw`/* ---------- REÁLNÝ VZHLED v19: odrazy, živé stíny, záře, disco koule ---------- */
const HI = !LO, SHOWY = !SEL;
const softT = canvasTex(128, 128, (g) => { const l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, "rgba(255,255,255,1)"); l.addColorStop(0.16, "rgba(255,255,255,.5)"); l.addColorStop(0.45, "rgba(255,255,255,.13)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, 128, 128); });
// záře kolem světel (jeden objekt na celou skupinu)
function halo(list, size, color, op, to) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap((p) => [p.x, p.y, p.z]), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: softT, size, color, opacity: op, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; (to || scene).add(m); return m;
}
if (SHOWY) {
  halo(bulbs, 0.42, 0xffc470, 0.5, inside); halo(lamps, 1.5, 0xffd9a0, 0.34, inside);
  halo([-0.45, 0.45].flatMap((d) => at(d, 0.805, 0)), 0.34, 0xffb050, 0.55, inside);
  [PO.y0 + 2, PO.y1 - 2].forEach((y, k) => { for (let i = 0; i < 4; i++) halo([{ x: X(536) + 0.42, y: PO.h + 3.39, z: Z(y) - 0.7 + i * 0.47 }], 1.5, beamC[(i + k) % 4], 0.75); });
  halo([606, 656].flatMap((x) => [625, 665, 705, 745].map((y) => ({ x: X(x), y: GL + 3.5, z: Z(y) }))), 2.6, 0xff9fc4, 0.6, arrive);
  // teplé nasvícení stěny mezi okny zdola nahoru
  const upT = canvasTex(64, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 1 - y / h, a = Math.pow(1 - v, 1.7), q = (x / w - 0.5) * 2 / (0.34 + 0.62 * v), e = a * Math.exp(-q * q * 2.2) * 255, i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = e; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
  const upM = (c, o) => new THREE.MeshBasicMaterial({ map: upT, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (let i = 0; i < BAYS; i++) { if (Math.abs(xL + (i + 0.5) * bw - SCR.x) < 3.6) continue; plane(bw - 0.7, 4.6, upM(i % 2 ? 0xff9a4a : 0xffb765, 0.3), xL + (i + 0.5) * bw, 5.1, zN + 0.06, 0, { recv: false }); }
  for (let i = 1; i < BAYS; i++) plane(0.58, 5.4, upM(0xffb765, 0.42), xL + i * bw, 2.9, zN + 0.665, 0, { recv: false });
}
// měkký stín pod každým stolem
(() => {
  const t = canvasTex(128, 64, (g) => { g.clearRect(0, 0, 128, 64); g.filter = "none"; for (let i = 0; i < 16; i++) { g.fillStyle = "rgba(0,0,0,.055)"; g.beginPath(); g.ellipse(64, 32, 62 - i * 1.9, 31 - i * 1.1, 0, 0, 7); g.fill(); } });
  const g = new THREE.PlaneGeometry(TL + 1.3, TW + 1.5); g.rotateX(-Math.PI / 2);
  inst(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.8 }), ids.map((id) => ({ x: tables[id].x, y: tables[id].base + 0.012, z: tables[id].z, ry: tables[id].v ? Math.PI / 2 : 0 })), { recv: false });
})();
// prostření: talíř a sklenička u každého místa
if (HI) {
  const gl = [], pt = [];
  ids.forEach((id) => { const t = tables[id]; if (id === SOUND) return; for (let n = 1; n <= 8; n++) { const p = seatPos(t, n), a = Math.sin(p.ry), b = Math.cos(p.ry); pt.push({ x: p.x + a * 0.41, y: t.base + 0.748, z: p.z + b * 0.41 }); gl.push({ x: p.x + a * 0.53 + b * 0.14, y: t.base + 0.742, z: p.z + b * 0.53 - a * 0.14 }); } });
  const V = (q) => q.map((v) => new THREE.Vector2(v[0], v[1]));
  inst(new THREE.LatheGeometry(V([[0.001, 0.006], [0.062, 0.006], [0.07, 0.01], [0.105, 0.018]]), 20), mat(0xf7f4ee, 0.16, 0, { side: THREE.DoubleSide }), pt);
  inst(new THREE.LatheGeometry(V([[0.03, 0.002], [0.005, 0.008], [0.004, 0.085], [0.024, 0.105], [0.034, 0.14], [0.031, 0.175], [0.027, 0.195]]), 12), STD({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.03, metalness: 0.25, envMap: envTex, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false }), gl, { recv: false });
}
// disco koule a její odlesky po sále
const BALL = new THREE.Vector3(X(590), 6.1, Z(386)), DOTS = MOBILE ? 70 : 150;
let ball = null, dots = null; const dotD = [];
if (SHOWY) {
  const g = new THREE.SphereGeometry(0.42, 26, 18).toNonIndexed(); g.computeVertexNormals();
  ball = new THREE.Mesh(g, LO ? STD({ color: 0xdfe4ea, emissive: 0x3a3a40, flatShading: true }) : new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.07, envMap: envTex, envMapIntensity: 1.7, flatShading: true }));
  ball.position.copy(BALL); add(ball, { recv: false }); cyl(0.012, 0.012, HC - 6.6, steel, BALL.x, (HC + 6.5) / 2 - 0.05, BALL.z, 6, {});
  dots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softT, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), DOTS); dots.frustumCulled = false; scene.add(dots);
  for (let i = 0; i < DOTS; i++) { const y = 0.42 - 1.36 * (i + 0.5) / DOTS, a = i * 2.39996; dotD.push([Math.sqrt(Math.max(0, 1 - y * y)), y, a]); dots.setColorAt(i, new THREE.Color([0xffffff, 0xffd58a, 0xff9fc0, 0xa9d0ff][i % 4])); }
}
const nrm = new THREE.Vector3(), ZA = new THREE.Vector3(0, 0, 1);
function dotHit(dx, dy, dz) {            // kam dopadne odlesk: podlaha, zábradlí galerie nebo stěna
  const C = BALL, W0 = X(RAIL_W), E0 = X(RAIL_E), S0 = Z(RAIL_S), side = (w, e, n, so) => { const a = dx < 0 ? [(w - C.x) / dx, 1, 0] : [(e - C.x) / dx, -1, 0], b = dz < 0 ? [(n - C.z) / dz, 0, 1] : [(so - C.z) / dz, 0, -1]; return a[0] < b[0] ? a : b; };
  let q = side(W0, E0, zN + 0.18, S0), y = C.y + dy * q[0];
  const fl = (h) => dy < 0 ? (h - C.y) / dy : 1e9;
  if (fl(0.05) < q[0]) return [fl(0.05), 0, 1, 0];
  if (q[2] !== 1 && (y < 2.95 || y > 4.25)) { const o = side(xL + 0.05, xR - 0.05, zN + 0.18, zS - 0.05), f = fl(y > 4.25 ? FG + 0.05 : 0.05); if (f < o[0]) return [f, 0, 1, 0]; q = o; y = C.y + dy * q[0]; }
  return y > HC - 0.5 ? null : [q[0], q[1], 0, q[2]];
}
function stepDots(t) {
  ball.rotation.y = t * 0.32; const r = t * 0.16, k = AU.song === 1 ? 1 : 0.62;
  dotD.forEach((d, i) => { const dx = d[0] * Math.cos(d[2] + r) || 1e-5, dz = d[0] * Math.sin(d[2] + r) || 1e-5, h = dotHit(dx, d[1], dz); if (!h) { dots.setMatrixAt(i, ZERO); return; }
    nrm.set(h[1], h[2], h[3]); D.position.set(BALL.x + dx * h[0], BALL.y + d[1] * h[0], BALL.z + dz * h[0]).addScaledVector(nrm, 0.02); D.quaternion.setFromUnitVectors(ZA, nrm); D.scale.setScalar((0.2 + h[0] * 0.032) * (0.75 + (i % 5) * 0.13)); D.updateMatrix(); dots.setMatrixAt(i, D.matrix); });
  dots.instanceMatrix.needsUpdate = true; dots.material.opacity = k * 0.62; D.rotation.set(0, 0, 0);
}
// prach ve světle
let dust = null;
if (SHOWY && HI) { const l = []; for (let i = 0; i < 520; i++) l.push({ x: xL + Math.random() * W, y: 0.5 + Math.random() * 6.5, z: zN + Math.random() * (zS - zN) }); dust = halo(l, 0.05, 0xffdcae, 0.5, inside); }
// zrcadlení v naleštěném parketu
let mirror = null, frameId = 0;
if (SHOWY && HI && T.parquetN) {
  mirror = new Reflector(new THREE.PlaneGeometry(68 * S, 70 * S), { textureWidth: 1024, textureHeight: 640, clipBias: 0.003, shader: { name: "parket",
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tN: { value: null } },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform sampler2D tN; varying vec4 vU; varying vec3 vW; void main(){ vec2 u = vU.xy / vU.w; vec2 n = texture2D(tN, vec2(vW.x, -vW.z) / 3.4).xy * 2.0 - 1.0; u += n * 0.014; vec3 c = vec3(0.0); float s = 0.0; for (int i = -3; i <= 3; i++) { for (int j = -1; j <= 1; j++) { float w = 1.0 / (1.0 + float(i * i) * 0.35 + float(j * j)); c += min(texture2D(tDiffuse, u + vec2(float(j) * 0.0022, float(i) * 0.0046)).rgb, vec3(4.0)) * w; s += w; } } vec3 V = normalize(cameraPosition - vW); float f = 0.1 + 0.62 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0); gl_FragColor = vec4(c / s, f);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" } });
  mirror.material.transparent = true; mirror.material.depthWrite = false; mirror.material.uniforms.tN.value = T.parquetN; mirror.rotation.x = -Math.PI / 2; mirror.position.set(X(590), 0.036, Z(386)); mirror.visible = false; scene.add(mirror);
  const ob = mirror.onBeforeRender; let last = -1; mirror.onBeforeRender = (r, sc, cam) => { if (last === frameId) return; last = frameId; const d = dots.visible; ob.call(mirror, r, sc, cam); dots.visible = d; };
}
// živé stíny: každý snímek se obnoví jedno světlo, hlavní stín sálu zůstává nehybný
const DYN = { on: HI && SHOWY, i: 0, m: [], cast: false, me: null };
if (DYN.on) {
  const people = [].concat(movers.map((m) => m.g), band, walkers.map((w) => w.g), avatars.map((a) => a.g), talkers, [cast]);
  people.forEach((g) => g.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material !== eyeM) DYN.m.push(o); }));
  DYN.me = new THREE.SpotLight(0xffe0b8, 0, 7, 0.78, 0.85, 1.5); scene.add(DYN.me, DYN.me.target);
  [[stageL, 1024], [danceL[2], 1024], [DYN.me, 512]].forEach(([l, n]) => { l.castShadow = true; l.shadow.mapSize.set(n, n); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.025; l.shadow.radius = 3; l.shadow.camera.near = 0.3; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; });
  danceL[2].intensity = 120; danceL[2].angle = 0.62; key.shadow.autoUpdate = false; key.shadow.needsUpdate = true;
}
function dynCast(on) { if (DYN.cast !== on) { DYN.cast = on; DYN.m.forEach((o) => { o.castShadow = on; }); } }
function stepReal(t) {
  frameId++; if (dots && (!still || !dots.userData.ok)) { stepDots(t); dots.userData.ok = 1; }
  if (dust) dust.position.set(Math.sin(t * 0.11) * 0.5, Math.sin(t * 0.17) * 0.25, Math.cos(t * 0.09) * 0.5);
  const px = camera.position.x / S + 631, py = camera.position.z / S + 422;
  if (mirror) mirror.visible = GFX.mirror && mode !== "over" && camera.position.y > 0.1 && px > 494 && px < 768 && py > 309 && py < 457;
  if (!DYN.on) return;
  const fr = mode === "free" && avatars.some((a) => a.g.visible); DYN.me.intensity = fr ? 15 : 0;
  if (fr) { const a = avatars[avaI].g.position; DYN.me.position.set(a.x + 0.75, a.y + 2.9, a.z + 0.45); DYN.me.target.position.set(a.x, a.y, a.z); }
  if (renderer.shadowMap.needsUpdate) { dynCast(false); key.shadow.needsUpdate = true; return; }
  if (mode === "over" && still) return;
  dynCast(true); const l = fr ? [stageL, DYN.me, danceL[2], DYN.me] : [stageL, danceL[2]]; l[DYN.i++ % l.length].shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
}
// odrazy v kovu, skle a laku se vyfotí přímo ze sálu
function captureEnv() {
  if (LO) return; const m0 = marks.visible; marks.visible = false; inside.visible = true; if (dots) dots.visible = false;
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.1, 90, rt); c.position.set(X(612), 2.6, Z(392)); scene.add(c); c.update(renderer, scene); scene.remove(c);
  const env = new THREE.PMREMGenerator(renderer).fromCubemap(rt.texture).texture; rt.dispose();
  const seen1 = new Set(), set = (m) => { if (!m || seen1.has(m)) return; seen1.add(m); if (m.envMap === envTex) { m.envMap = env; m.envMapIntensity *= 1.7; m.needsUpdate = true; } };
  scene.traverse((o) => { if (o.material) [].concat(o.material).forEach(set); }); Object.values(matCache).forEach(set); set(silkMat);
  marks.visible = m0; if (dots) dots.visible = true;
}
const GFX = { mirror: !!mirror, ao: null };

/* ---------- vykreslování ---------- */`);

rep("composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.28, 0.5, 0.92)); composer.addPass(new OutputPass());", `composer.addPass(new RenderPass(scene, camera));
  if (SHOWY && Q.get("ao") !== "0") {                  // jemné ztmavení v koutech a pod nábytkem
    const ao = GFX.ao = new GTAOPass(scene, camera, 4, 4); ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = 0.85;
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    const hid = []; ao.overrideVisibility = () => { hid.length = 0; scene.traverse((o) => { if (o.visible && (o.isPoints || o.isSprite || (o.isMesh && o.material.transparent && !o.children.length))) { hid.push(o); o.visible = false; } }); }; ao.restoreVisibility = () => { hid.forEach((o) => { o.visible = true; }); };
    composer.addPass(ao);
  }
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.55, 0.95)); composer.addPass(new OutputPass());`);
rep("  if (composer) composer.render(); else renderer.render(scene, camera);", "  stepReal(t);\n  if (composer) composer.render(); else renderer.render(scene, camera);");
rep("if (!still && fps < 26) { slow++;", "if (!still && GFX.ao && GFX.ao.enabled && fps < 42) GFX.ao.enabled = false; else if (!still && GFX.mirror && fps < 32) GFX.mirror = false; else if (!still && fps < 26) { slow++; if (slow === 2) DYN.on = false;");
rep('buildSeats(); setMode("over"); orbit.enabled = true;', 'buildSeats(); captureEnv(); setMode("over"); orbit.enabled = true;');

/* --- zvuk --- */
rep("AU.lp.frequency.value = 900; AU.lp.connect(out);", `AU.lp.frequency.value = 900; AU.pan = c.createStereoPanner ? c.createStereoPanner() : G(1, out); AU.lp.connect(AU.pan); AU.pan.connect(out);`);
rep("AU.fx = G(0.9, out);", `AU.fx = G(0.9, out);
    // ozvěna sálu: vypočítaný doznívající prostor, síla podle místnosti
    const rl = Math.floor(c.sampleRate * 2.1), ir = c.createBuffer(2, rl, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); let z = 0; for (let i = 0; i < rl; i++) { const k = i / rl; z += ((Math.random() * 2 - 1) - z) * (0.75 - 0.55 * k); q[i] = z * Math.pow(1 - k, 2.6) * (i < 400 ? i / 400 : 1); } }
    AU.rev = c.createConvolver(); AU.rev.buffer = ir; AU.wet = G(0.3, out); AU.rev.connect(AU.wet); AU.lp.connect(G(0.55, AU.rev)); AU.fx.connect(G(0.6, AU.rev));`);
rep("// SKUTEČNÝ RUCH v14:", `// tichý podklad: vzduchotechnika uvnitř, vítr venku
    const bed = c.createBufferSource(); bed.buffer = b; bed.loop = true; AU.bedF = c.createBiquadFilter(); AU.bedF.type = "lowpass"; AU.bedF.frequency.value = 160; AU.bed = G(0, out); bed.connect(AU.bedF).connect(AU.bed); bed.start();
    // SKUTEČNÝ RUCH v14:`);
rep('if (n === "step") hiss(t, 0.05, 0.045, "lowpass", FR.h < -3 ? 900 : 420, F);', `if (n === "step") {                      // jinak zní parket, koberec, schody a chodník
    const wood = FR.h < 0.3 && FR.h > -0.1 && FR.x > 556 && FR.x < 624 && FR.y > 351 && FR.y < 421, hard = FR.h < -0.1 || (FR.h > 0.3 && FR.h < 3.3), heel = avatars[avaI].lady, v = (keys.run ? 1.35 : 1) * (0.85 + Math.random() * 0.3);
    if (wood || hard) { tone(wood ? 118 : 86, t, 0.07, "sine", 0.12 * v, F, 60); hiss(t, 0.028, 0.07 * v, "bandpass", heel ? 2900 : 1500, F); if (heel) tone(1500, t, 0.02, "triangle", 0.03 * v, F, 900); }
    else { hiss(t, 0.07, 0.05 * v, "lowpass", 380, F); hiss(t + 0.02, 0.06, 0.008 * v, "bandpass", 2400, F); }
  }
  if (n === "door") { hiss(t, 0.5, 0.05, "bandpass", 700, F); hiss(t + 0.42, 0.08, 0.06, "lowpass", 300, F); }`);
rep("function auTick() {", `// drobné zvuky kolem: cinkání, led a nalévání u baru, závěrka ve fotokoutku, auto venku
function near3(gain, pan, fn) { const c = AU.ctx, p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), g = c.createGain(); if (p.pan) p.pan.value = pan; g.gain.value = gain; g.connect(p); p.connect(AU.fx); fn(c.currentTime + 0.02, g); }
function ambience(hall, n) {
  const now = performance.now(); if (now < (AU.ev || 0) || mode === "over" || !folk.visible) return; AU.ev = now + 900 + Math.random() * 3200;
  const pan = Math.random() * 1.5 - 0.75, x = camera.position.x / S + 631, y = camera.position.z / S + 422, h = camera.position.y;
  if (y > 600) { if (Math.random() < 0.3) near3(0.5, pan, (t, g) => { hiss(t, 2.4, 0.05, "bandpass", 420, g); tone(72, t, 2.2, "sawtooth", 0.012, g, 58); }); return; }
  if (h < 2.5 && h > 0 && Math.hypot(x - 757, y - 340) < 45) { near3(0.5, pan, (t, g) => { if (Math.random() < 0.5) for (let i = 0; i < 5; i++) tone(2600 + Math.random() * 1900, t + i * (0.05 + Math.random() * 0.05), 0.07, "sine", 0.035, g); else { hiss(t, 1.1, 0.035, "bandpass", 1900, g); [0, 0.25, 0.5, 0.75].forEach((q) => tone(260 + q * 340, t + q, 0.22, "sine", 0.03, g, 330 + q * 420)); } }); return; }
  if (h < 2.5 && BOOTHS.some((b) => Math.hypot(x - b.x, y - b.y) < 40) && Math.random() < 0.6) { near3(0.6, pan, (t, g) => { hiss(t, 0.025, 0.12, "highpass", 3000, g); hiss(t + 0.07, 0.03, 0.09, "highpass", 2300, g); tone(3800, t + 0.12, 0.7, "sine", 0.005, g, 7200); }); return; }
  if (n) near3(0.22 + Math.random() * 0.3, pan, (t, g) => { const f = 1900 + Math.random() * 1700, two = Math.random() < 0.55; [1, 2.76, 5.4].forEach((k, i) => tone(f * k, t, 0.55 / (i + 1), "sine", 0.05 / (i * 1.6 + 1), g)); if (two) tone(f * 1.13, t + 0.06, 0.5, "sine", 0.04, g); });
}
const rgt = new THREE.Vector3();
function auTick() {`);
rep("  if (mode !== \"over\") { let n = 0; ids.forEach(", "  let nT = 0;\n  if (mode !== \"over\") { let n = 0; ids.forEach(");
rep("p *= 0.55 + 0.45 * Math.min(1, n / 5); }", "p *= 0.55 + 0.45 * Math.min(1, n / 5); nT = n; }");
rep("  const big = mode === \"over\" || hall ? 1 : 0;", `  const out1 = y > 600, st1 = y > 540 && !out1, go1 = (q, v1, s1) => q.setTargetAtTime(v1, c.currentTime, s1);
  go1(AU.wet.gain, mode === "over" ? 0.25 : out1 ? 0.03 : st1 ? 0.6 : hall ? 0.46 : 0.24, 0.4); go1(AU.bed.gain, mode === "over" ? 0 : out1 ? 0.045 + Math.sin(performance.now() / 2300) * 0.02 : 0.02, 0.6); go1(AU.bedF.frequency, out1 ? 420 + Math.sin(performance.now() / 1700) * 160 : 130, 0.6);
  if (AU.pan.pan) { rgt.set(1, 0, 0).applyQuaternion(camera.quaternion); const a = X(536) - L.x, b = Z(SY) - L.z, m = Math.hypot(a, b) || 1; go1(AU.pan.pan, mode === "over" ? 0 : Math.max(-0.65, Math.min(0.65, (rgt.x * a + rgt.z * b) / m * 0.65)), 0.15); }
  ambience(hall, nT);
  const big = mode === "over" || hall ? 1 : 0;`);
rep("doorL.position.x = -o * 2.2; doorR.position.x = o * 2.2;\n  let near", "doorL.position.x = -o * 2.2; doorR.position.x = o * 2.2; if ((o > 0.1) !== !!FR.door) { FR.door = o > 0.1; if (FR.y > 560) sfx(\"door\"); }\n  let near");

if (bad) { console.log("REAL: nic nezapsano, chyb", bad); process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=19")));
console.log("REAL v19 OK", s.length);
