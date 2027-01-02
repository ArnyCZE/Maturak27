/* Výhled z místa – interní zkouška (pohled.html). Vlastní scéna v metrech, nezávislá na ideon3d.mjs.
   Stoly z plan.js, obsazenost ze skriptu (action=state), sál podle virtuální prohlídky Ideonu.
   Odkaz na konkrétní místo: pohled?stul=VS 12&misto=3 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const P = window.IDEON_PLAN, CFG = window.PLES_CONFIG || {};
const $ = (id) => document.getElementById(id);
const MOBILE = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
const Q = new URLSearchParams(location.search);
const SEL = document.body.dataset.rezim === "vyber";      // stránka vyber.html: jen výběr místa, bez hry
/* LEHKÁ VERZE: mobily a počítače bez grafiky – méně trojúhelníků, jednodušší materiály, méně světel */
const SOFT = (() => { try { const g = document.createElement("canvas").getContext("webgl"), e = g.getExtension("WEBGL_debug_renderer_info"), n = g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); const l = g.getExtension("WEBGL_lose_context"); if (l) l.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n); } catch (e) { return false; } })();
/* DOLADĚNÍ 4 */
const KV = Q.get("kvalita"), LOWQ = (SOFT && KV !== "vysoka") || KV === "nizka", LO = MOBILE || LOWQ;
const STD = (o) => {
  if (!LOWQ) return new THREE.MeshStandardMaterial(o);
  const c = Object.assign({}, o); ["roughness", "metalness", "envMap", "envMapIntensity"].forEach((k) => delete c[k]);
  return new THREE.MeshLambertMaterial(c);
};

/* ---------- PLESOVÉ USPOŘÁDÁNÍ v2: souřadnice = pixely oficiálního půdorysu z ideon-pardubice.cz ----------
   (.openclaw/tmp/ideon-pudorys-ples.jpg); měřítko z popsaného pódia 8 × 5 m: 1 px = 0,1525 m. Výšky jsou odhad z fotek. */
const S = 0.1525;
const X = (x) => (x - 631) * S, Z = (y) => (y - 422) * S;
const FG = 3.5;            // podlaha galerie
const HC = 8;              // strop velkého sálu
const HS = 3.2;            // strop bočních sálů
const EYE = 1.2;           // oči sedícího
const H = { x0: 494, x1: 768, y0: 309, y1: 454 };   // velký sál
const RAIL_W = 534, RAIL_E = 727, RAIL_S = 415.5;   // hrany galerie
const SY = 386, FX = 590;                           // osa pódia, střed parketu
const TL = 2.4, TW = 0.85;                          // stůl pro 8

let dirty = 4;                                      // kolik snímků ještě vykreslit v úsporném režimu
let seed = 7;
const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = (a) => a[Math.floor(R() * a.length)];

/* FILM v24 */
(() => {                                  // filmové barvy: kontrast, teplá světla, chladnější stíny
  const C = THREE.ShaderChunk, k = C.tonemapping_pars_fragment, i = k.indexOf("vec3 ACESFilmicToneMapping"), j = k.indexOf("return saturate( color );", i); if (i < 0 || j < 0) return;
  C.tonemapping_pars_fragment = k.slice(0, j) + "color = saturate( color ); float lumF = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ); color = mix( vec3( lumF ), color, 1.1 ); color *= mix( vec3( 0.93, 0.98, 1.1 ), vec3( 1.035, 1.0, 0.955 ), smoothstep( 0.0, 0.45, lumF ) ); color = mix( color, color * color * ( 3.0 - 2.0 * color ), 0.22 ); return saturate( color );" + k.slice(j + 25);
})();
/* NÁLADA v31 */
// obrázek shora: kde je od čeho světlo. Tři patra pod sebou: přízemí, galerie, venek. Cena na výkon skoro nulová.
const VOL = { k: { value: SEL ? 0 : 1 }, tm: { value: 0 }, op: { value: 1 }, px: { value: 400 }, cone: null, c: document.createElement("canvas") }; VOL.c.width = 512; VOL.c.height = 1142;
VOL.t = new THREE.CanvasTexture(VOL.c); VOL.t.flipY = false; VOL.t.generateMipmaps = false; VOL.t.minFilter = THREE.LinearFilter; VOL.t.colorSpace = THREE.NoColorSpace; VOL.u = { value: VOL.t };
if (!SEL) {
  const C = THREE.ShaderChunk, add = (q) => { q.uniforms.uLM = VOL.u; q.uniforms.uLk = VOL.k; }, base = function (q) { add(q); };
  C.lights_pars_begin = "uniform sampler2D uLM; uniform float uLk;\n" + C.lights_pars_begin;
  C.lights_fragment_end += `
  { mat3 lmR = transpose( mat3( viewMatrix ) ); vec3 lmP = cameraPosition - lmR * vViewPosition, lmN = lmR * normal; vec2 lmQ = ( lmP.xz + lmN.xz * 0.55 ) / 0.1525 + vec2( 631.0, 422.0 );
    float lmO = step( 600.0, lmP.z / 0.1525 + 422.0 ), lmU = clamp( ( lmQ.x - 450.0 ) / 364.0, 0.004, 0.996 ), lmV = clamp( ( lmQ.y - 300.0 ) / 305.0, 0.005, 0.995 ) * 430.0, lmT = smoothstep( 2.7, 3.45, lmP.y );
    float lmX = 860.0 + clamp( ( lmQ.y - 600.0 ) / 200.0, 0.006, 0.994 ) * 282.0;
    vec3 lmA = texture2D( uLM, vec2( lmU, mix( lmV, lmX, lmO ) / 1142.0 ) ).rgb, lmB = texture2D( uLM, vec2( lmU, mix( lmV + 430.0, lmX, lmO ) / 1142.0 ) ).rgb; vec3 lmC = mix( lmA, lmB, lmT );
    float lmH = lmP.y - ( lmO > 0.5 ? -3.6 : lmT > 0.5 ? 3.5 : 0.0 );
    lmC = lmC * lmC * 3.2 * uLk * ( 0.62 + 0.38 * lmN.y ) * mix( 0.95, 1.1, smoothstep( 0.05, 0.7, lmH ) ) * mix( 1.0, 0.45, smoothstep( 2.2, 4.4, lmH ) );
    reflectedLight.directDiffuse += lmC * BRDF_Lambert( material.diffuseColor + 0.022 ); } /* v32 */
`;
  Object.defineProperty(THREE.Material.prototype, "onBeforeCompile", { configurable: true, get() { return this.__obc || base; }, set(f) { this.__obc = function (q, r) { f.call(this, q, r); add(q); }; } });
}
/* ---------- základ ---------- */
const host = $("scene");
const renderer = new THREE.WebGLRenderer({ antialias: !LOWQ, powerPreference: "high-performance" });
let ratio = Math.min(MOBILE ? 1.5 : 1.75, devicePixelRatio || 1);
renderer.setPixelRatio(ratio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
host.appendChild(renderer.domElement);
const canvas = renderer.domElement;
let still = (LOWQ || SOFT) && Q.get("hybat") !== "1";   // úsporný režim: kreslí se jen při změně, bez animací
if (still) ratio = Math.min(1, ratio);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0907);
const envTex = LOWQ ? null : new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 220);

const matCache = {};
function mat(color, rough = 0.8, metal = 0, extra) {
  const k = color + "|" + rough + "|" + metal + "|" + JSON.stringify(extra || 0);
  if (!matCache[k]) {
    matCache[k] = STD(Object.assign({ color, roughness: rough, metalness: metal, envMap: envTex, envMapIntensity: metal > 0.3 ? 0.9 : 0.12 }, extra || {}));
  }
  return matCache[k];
}
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const occluders = [];
// souřadnice textury v metrech, aby měly všechny stěny a podlahy stejně velký vzor
function met(mesh) {
  const k = mesh.material.userData && mesh.material.userData.met, g = mesh.geometry; if (!k || mesh.isInstancedMesh || !/^(Box|Plane)Geometry$/.test(g.type)) return;
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, b = g.type === "BoxGeometry", ox = b ? mesh.position.x : 0, oy = b ? mesh.position.y : 0, oz = b ? mesh.position.z : 0;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz; if (Math.abs(n.getY(i)) > 0.5) u.setXY(i, x / k, -z / k); else if (Math.abs(n.getX(i)) > 0.5) u.setXY(i, z / k, y / k); else u.setXY(i, x / k, y / k); }
}
function add(mesh, o = {}) {
  met(mesh);
  if (o.occ) occluders.push(mesh);
  mesh.castShadow = !!o.cast; mesh.receiveShadow = o.recv !== false;
  (o.to || scene).add(mesh);
  return mesh;
}
// kvádr zadaný rohy v plánku + výškou v metrech
function slab(x0, y0, x1, y1, h0, h1, m, o) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0) * S, h1 - h0, Math.abs(y1 - y0) * S), m);
  b.position.set(X((x0 + x1) / 2), (h0 + h1) / 2, Z((y0 + y1) / 2));
  return add(b, o);
}
function box(w, h, d, m, x, y, z, o) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return add(b, o);
}
function plane(w, h, m, x, y, z, ry, o) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  p.position.set(x, y, z); p.rotation.y = ry || 0;
  return add(p, o);
}
function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || 1); }
  return t;
}

/* ---------- REÁLNÝ VZHLED v19: fotografické povrchy z polyhaven.com, licence CC0 ----------
   herringbone_parquet, dirty_carpet (barva upravená), oak_veneer_01, beige_wall_001, book_pattern.
   Když se nenačtou, zůstanou původní kreslené povrchy. */
const T = await (async () => {
  const L = new THREE.TextureLoader(), out = {}, url = (n, k) => "textury/" + n + "_" + k + ".jpg";
  const one = (key, n, k, color) => new Promise((ok) => {
    const to = setTimeout(ok, 9000);
    L.load(url(n, k), (t) => { clearTimeout(to); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MOBILE ? 4 : 8; if (color) t.colorSpace = THREE.SRGBColorSpace; out[key] = t; ok(); }, undefined, () => { clearTimeout(to); ok(); });
  });
  const l = [["parquet", "herringbone_parquet", "diff", 1], ["carpet", "dirty_carpet", "diff", 1], ["oak", "oak_veneer_01", "diff", 1]];
  if (MOBILE && !LOWQ) l.push(["parquetN", "herringbone_parquet", "nor_gl"], ["parquetR", "herringbone_parquet", "rough"], ["fabricN", "book_pattern", "nor_gl"]);
  else if (!LO) l.push(["parquetN", "herringbone_parquet", "nor_gl"], ["parquetR", "herringbone_parquet", "rough"], ["carpetN", "dirty_carpet", "nor_gl"], ["wallN", "beige_wall_001", "nor_gl"], ["fabricN", "book_pattern", "nor_gl"]);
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
/* ---------- povrchy ---------- */
const carpetC = (g, w, h) => {
  g.fillStyle = "#6b655f"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) { const v = 78 + R() * 50; g.fillStyle = "rgba(" + v + "," + (v - 4) + "," + (v - 9) + ",.5)"; g.fillRect(R() * w, R() * h, 2, 2); }
  g.fillStyle = "rgba(50,46,44,.22)";
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(R() * w, R() * h, 26, 16, R() * 3, 0, 7); g.fill(); }
};
const carpet = T.carpet ? STD({ map: T.carpet, normalMap: T.carpetN || null, roughness: 0.96 }) : STD({ map: canvasTex(256, 256, carpetC, 26, 15), roughness: 1 });
if (T.carpet) carpet.userData.met = 1;
const parquet = T.parquet ? STD({ map: T.parquet, color: 0xffe9d2, normalMap: T.parquetN || null, roughnessMap: T.parquetR || null, roughness: SEL ? 0.62 : 0.5, envMap: envTex, envMapIntensity: SEL ? 0.55 : 0.85 }) : STD({
  map: canvasTex(512, 512, (g, w, h) => {
    const n = 16, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j += 1) {
      const v = R() * 26; g.fillStyle = "rgb(" + (150 + v) + "," + (101 + v * 0.8) + "," + (58 + v * 0.6) + ")";
      const off = (i % 2) * s; g.fillRect(i * s, j * s * 2 - off, s - 1, s * 2 - 1);
      g.fillRect(i * s, j * s * 2 - off + h, s - 1, s * 2 - 1);
    }
  }, 4, 4), roughness: 0.32, envMap: envTex, envMapIntensity: 0.35 });
if (T.parquet) parquet.userData.met = 3.4;
const foldsC = (dark) => (g, w, h) => {
  for (let i = 0; i < w; i++) {
    const k = 0.5 + 0.5 * Math.sin(i / w * Math.PI * 2 * 7 + Math.sin(i / 19) * 0.7), v = dark + Math.round(24 * k * k);
    g.fillStyle = "rgb(" + v + "," + v + "," + (v + 3) + ")"; g.fillRect(i, 0, 1, h);
  }
};
// řasení závěsu má i plastický povrch, aby se na něm lámalo světlo
const foldsN = (g, w, h) => { const f = (i) => { const k = 0.5 + 0.5 * Math.sin(i / w * Math.PI * 2 * 7 + Math.sin(i / 19) * 0.7); return k * k; }; for (let i = 0; i < w; i++) { const d = (f(i - 1) - f(i + 1)) * 6, l = Math.hypot(d, 1); g.fillStyle = "rgb(" + Math.round(127.5 + 127.5 * d / l) + ",128," + Math.round(127.5 + 127.5 / l) + ")"; g.fillRect(i, 0, 1, h); } };
const drape = (w) => { const n = Math.max(1, Math.round(w / 2.4)), m = STD({ map: canvasTex(256, 4, foldsC(LO ? 9 : 17), n, 1), roughness: 0.82, side: THREE.DoubleSide }); if (!LO) { const t = canvasTex(256, 4, foldsN, n, 1); t.colorSpace = THREE.NoColorSpace; m.normalMap = t; } return m; };
const wallM = mat(0xe4d9c6, 0.95), wallIn = mat(0xd9cebb, 0.95), white = mat(0xf0e9db, 0.85), woodM = mat(0xa9682f, 0.5), capM = mat(0xd9b27a, 0.5);
if (T.wallN) [wallM, wallIn, white].forEach((m) => { m.normalMap = T.wallN; m.normalScale.set(0.7, 0.7); m.userData.met = 3; });
if (T.oak) [[woodM, 0xe0976a, 0.42], [capM, 0xffd9a8, 0.35]].forEach(([m, c, r]) => { m.map = T.oak; m.color.set(c); if (m.roughness) { m.roughness = r; m.envMapIntensity = 0.4; } m.userData.met = 1.83; });

/* ---------- podlahy ---------- */
slab(450, 305, 814, 540, -0.2, 0, carpet, { occ: true });
slab(556, 351, 624, 421, 0, 0.03, parquet);

/* ---------- velký sál ---------- */
const xL = X(H.x0), xR = X(H.x1), W = xR - xL, cx = (xL + xR) / 2, zN = Z(H.y0), zS = Z(H.y1 + 3);
plane(W, HC, wallM, cx, HC / 2, zN, 0, { occ: true });
plane(zS - zN, HC, wallM, xL, HC / 2, (zN + zS) / 2, Math.PI / 2, { occ: true });
plane(zS - zN, HC, wallM, xR, HC / 2, (zN + zS) / 2, -Math.PI / 2, { occ: true });
plane(W, HC - FG, wallM, cx, (HC + FG) / 2, zS, Math.PI, { occ: true });
(() => {                                   // zvlněný strop
  const g = new THREE.PlaneGeometry(W, zS - zN, 112, 1);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, -0.45 + 0.45 * Math.abs(Math.sin((p.getX(i) + W / 2) / W * Math.PI * 7)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(0xe9dfcd, 0.95, 0, { emissive: SEL ? 0x4a3c2e : 0x1a130d }));
  m.position.set(cx, HC, (zN + zS) / 2);
  add(m, { recv: false });
})();
const BAYS = 7, bw = W / BAYS;             // okenní zeď: pilíře podle půdorysu, dole černé závěsy
for (let i = 0; i <= BAYS; i++) box(0.6, HC, 0.7, white, xL + i * bw, HC / 2, zN + 0.3, { occ: true });
for (let i = 0; i < BAYS; i++) plane(bw - 0.8, 2.8, drape(bw), xL + (i + 0.5) * bw, 1.4, zN + 0.15, 0);

/* ---------- stěny k bočním sálům, dřevěné dveře ---------- */
const DOORS = [[538, 560], [693, 729]], DH = 2.6;
[[494, 538], [560, 693], [729, 787]].forEach((r) => slab(r[0], 453.2, r[1], 454.8, 0, HS, wallIn, { occ: true, cast: true }));
DOORS.forEach((d) => {
  slab(d[0], 453.2, d[1], 454.8, DH, HS, wallIn, { occ: true });
  [[d[0], 1], [d[1], -1]].forEach((q) => { for (let i = 0; i < 4; i++) slab(q[0] + q[1] * (0.2 + i * 0.8), 455, q[0] + q[1] * (0.75 + i * 0.8), 460.5, 0, DH, woodM, { occ: true, cast: true }); });
});
slab(492.8, 360, 494.2, 454, 0, HS, woodM, { occ: true });          // skládací stěna za zázemím (počítám, že je zavřená)
slab(494, 436, 508, 453, 0, 3.05, wallIn, { occ: true });
slab(743, 440, 768, 453, 0, 3.05, wallIn, { occ: true });

/* ---------- boční sály ---------- */
const wp = (a, b, axis, at, ry) => { const len = Math.abs(b - a) * S, m = (a + b) / 2; plane(len, HS, wallM, axis === "x" ? X(m) : X(at), HS / 2, axis === "x" ? Z(at) : Z(m), ry, { occ: true }); };
const PI = Math.PI;
wp(360, 535, "y", 455, PI / 2); wp(455, 592, "x", 535, PI); wp(454, 498, "y", 573, -PI / 2); wp(511, 535, "y", 592, -PI / 2); plane(12 * S, HS - 2.5, wallM, X(592), (HS + 2.5) / 2, Z(505), -PI / 2, { occ: true }); wp(573, 592, "x", 498, 0); wp(455, 493, "x", 360, 0);
wp(422, 535, "y", 809, -PI / 2); wp(672, 809, "x", 535, PI); wp(454, 498, "y", 692, PI / 2); wp(511, 535, "y", 672, PI / 2); plane(12 * S, HS - 2.5, wallM, X(672), (HS + 2.5) / 2, Z(505), PI / 2, { occ: true }); wp(672, 692, "x", 498, 0); wp(787, 809, "x", 422, 0); wp(422, 454, "y", 787, PI / 2);
const ceilM = STD({ color: 0xe9dfcd, roughness: 0.95, emissive: SEL ? 0x4a3828 : 0x1c140d, shadowSide: THREE.DoubleSide });
[[455, 454, 573, 535], [455, 360, 493, 454], [573, 498, 592, 535], [692, 454, 809, 535], [672, 498, 692, 535], [787, 422, 809, 454]].forEach((r) => {
  const c = new THREE.Mesh(new THREE.PlaneGeometry((r[2] - r[0]) * S, (r[3] - r[1]) * S), ceilM);
  c.rotation.x = PI / 2; c.position.set(X((r[0] + r[2]) / 2), HS, Z((r[1] + r[3]) / 2));
  add(c, { cast: true, recv: false });
});
[[455, 592], [672, 809]].forEach((r) => { for (let x = r[0] + 12; x < r[1] - 6; x += 24) { slab(x, 534.2, x + 5, 535, 0, 2.25, woodM); slab(x + 6, 534.6, x + 22, 535, 2.3, 3.0, mat(0x0b0e16, 0.12, 0.4)); } });
[[497, 495], [532, 497], [767, 495]].forEach((q) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, HS, 24), white); c.position.set(X(q[0]), HS / 2, Z(q[1])); add(c, { occ: true, cast: true }); });

/* ---------- galerie do U ---------- */
const slabM = STD({ color: 0x8b8378, roughness: 0.95 });
const gal = new THREE.Group(); scene.add(gal);
const G0 = 3.05;
[[H.x0, H.y0, RAIL_W, RAIL_S], [RAIL_E, H.y0, H.x1, RAIL_S], [H.x0, RAIL_S, H.x1, 457]].forEach((r) => slab(r[0], r[1], r[2], r[3], G0, FG, slabM, { occ: true, cast: true, to: gal }));
const fasM = STD({ roughness: 0.8, color: 0xffffff,
  map: canvasTex(64, 128, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, "#ece4d4"); l.addColorStop(0.3, "#e6e0d6"); l.addColorStop(0.55, "#a9cdf5"); l.addColorStop(0.75, "#dfe0de"); l.addColorStop(0.92, "#8fc3ff"); l.addColorStop(1, "#4aa6ff");
    g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(90,85,75,.45)"; g.fillRect(0, 0, 1, h);
  }, 1, 1) });
fasM.emissiveMap = fasM.map; fasM.emissive = new THREE.Color(0x3f6ea8); fasM.emissiveIntensity = SEL ? 0.55 : 0.34;
const glassM = STD({ color: 0xcfe6e2, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.1, envMap: envTex, envMapIntensity: 0.7, side: THREE.DoubleSide, depthWrite: false });
const ledM = glow(0x6fbdff);
function rail(x0, y0, x1, y1) {
  const alongX = y0 === y1, len = (alongX ? x1 - x0 : y1 - y0) * S, mx = X((x0 + x1) / 2), mz = Z((y0 + y1) / 2);
  const m = fasM.clone(); m.map = fasM.map.clone(); m.map.repeat.set(Math.round(len / 0.9), 1); m.emissiveMap = m.map;
  const b = (h, d, y, mm, o) => box(alongX ? len : d, h, alongX ? d : len, mm, mx, y, mz, Object.assign({ to: gal }, o));
  b(1.3, 0.1, 3.58, m, { occ: true, cast: true });
  b(0.05, 0.2, 4.25, capM, { occ: true });
  b(0.4, 0.02, 4.47, glassM, { recv: false });
  b(0.04, 0.13, 2.94, ledM, { recv: false });
}
rail(RAIL_W, 327, RAIL_W, RAIL_S); rail(RAIL_E, 327, RAIL_E, RAIL_S); rail(RAIL_W, RAIL_S, RAIL_E, RAIL_S);
for (let i = 0; i < 7; i++) slab(512 + i * 39, 450, 516 + i * 39, 454, FG, HC, white, { occ: true, to: gal });
[494, 534, 573, 612, 652, 692, 731].forEach((x) => { if (x > 510 && x !== 692) slab(x - 1.5, 451, x + 1.5, 454, 0, G0, white, { occ: true }); });

/* ---------- schody podél oken ---------- */
const steel = mat(0x23262b, 0.45, 0.6), stepM = mat(0x5a544d, 0.9);
[[RAIL_W, 1], [RAIL_E, -1]].forEach(([top, dir]) => {
  const n = 17, run = 31, a0 = 315, a1 = 326;
  for (let i = 0; i < n; i++) { const h = FG * (1 - (i + 1) / (n + 1)), a = top + dir * run * i / n, b = top + dir * run * (i + 1) / n; slab(Math.min(a, b), a0, Math.max(a, b), a1, h - 0.07, h, stepM, { cast: true }); }
  const L = Math.hypot(run * S, FG), ang = -dir * Math.atan2(FG, run * S);
  [a0, a1].forEach((y) => [[-0.1, 0.22], [0.55, 0.04], [0.95, 0.05]].forEach(([dy, t]) => {
    const r = box(L, t, 0.05, steel, X(top + dir * run / 2), FG / 2 + dy, Z(y), {}); r.rotation.z = ang;
  }));
});

/* ---------- pódium, kapela, závěsy ---------- */
const PO = { x0: 519, x1: 552, y0: 360, y1: 412, h: 0.8 };
slab(PO.x0, PO.y0, PO.x1, PO.y1, 0, PO.h - 0.03, mat(0x0d0d10, 0.95), { occ: true, cast: true });
slab(PO.x0 - 0.2, PO.y0 - 0.2, PO.x1 + 0.2, PO.y1 + 0.2, PO.h - 0.03, PO.h, mat(0x4a4540, 0.8));
plane((415 - 327) * S, G0, drape(13), X(518), G0 / 2, Z(371), PI / 2, { occ: true });    // černé pozadí za kapelou
const black = mat(0x101114, 0.6), chrome = mat(0xc9ccd2, 0.2, 0.95), gold = mat(0xd4a94a, 0.3, 0.85);
const sz = Z(SY);
function cyl(r0, r1, h, m, x, y, z, seg = 18, o = { cast: true }) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); return add(c, o); }
const kit = mat(0x7a1420, 0.3, 0.3), dx = X(526), py = PO.h;
const kick = cyl(0.3, 0.3, 0.42, kit, dx + 0.35, py + 0.31, sz, 24); kick.rotation.z = PI / 2;
[[0.3, -0.24, 0.72, 0.16], [0.3, 0.24, 0.72, 0.16], [0, -0.55, 0.5, 0.2], [0.05, 0.5, 0.55, 0.17]].forEach((d) => cyl(d[3], d[3], 0.2, kit, dx + d[0], py + d[2], sz + d[1]));
[[0.25, -0.75, 1.15], [0.25, 0.75, 1.2], [-0.15, 0.85, 0.9]].forEach((d) => { cyl(0.23, 0.23, 0.012, gold, dx + d[0], py + d[2], sz + d[1], 24); cyl(0.012, 0.012, d[2], chrome, dx + d[0], py + d[2] / 2, sz + d[1], 6); });
[-2.4, 0, 2.4].forEach((d) => { cyl(0.012, 0.012, 1.5, chrome, X(546) + 0.35, py + 0.75, sz + d, 6); const h = cyl(0.035, 0.025, 0.14, black, X(546) + 0.31, py + 1.53, sz + d, 10); h.rotation.z = 0.9; const m = box(0.35, 0.28, 0.55, black, X(550), py + 0.14, sz + d + 0.8, { cast: true }); m.rotation.z = 0.45; });
[-1.9, 1.9].forEach((d) => box(0.35, 0.9, 0.7, black, X(525), py + 0.45, sz + d, { cast: true }));
[PO.y0 - 5, PO.y1 + 3.5].forEach((y) => { box(0.7, 1.1, 0.7, black, X(551), 0.55, Z(y), { cast: true, occ: true }); box(0.45, 1.0, 0.45, black, X(551), 2.35, Z(y), { cast: true, occ: true }); cyl(0.03, 0.03, 0.8, steel, X(551), 1.5, Z(y), 8); });
const beams = new THREE.Group(); scene.add(beams);
const beamT = canvasTex(4, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#fff"); l.addColorStop(0.35, "#777"); l.addColorStop(1, "#000"); g.fillStyle = l; g.fillRect(0, 0, w, h); });
const beamC = [0xffb347, 0xff5f8a, 0x5fa8ff, 0xffb347];
[PO.y0 + 2, PO.y1 - 2].forEach((y, k) => {
  const tx = X(536) + 0.2;
  cyl(0.035, 0.035, 3.6, steel, tx, py + 1.8, Z(y), 8);
  box(0.06, 0.06, 1.7, steel, tx, py + 3.6, Z(y), {});
  for (let i = 0; i < 4; i++) {
    const z = Z(y) - 0.7 + i * 0.47, c = beamC[(i + k) % 4];
    const l = cyl(0.09, 0.12, 0.24, black, tx + 0.06, py + 3.45, z, 12); l.rotation.z = PI / 2.6;
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), glow(c)); d.position.set(tx + 0.19, py + 3.39, z); d.rotation.y = PI / 2; add(d, { recv: false });
    const len = 9, cone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 1.15, len, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, map: beamT, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    cone.geometry.translate(0, -len / 2, 0);
    cone.position.set(tx + 0.2, py + 3.4, z); cone.rotation.set((i - 1.5) * 0.12 * (k ? 1 : -1), 0, 1.22); beams.add(cone);
  }
});

/* ---------- plátno nad zvukařem ---------- */
const SCR = { x: X(612), y: 5.2, z: zN + 0.72, w: 6.4, h: 3.2 };
const scrC = document.createElement("canvas"); scrC.width = 1024; scrC.height = 512;
const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
function drawScreen() {
  const g = scrC.getContext("2d"), l = g.createLinearGradient(0, 0, 1024, 512);
  l.addColorStop(0, "#120d05"); l.addColorStop(0.5, "#3b2a0c"); l.addColorStop(1, "#120d05");
  g.fillStyle = l; g.fillRect(0, 0, 1024, 512);
  g.textAlign = "center"; g.fillStyle = "#f0cf86"; g.font = "700 78px Cinzel, Georgia, serif"; g.fillText("BACK TO THE FUTURE", 512, 245);
  g.font = "600 36px Cinzel, Georgia, serif"; g.fillText("Maturitní ples 4. F a 4. H", 512, 330);
  scrT.needsUpdate = true; dirty = 3;
}
drawScreen();
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("700 78px Cinzel", "Ař"), document.fonts.load("600 36px Cinzel", "Ař")]).then(drawScreen).catch(() => {});
box(SCR.w + 0.16, SCR.h + 0.16, 0.05, black, SCR.x, SCR.y, SCR.z - 0.04, {});
plane(SCR.w, SCR.h, new THREE.MeshBasicMaterial({ map: scrT }), SCR.x, SCR.y, SCR.z, 0, { recv: false });

/* ---------- bar pod východní galerií ---------- */
slab(756, 320, 759.5, 358, 0, 1.08, mat(0xb5301d, 0.24, 0, { envMapIntensity: 0.6 }), { cast: true, occ: true });
slab(755.4, 319.4, 760, 358.6, 1.08, 1.13, mat(0x1b1512, 0.1, 0.15, { envMapIntensity: 1.5 }));
if (!SEL) slab(755, 320, 755.35, 358, 0.05, 0.09, ledM, { recv: false });
slab(765, 320, 768, 358, 0, 2.1, mat(0x3a322b, 0.7), { occ: true });
slab(764.6, 322, 765, 356, 1.25, 1.95, glow(0xffe3ae), { recv: false });
for (let i = 0; i < 26; i++) cyl(0.035, 0.04, 0.27, mat(pick([0x2e5b34, 0x6b2a1a, 0xd6b25c, 0xe8e4da]), 0.2, 0.1), X(764), 1.38, Z(323 + i * 1.28), 8, {});
slab(764, 362, 768, 367, 0, 2, mat(0xb01c1c, 0.4)); slab(763.7, 362.6, 764, 366.4, 0.4, 1.8, glow(0xe9f4ff), { recv: false });

/* ---------- PŘÍCHOD v7: venek, vstup, schodiště, foyer (zjednodušené, rozměry venku a schodiště jsou odhad) ---------- */
const GL = -3.6, arrive = new THREE.Group(); scene.add(arrive);
const doorL = new THREE.Group(), doorR = new THREE.Group(); arrive.add(doorL, doorR);
(() => {
  const A = { to: arrive, recv: false }, night = glow(0x11141d), ground = (() => { const g = new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (c) => { c.fillStyle = "#14161c"; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const v = 14 + R() * 26; c.fillStyle = "rgba(" + v + "," + (v + 1) + "," + (v + 6) + ",.7)"; c.fillRect(R() * 512, R() * 512, 1.6, 1.6); } c.strokeStyle = "rgba(4,5,8,.8)"; c.lineWidth = 1.4; for (let i = 0; i < 7; i++) { let x = R() * 512, y = R() * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 60; y += (R() - 0.3) * 40; c.lineTo(x, y); } c.stroke(); } }) }); g.userData.met = 3.2; g.map.wrapS = g.map.wrapT = THREE.RepeatWrapping; return g; })(), warm = glow(0xffd9a0), frame = glow(0x07080c), fz = Z(600);
  const lit = (c, e) => STD({ color: c, roughness: 0.9, emissive: e });
  const inner = lit(0xe4d6bf, SEL ? 0x5a4632 : 0x21170f), stair = lit(0x6f665c, SEL ? 0x2a221b : 0x120e0b);
  const v = (x0, x1, h0, h1, m, z) => plane((x1 - x0) * S, h1 - h0, m, X((x0 + x1) / 2), (h0 + h1) / 2, z, 0, A);
  slab(380, 600, 880, 800, GL - 0.1, GL, ground, A);
  slab(613, 600, 649, 800, GL, GL + 0.02, glow(0x5e1420), A);
  v(455, 615, GL, 8.6, night, fz); v(647, 809, GL, 8.6, night, fz); v(615, 647, GL + 2.7, 8.6, night, fz);
  for (let i = 0; i < 12; i++) { const x = 463 + i * 29.5; if (x > 596 && x < 660) continue; [[GL + 0.7, GL + 2.7], [0.6, 2.9]].forEach((h, k) => { v(x, x + 20, h[0], h[1], (i * 7 + k * 3) % 5 ? warm : glow(0x3b3226), fz + 0.02); v(x + 9.6, x + 10.4, h[0], h[1], frame, fz + 0.04); }); }
  const sign = canvasTex(1024, 300, (g) => { g.clearRect(0, 0, 1024, 300); g.textAlign = "center"; g.fillStyle = "#eaf4ff"; g.font = "800 190px Montserrat, Arial, sans-serif"; g.fillText("IDEON", 512, 165); g.fillStyle = "#f0cf86"; g.font = "600 56px Cinzel, Georgia, serif"; g.fillText("Maturitní ples 4. F a 4. H", 512, 262); });
  plane(9, 2.64, new THREE.MeshBasicMaterial({ map: sign, transparent: true }), X(631), 1.9, fz + 0.06, 0, A);
  slab(606, 600, 656, 616, GL + 2.75, GL + 2.95, glow(0x2a2f3d), A); slab(606, 615.6, 656, 616, GL + 2.75, GL + 2.95, glow(0x6fbdff), A);
  [[doorL, 615, 631], [doorR, 631, 647]].forEach(([g, a, b]) => { const o = { to: g, recv: false }; slab(a, 599.8, b, 600.1, GL, GL + 2.7, glassM, o); [[a, a + 0.6], [b - 0.6, b]].forEach((q) => slab(q[0], 599.7, q[1], 600.3, GL, GL + 2.7, frame, o)); });
  [[592, 615, GL], [647, 672, GL], [615, 647, GL + 2.7]].forEach((q) => plane((q[1] - q[0]) * S, HS - q[2], inner, X((q[0] + q[1]) / 2), (HS + q[2]) / 2, fz - 0.03, PI, A));
  // vstupní hala + schodiště nahoru do foyer
  slab(592, 540, 672, 600, GL - 0.05, GL + 0.01, stair, A);
  for (let i = 0; i < 22; i++) slab(604, 540 + i * 1.6, 658, 541.6 + i * 1.6, GL, GL * (i / 22) - 0.001, i % 2 ? stair : lit(0x7d7368, SEL ? 0x30271f : 0x15110d), A);
  slab(622, 540, 640, 541.7, 0, 0.012, glow(0x5e1420), A);
  [[592.4, PI / 2], [671.6, -PI / 2]].forEach(([x, ry]) => {
    const w = (y0, y1, h0, h1) => plane((y1 - y0) * S, h1 - h0, inner, X(x), (h0 + h1) / 2, Z((y0 + y1) / 2), ry, A);
    w(473, 499, 0, HS); w(511, 600, 0, HS); w(499, 511, 2.5, HS); w(540, 600, GL, 0);
  });
  [604, 658].forEach((x) => { slab(x - 0.3, 540, x + 0.3, 541, 0, 1, capM, A); const L = Math.hypot(35 * S, 3.6), r = box(0.05, 0.06, L, capM, X(x), GL / 2 + 0.95, Z(557.5), A); r.rotation.x = Math.atan2(3.6, 35 * S); });
  const c = new THREE.Mesh(new THREE.PlaneGeometry(80 * S, 127 * S), lit(0xe9dfcd, SEL ? 0x6a5540 : 0x22180f)); c.rotation.x = PI / 2; c.position.set(X(632), HS, Z(536.5)); add(c, A);
  for (let i = 0; i < 6; i++) [612, 650].forEach((x) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), glow(0xfff0d2)); l.position.set(X(x), HS - 0.03, Z(484 + i * 21)); add(l, A); });
  const wallT = canvasTex(1600, 420, (g) => {
    const l = g.createLinearGradient(0, 0, 1600, 0); l.addColorStop(0, "#14100a"); l.addColorStop(0.5, "#33250c"); l.addColorStop(1, "#14100a"); g.fillStyle = l; g.fillRect(0, 0, 1600, 420);
    g.textAlign = "center"; g.fillStyle = "#f0cf86"; g.font = "700 104px Cinzel, Georgia, serif"; g.fillText("BACK TO THE FUTURE", 800, 190);
    g.font = "600 46px Montserrat, Arial, sans-serif"; g.fillStyle = "#f6efe0"; g.fillText("◀  Levý sál, Velký sál", 420, 330); g.fillText("Pravý sál  ▶", 1230, 330);
  });
  plane(80 * S, HS, new THREE.MeshBasicMaterial({ map: wallT }), X(632), HS / 2, Z(473.2), 0, A);
})();
const EY = 1.65, route = (pts, look) => ({ c: new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(X(p[0]), (p[2] || 0) + EY, Z(p[1]))), false, "centripetal"), look: new THREE.Vector3(X(look[0]), look[2], Z(look[1])) });
const LSP = [[631, 520], [616, 508], [592, 505], [572, 505]], VSP = LSP.concat([[552, 504.5], [546, 496], [543, 484], [535, 480], [534, 468], [543, 460.8], [549, 452], [562, 448.5], [571, 440], [572, 430]]);
const ROUTES = {
  arr: route([[631, 700, GL], [631, 650, GL], [631, 600, GL], [631, 579, GL], [631, 572, GL + 0.35], [631, 545, -0.35], [631, 538], [631, 520]], [632, 473, 1.6]),
  LS: route(LSP.concat([[556, 505]]), [500, 484, 1.2]),
  VS: route(VSP.concat([[578, 426]]), [560, 380, 1.7]),
  PS: route([[631, 520], [648, 508], [672, 505], [700, 505], [716, 505]], [752, 484, 1.2]),
  G: route(VSP.concat([[590, 426], [622, 425], [628, 412], [628, 360], [627, 328], [618, 319.5], [585, 319.5], [566, 320.5], [549, 320.5, 1.85], [533, 320.5, 3.5], [516, 320.5, 3.5], [508, 328, 3.5], [508, 346, 3.5]]), [625, 392, 1.2])
};

/* ---------- stoly ---------- */
const tables = {};       // id → { x, z, ry, base, hall, cap, seats }
// [čísla, x, y, natočení, výška] – středy stolů na oficiálním půdorysu
const put = (h, nums, xs, ys, v, base = 0, tuck = 0.1) => nums.forEach((n, i) => { tables[h + " " + n] = { x: X(xs[i] !== undefined ? xs[i] : xs[0]), z: Z(ys[i] !== undefined ? ys[i] : ys[0]), v, base, tuck }; });
const seq = (a, d, n) => Array.from({ length: n }, (_, i) => a + i * d), BX = [642, 670, 698, 727];
put("VS", [1, 2], [530, 558], [340], false); put("VS", [3, 4, 5], [579, 595, 612], [332], true); put("VS", [6, 7, 8, 9], [645, 661, 677, 693], [332], true);
[[10, 354], [14, 370], [18, 386], [22, 402], [26, 418]].forEach((r) => put("VS", seq(r[0], 1, 4), BX, [r[1]], false));
put("VS", [43, 42, 41], [523, 536, 549], [437], true); put("VS", [40, 39, 38, 37, 36, 35, 34, 33], seq(596, 12.86, 8), [437], true); put("VS", [32, 31, 30], [709, 722, 735], [437], true);
put("LS", [47, 48, 49, 50], [467], [467, 478.5, 490, 501.5], false, 0, 0.08);
put("LS", [62, 63, 64, 65], [489, 503, 546, 560], [471], true); put("LS", [58, 59, 60, 61], [489, 503, 532, 560], [494], true); put("LS", [51, 52, 53, 54, 55, 56, 57], [473, 489, 503, 532, 546, 560, 574], [517], true);
put("PS", [66, 67, 68, 69], [704, 718, 746, 774], [471], true); put("PS", [74, 75, 76, 71, 72], [704, 732, 746, 774, 788], [494], true); put("PS", [77, 78, 79, 80, 81, 82, 83, 73], [690, 704, 718, 732, 746, 760, 774, 788], [517], true);
put("G", seq(1, 1, 8), [525], seq(330.5, 11.43, 8), false, FG, 0.08); put("G", seq(9, 1, 7), seq(545, 11.33, 7), [424.5], true, FG, 0.08); put("G", seq(16, 1, 7), seq(649, 11.33, 7), [424.5], true, FG, 0.08);
put("G", [30, 29, 28, 27, 26, 25, 24, 23], [736], seq(330.5, 11.43, 8), false, FG, 0.08);
[].concat(P.floors.ground.tables, P.floors.gallery.tables).forEach((t) => { if (!tables[t[0]]) console.warn("chybí stůl", t[0]); });
const inPlan = new Set([].concat(P.floors.ground.tables, P.floors.gallery.tables).map((t) => t[0]));
Object.keys(tables).forEach((k) => { if (!inPlan.has(k)) delete tables[k]; });      // G 26 a G 27 = projekce
const ids = Object.keys(tables), SOUND = "VS 5";
ids.forEach((id) => { const t = tables[id]; t.id = id; t.hall = P.halls[id.split(" ")[0]]; t.cap = 8; t.seats = []; });
function seatPos(t, n) {
  const half = Math.max(1, Math.ceil((t.cap || 8) / 2)), i = n - 1, side = i < half ? -1 : 1, k = i % half;
  const a = ((k + 0.5) / half - 0.5) * TL, off = TW / 2 + 0.28 - (t.tuck || 0);
  return t.v ? { x: t.x + side * off, z: t.z + a, ry: -side * Math.PI / 2 } : { x: t.x + a, z: t.z + side * off, ry: side < 0 ? 0 : Math.PI };
}
const D = new THREE.Object3D();
function inst(geo, m, list, o = {}) {
  const im = new THREE.InstancedMesh(geo, m, Math.max(1, list.length));
  im.count = list.length;
  list.forEach((p, i) => { D.position.set(p.x, p.y, p.z); D.rotation.set(0, p.ry || 0, 0); D.scale.setScalar(p.s || 1); D.updateMatrix(); im.setMatrixAt(i, D.matrix); if (p.c !== undefined) im.setColorAt(i, new THREE.Color(p.c)); });
  im.frustumCulled = false;
  return add(im, o);
}
const cloth = (() => {
  const g = new THREE.BoxGeometry(TL + 0.06, 0.68, TW + 0.06, LO ? 8 : 20, 1, LO ? 4 : 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const x = p.getX(i), z = p.getZ(i), k = 1.035 + 0.022 * Math.sin(x * 17 + z * 19); p.setX(i, x * k); p.setZ(i, z * (k + 0.03)); }
  g.computeVertexNormals(); return g;
})();
const tl = ids.map((id) => ({ x: tables[id].x, y: tables[id].base + 0.4, z: tables[id].z, ry: tables[id].v ? Math.PI / 2 : 0 }));
const linen = mat(0xf4efe6, 0.85); if (T.fabricN) { linen.normalMap = txr(T.fabricN, 7, 3); linen.normalScale.set(0.6, 0.6); }
const clothMesh = inst(cloth, linen, tl, { cast: true });
const at = (dx2, y, dz) => ids.filter((i) => i !== SOUND).map((id) => { const t = tables[id]; return { x: t.x + (t.v ? dz : dx2), y: t.base + y, z: t.z + (t.v ? dx2 : dz), ry: t.v ? Math.PI / 2 : 0 }; });
inst(new THREE.BoxGeometry(TL + 0.08, 0.006, 0.26), mat(0xb98f3c, 0.45, 0.35), at(0, 0.745, 0));
const flame = glow(0xffd58a);
[-0.45, 0.45].forEach((d) => {
  inst(new THREE.CylinderGeometry(0.035, 0.03, 0.09, 10), STD({ color: 0xffe2b0, transparent: true, opacity: 0.45, roughness: 0.1 }), at(d, 0.795, 0));
  inst(new THREE.SphereGeometry(0.014, 8, 6), flame, at(d, 0.8, 0), { recv: false });
});
inst(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 10), mat(0xe9e2d2, 0.4), at(0, 0.83, 0));
const flowers = (() => { const a = []; for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.044, 0); g.translate(Math.cos(i * 2.4) * 0.028 * Math.sqrt(i), 0.02 * Math.cos(i), Math.sin(i * 2.4) * 0.028 * Math.sqrt(i)); a.push(g); } return mergeGeometries(a); })();
inst(flowers, mat(0xf3ead8, 0.8), at(0, 0.95, 0));
const bottle = mergeGeometries([new THREE.CylinderGeometry(0.036, 0.036, 0.2, 10).translate(0, 0.1, 0), new THREE.CylinderGeometry(0.013, 0.034, 0.1, 10).translate(0, 0.25, 0)]);
inst(bottle, mat(0x1f3b26, 0.12, 0.1), at(0.2, 0.745, 0.09)); inst(bottle, mat(0x4d1220, 0.12, 0.1), at(-0.22, 0.745, -0.08));
// mixpult na VS 5
(() => {
  const t = tables[SOUND]; if (!t) return;
  const T = canvasTex(256, 128, (g) => { g.fillStyle = "#121315"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 24; i++) { g.fillStyle = "#3a3d42"; g.fillRect(6 + i * 10.4, 44, 2, 74); g.fillStyle = "#e6e6e6"; g.fillRect(3 + i * 10.4, 52 + (i * 29) % 50, 8, 6); g.fillStyle = ["#58d06a", "#f5c344", "#ea5a4a"][i % 3]; g.fillRect(4 + i * 10.4, 12, 6, 4); } });
  const m = box(0.7, 0.14, 1.5, STD({ map: T, emissive: 0xffffff, emissiveMap: T, emissiveIntensity: 0.5, roughness: 0.5 }), t.x, 0.82, t.z, {}); m.rotation.z = 0.08;
})();

/* ---------- židle a lidé ---------- */
function tint(g, c) { const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; }
const bx = (w, h, d, x, y, z, c) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const chairG = mergeGeometries([bx(0.44, 0.06, 0.42, 0, 0.45, 0, 0x27408f), bx(0.43, 0.38, 0.035, 0, 0.72, -0.22, 0x15161a)]
  .concat([[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.2], [0.2, -0.2]].map((l) => bx(0.022, 0.45, 0.022, l[0], 0.22, l[1], 0x9a9da3))));
const chairM = STD({ vertexColors: true, roughness: 0.7 });
const cap = (r, l, x, y, z, rx = 0, rz = 0, s = LO ? 4 : 6) => { const g = new THREE.CapsuleGeometry(r, l, LO ? 1 : 2, s); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
const sph = (r, x, y, z, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h).translate(x, y, z);
// sedící: oblečení / kůže / vlasy
const sitBody = mergeGeometries([(() => { const g = new THREE.CapsuleGeometry(0.17, 0.26, LO ? 2 : 3, LO ? 8 : 12); g.scale(1.05, 1, 0.68); g.translate(0, 0.78, -0.02); return g; })(),
  cap(0.052, 0.22, -0.215, 0.86, 0.03, -0.25, -0.12), cap(0.052, 0.22, 0.215, 0.86, 0.03, -0.25, 0.12), cap(0.045, 0.2, -0.2, 0.76, 0.17, 1.35), cap(0.045, 0.2, 0.2, 0.76, 0.17, 1.35)]);
const headG = () => { const g = new THREE.SphereGeometry(0.1, LO ? 8 : 12, LO ? 6 : 9); g.scale(0.92, 1.18, 1); return g; };
const sitSkin = mergeGeometries([headG().translate(0, 1.2, 0), new THREE.CylinderGeometry(0.045, 0.055, 0.12, 6, 1, true).translate(0, 1.07, -0.01), sph(0.04, -0.18, 0.79, 0.3, 5, 4), sph(0.04, 0.18, 0.79, 0.3, 5, 4)].map((g) => g));
const hairShort = (() => { const g = new THREE.SphereGeometry(0.108, LO ? 8 : 12, LO ? 4 : 6, 0, Math.PI * 2, 0, Math.PI * 0.52); g.scale(0.95, 1.18, 1.03); g.rotateX(-0.42); return g; })();
const hairLong = mergeGeometries([hairShort.clone(), (() => { const g = new THREE.CapsuleGeometry(0.088, 0.17, 2, LO ? 6 : 8); g.scale(1.05, 1, 0.5); g.translate(0, -0.1, -0.075); return g; })()]);
const SUIT = [0x15171d, 0x1c2233, 0x23252b, 0x2b2320, 0x101114], DRESS = [0x6d1428, 0x123a3f, 0x24346b, 0x4b2359, 0xb08a4a, 0x8f2f45, 0x1d4a36, 0x15151b, 0xa8b7c9];
const SKIN = [0xe9bd9c, 0xd9a582, 0xf0cdb2, 0xc18e68], HAIR = [0x1b130d, 0x3a2416, 0x6a4526, 0xa67c48, 0x2a2725, 0x8a8580];
const weave = T.fabricN ? { normalMap: txr(T.fabricN, 6, 6) } : {}, silkMat = STD({ roughness: 0.36, envMap: envTex, envMapIntensity: 0.55 });      // šaty se lesknou, saka jsou matná
const clothMat = STD(Object.assign({ roughness: 0.65 }, weave)), skinMat = STD({ roughness: 0.6 }), hairMat = STD({ roughness: 0.75 });
const folk = new THREE.Group(); scene.add(folk);
let LIDE = null, seatedMeshes = [], chairMesh = null, seatIndex = {};
function buildSeats() {
  seatedMeshes.concat(chairMesh ? [chairMesh] : []).forEach((m) => { m.parent.remove(m); m.dispose(); });
  const chairs = [], body = [], skin = [], hs = [], hl = []; seatIndex = {}; seed = 91;
  ids.forEach((id) => {
    const t = tables[id]; if (id === SOUND) return;
    for (let n = 1; n <= t.cap; n++) {
      const p = seatPos(t, n), lady = R() < 0.52, s = 0.96 + R() * 0.08, ry = p.ry + (R() - 0.5) * 0.3;
      chairs.push({ x: p.x, y: t.base, z: p.z, ry: p.ry });
      const q = { x: p.x, y: t.base, z: p.z, ry, s }, h = lady ? hl : hs;
      seatIndex[id + "#" + n] = [body.length, h, h.length, q]; q.lady = lady; q.v = seatIndex[id + "#" + n];
      body.push(Object.assign({ c: pick(lady ? DRESS : SUIT) }, q)); skin.push(Object.assign({ c: pick(SKIN) }, q));
      h.push(Object.assign({}, q, { y: t.base + 1.215 * s, c: pick(HAIR) }));
    }
  });
  chairMesh = inst(chairG, chairM, chairs, { cast: true });
  if (LIDE) { seatedMeshes = LIDE.seats(Object.values(seatIndex).map((v) => v[3]), inst, folk, !LO); renderer.shadowMap.needsUpdate = true; return; }
  const mb = inst(sitBody, clothMat, body, { cast: !LO, to: folk }), ms = inst(sitSkin, skinMat, skin, { to: folk }), a = inst(hairShort, hairMat, hs, { to: folk }), b = inst(hairLong, hairMat, hl, { to: folk });
  const me = inst(sitEyes, eyeM, skin.map((q) => ({ x: q.x, y: q.y, z: q.z, ry: q.ry, s: q.s })), { to: folk, recv: false });
  seatedMeshes = [mb, ms, a, b, me];
  Object.values(seatIndex).forEach((v) => { v.meshes = [[mb, v[0]], [ms, v[0]], [me, v[0]], [v[1] === hl ? b : a, v[2]]]; });
  renderer.shadowMap.needsUpdate = true;
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
let ghost = null;
function hideGuest(key) {
  if (LIDE) LIDE.far();
  if (ghost) { ghost.meshes.forEach(([m, i], k) => { m.setMatrixAt(i, ghost.keep[k]); m.instanceMatrix.needsUpdate = true; }); ghost = null; }
  const v = key && seatIndex[key]; if (!v) return; if (LIDE) LIDE.skip = v;
  ghost = { meshes: v.meshes, keep: v.meshes.map(([m, i]) => { const k = new THREE.Matrix4(); m.getMatrixAt(i, k); return k; }) };
  v.meshes.forEach(([m, i]) => { m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; });
}
// stojící postavy
const gownG = mergeGeometries([new THREE.LatheGeometry([[0.36, 0.02], [0.33, 0.3], [0.22, 0.75], [0.135, 1.03], [0.165, 1.25], [0.12, 1.4]].map((q) => new THREE.Vector2(q[0], q[1])), 18)]);
const suitG = mergeGeometries([(() => { const g = new THREE.CapsuleGeometry(0.18, 0.4, 4, 12); g.scale(1.08, 1, 0.68); g.translate(0, 1.17, 0); return g; })(), cap(0.075, 0.68, -0.09, 0.45, 0), cap(0.075, 0.68, 0.09, 0.45, 0)]);
const armsG = (up) => up ? mergeGeometries([cap(0.045, 0.42, -0.25, 1.32, 0.2, 1.3), cap(0.045, 0.42, 0.25, 1.32, 0.2, 1.3)]) : mergeGeometries([cap(0.045, 0.45, -0.25, 1.13, 0.02, 0, -0.12), cap(0.045, 0.45, 0.25, 1.13, 0.02, 0, 0.12)]);
const armUp = mergeGeometries([cap(0.042, 0.3, -0.25, 1.3, 0.16, 1.25), cap(0.042, 0.3, 0.25, 1.3, 0.16, 1.25)]), armDn = armsG(false);
const stSkin = mergeGeometries([headG().translate(0, 1.66, 0), new THREE.CylinderGeometry(0.045, 0.055, 0.14, 8).translate(0, 1.51, -0.01)]);
const faceG = (y) => mergeGeometries([sph(0.0125, -0.034, y + 0.018, 0.094, 6, 5), sph(0.0125, 0.034, y + 0.018, 0.094, 6, 5), new THREE.BoxGeometry(0.036, 0.007, 0.01).translate(0, y - 0.05, 0.088)].map((g) => g.toNonIndexed()));
const stEyes = faceG(1.66), sitEyes = faceG(1.2), eyeM = STD({ color: 0x2a1a16, roughness: 0.5 });
const solid = (c, m) => { const k = "p" + c + m.roughness; if (!matCache[k]) { matCache[k] = m.clone(); matCache[k].color.set(c); } return matCache[k]; };
function person(lady, up) {
  const g = new THREE.Group(), c = pick(lady ? DRESS : SUIT), sk = solid(pick(SKIN), skinMat), cm = solid(c, lady ? silkMat : clothMat);
  const hair = new THREE.Mesh(lady ? hairLong : hairShort, solid(pick(HAIR), hairMat)); hair.position.y = 1.675;
  g.add(new THREE.Mesh(lady ? gownG : suitG, cm), new THREE.Mesh(up ? armUp : armDn, lady ? sk : cm), new THREE.Mesh(stSkin, sk), hair, new THREE.Mesh(stEyes, eyeM));
  g.scale.setScalar(lady ? 0.97 : 1.05);
  return g;
}
const sashG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return new THREE.Vector3(0.188 * Math.cos(a), 1.2 + 0.2 * Math.cos(a), 0.138 * Math.sin(a)); }), true), 28, 0.024, 4, true);
const sashM = mat(0xd9b65c, 0.4, 0.3), sash = (lady) => { const q = new THREE.Mesh(sashG, sashM); q.scale.z = lady ? 1.24 : 1; return q; };
const movers = [];
for (let i = 0; i < (MOBILE ? 9 : 17); i++) {
  const g = new THREE.Group(), a = person(false, true), b = person(true, true);
  a.position.z = -0.3; b.position.z = 0.3; b.rotation.y = Math.PI;
  [a, b].forEach((p, k) => p.add(sash(k === 1)));
  g.add(a, b); folk.add(g);
  const col = i % 6, row = Math.floor(i / 6);
  movers.push({ g, x: X(561 + col * 11 + (row % 2) * 4), z: Z(360 + row * 22 + (col % 2) * 6), ph: R() * 6.3, sp: 0.7 + R() * 0.5 });
}
const band = [[546, -2.4, 0], [546, 0, 1], [546, 2.4, 0], [534, 2.2, 0]].map(([x, z, l], i) => {
  const p = person(!!l, true); p.position.set(X(x), PO.h, sz + z); p.rotation.y = Math.PI / 2;
  if (!l) { const gt = new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.17, 0.17, 0.06, 18).rotateX(Math.PI / 2), new THREE.BoxGeometry(0.7, 0.05, 0.03).translate(0.45, 0, 0)]), mat(i ? 0x7c3b16 : 0x9a5a22, 0.3, 0.1)); gt.position.set(0, 1.08, 0.2); gt.rotation.z = 0.35; p.add(gt); }
  folk.add(p); return p;
});
(() => { const p = person(false, true); p.position.set(dx - 0.4, PO.h - 0.28, sz); p.rotation.y = Math.PI / 2; folk.add(p); band.push(p); })();
for (let i = 0; i < (MOBILE ? 5 : 9); i++) { const p = person(R() < 0.5, false); p.position.set(X(753) - (i % 2) * 0.7, 0, Z(323 + i * 4.1)); p.rotation.y = Math.PI / 2 + (R() - 0.5); folk.add(p); }

/* ---------- světla ---------- */
const hemi = new THREE.HemisphereLight(0xffe9cc, 0x9a7c5e, 1.0); scene.add(hemi);
scene.fog = new THREE.FogExp2(0x1c130b, 0);
const key = new THREE.DirectionalLight(0xffe2b8, 0.85);
key.position.set(8, 26, -5); key.castShadow = true;
Object.assign(key.shadow.camera, { left: -28, right: 28, top: 20, bottom: -20, near: 2, far: 45 });
key.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
scene.add(key);
const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, SEL ? i : i * 1.25, d, SEL ? 1.6 : 2); l.position.set(x, y, z); scene.add(l); return l; };
[[490, 478], [545, 505], [715, 482], [772, 505]].forEach((q) => pl(0xffa869, 13, 14, X(q[0]), SEL ? 2.6 : 1.9, Z(q[1])));
pl(0xffb870, SEL ? 12 : 9, 12, X(748), SEL ? 2.6 : 1.8, Z(340)); /* v33 */ if (!LO) pl(0x6fb2ff, 14, 14, X(630), 2.7, Z(412));
const stageL = new THREE.SpotLight(0xffc27a, SEL ? 170 : 270, 24, 0.5, 0.6, SEL ? 1.7 : 2); stageL.position.set(X(588), 7, Z(SY)); stageL.target.position.set(X(538), 1.4, Z(SY)); scene.add(stageL, stageL.target);
const danceL = [[0xff6f91, 575, 366], [0x6aa8ff, 606, 405], [0xffc46b, 590, 386]].slice(0, LO ? 1 : 3).map(([c, x, y]) => { const l = new THREE.SpotLight(c, SEL ? 70 : 135, 16, 0.5, 0.8, SEL ? 1.6 : 2); l.position.set(X(x), 7.3, Z(y)); scene.add(l, l.target); return l; });
if (!LO) { pl(0xffc48a, 26, 17, X(655), 5.6, Z(372)); pl(0xffb070, 16, 13, X(520), 5.8, Z(372)); pl(0xffc48c, 9, 13, X(560), 2.5, Z(437)); pl(0xffc48c, 9, 13, X(668), 2.5, Z(437)); }
// svítidla a řetězy – vidět jen zevnitř
const inside = new THREE.Group(); scene.add(inside);
const lampM = glow(0xfff0d2); if (!LO) lampM.color.multiplyScalar(1.9);
const lamp = new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), lamps = [];
for (let i = 0; i < 13; i++) [316, 408].forEach((y) => lamps.push({ x: X(505 + i * 21), y: 7.5, z: Z(y) }));
[[465, 565], [700, 800]].forEach((r) => { for (let i = 0; i < 5; i++) [482, 516].forEach((y) => lamps.push({ x: X(r[0] + (r[1] - r[0]) * i / 4), y: HS - 0.03, z: Z(y) })); });
for (let i = 0; i < 9; i++) lamps.push({ x: X(520 + i * 27), y: G0 - 0.02, z: Z(430) }); [[506, 340], [506, 385], [742, 340], [742, 385]].forEach((q) => lamps.push({ x: X(q[0]), y: G0 - 0.02, z: Z(q[1]) }));      // svítidla i pod galerií
inst(lamp, lampM, lamps, { recv: false, to: inside });
const bulbs = [];
for (let s = 0; s < 7; s++) for (let i = 0; i <= 34; i++) { const t = i / 34; bulbs.push({ x: X(556 + s * 26), y: 7.1 - 3.4 * t * (1 - t), z: Z(314 + (RAIL_S - 316) * t) }); }
const bulbM = glow(0xffdf9e); if (!LO) bulbM.color.multiplyScalar(2.6);
inst(new THREE.SphereGeometry(0.035, 8, 6), bulbM, bulbs, { recv: false, to: inside });

/* ---------- značky stolů v celkovém pohledu ---------- */
const markM = new THREE.MeshBasicMaterial();
const marks = inst(new THREE.SphereGeometry(0.42, 18, 14), markM, ids.map((id) => ({ x: tables[id].x, y: tables[id].base + 2.05, z: tables[id].z, c: 0xe2bd6a })), { recv: false });
const free = (t) => Math.max(0, t.cap - t.seats.length);
const usable = (t) => t.id !== SOUND && t.cap > 0;

/* ---------- co je z místa vidět ---------- */
const TARGETS = { stage: [], floor: [], screen: [] };
for (let i = 0; i < 5; i++) [PO.x0 + 9, PO.x1 - 5].forEach((x) => TARGETS.stage.push(new THREE.Vector3(X(x), PO.h + 1.4, Z(PO.y0 + 6 + i * 10))));
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) TARGETS.floor.push(new THREE.Vector3(X(564 + i * 17), 1.2, Z(359 + j * 18)));
for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) TARGETS.screen.push(new THREE.Vector3(SCR.x + i * 2.7, SCR.y + j * 1.3, SCR.z + 0.1));
const ray = new THREE.Raycaster();
function seen(eye, kind) {
  const occ = occluders, dir = new THREE.Vector3();
  let n = 0;
  TARGETS[kind].forEach((p) => { dir.subVectors(p, eye); const d = dir.length(); ray.set(eye, dir.normalize()); ray.near = 0.05; ray.far = d - 0.12; if (!ray.intersectObjects(occ, false).length) n++; });
  ray.near = 0; ray.far = Infinity;
  return n / TARGETS[kind].length;
}

/* ---------- kamera ---------- */
const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true; orbit.minDistance = 8; orbit.autoRotate = !LOWQ && !matchMedia("(prefers-reduced-motion: reduce)").matches; orbit.autoRotateSpeed = 0.35; orbit.maxDistance = 85; orbit.maxPolarAngle = 1.4;
const HOME = { p: MOBILE ? new THREE.Vector3(-22, 48, 50) : new THREE.Vector3(-17, 27, 33), t: new THREE.Vector3(0, 0, 1) };
camera.position.copy(HOME.p); orbit.target.copy(HOME.t); orbit.update(); orbit.addEventListener("change", () => { dirty = Math.max(dirty, 2); });
let mode = "over", sel = null, seat = 1, yaw = 0, pitch = 0, fov = 62, flying = null;
const E = new THREE.Euler(0, 0, 0, "YXZ");
const aim = (from, to) => { const d = new THREE.Vector3().subVectors(to, from); return [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
function setMode(m) {
  mode = m; const over = m === "over"; arrive.visible = !over; document.body.classList.toggle("free", m === "free"); avatarShow(m === "free"); if (m !== "free") { canvas.style.filter = ""; barfStop(); if (SHOW.on) showEnd(); }
  scene.fog.density = over || SEL ? 0 : 0.011; hemi.intensity = LO ? 1 : over ? 0.85 : 0.6;
  inside.visible = !over; marks.visible = over; beams.visible = true; ring.visible = over && !!sel && !SEL; if (SEL) { folk.visible = !over; marks.visible = false; renderer.shadowMap.needsUpdate = true; } if (m === "seat") photoShow(); else photoHide();
  slabM.transparent = over; slabM.opacity = over ? 0.35 : 1; slabM.depthWrite = !over; slabM.needsUpdate = true;
  orbit.enabled = over && !flying; hemi.userData.i = hemi.intensity; if (window.__eve) window.__eve();
}
/* chůze */
let walk = null, place = null, cutT = 0; const been = {};
const dv = new THREE.Vector3(), dv2 = new THREE.Vector3(), dq = new THREE.Quaternion(), dm = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
function walkPose(r, e, snap, dt) {
  r.c.getPointAt(e, dv); const L = r.c.getLength();
  r.c.getPointAt(Math.min(1, e + 2.6 / L), dv2);
  if (e > 1 - 5 / L) { const k = Math.min(1, (e - (1 - 5 / L)) * L / 4); if (dv2.distanceTo(dv) < 0.4) dv2.copy(r.look); else dv2.lerp(r.look, k * k * (3 - 2 * k)); }
  dq.setFromRotationMatrix(dm.lookAt(dv, dv2, UP));
  camera.position.copy(dv); if (snap) camera.quaternion.copy(dq); else camera.quaternion.slerp(dq, 1 - Math.exp(-dt * 3.2));
  const f = innerWidth < innerHeight ? 78 : 64; if (Math.abs(camera.fov - f) > 0.05) { camera.fov = f; camera.updateProjectionMatrix(); }
  const near = Math.max(0, Math.min(1, (Z(600) + 8 - dv.z) / 5)); doorL.position.x = -near * 2.2; doorR.position.x = near * 2.2;
}
function walkTo(name, done) {
  const r = ROUTES[name]; flying = null; document.body.classList.remove("flying"); setMode("walk"); place = "walk"; ring.visible = false;
  walkPose(r, 0, true, 0);
  if (still || CALM) { walkPose(r, 1, true, 0); walk = null; done(); dirty = 3; return; }
  walk = { r, t0: performance.now(), last: performance.now(), ms: Math.max(3500, r.c.getLength() / 4.3 * 1000), done };
  document.body.classList.add("walking"); card();
}
function stepWalk(now) {
  const w = walk, k = Math.min(1, (now - w.t0) / w.ms), a = 0.14, e = k < a ? k * k / (2 * a * (1 - a)) : k > 1 - a ? 1 - (1 - k) * (1 - k) / (2 * a * (1 - a)) : (k - a / 2) / (1 - a);
  walkPose(w.r, Math.max(0, Math.min(1, e)), false, Math.min(0.1, (now - w.last) / 1000)); w.last = now;
  camera.position.y += Math.sin(now / 1000 * 9.5) * 0.018 * Math.min(1, 6 * k, 6 * (1 - k));
  if (k === 1) endWalk();
}
function endWalk() { const w = walk; walk = null; document.body.classList.remove("walking"); if (w) w.done(); }
function cut(fn) { clearTimeout(cutT); if (still || CALM) return fn(); $("fade").classList.add("on"); cutT = setTimeout(() => { fn(); $("fade").classList.remove("on"); }, 380); }
function stopWalk() { walk = null; clearTimeout(cutT); $("fade").classList.remove("on"); document.body.classList.remove("walking"); }
const HALLS = [["LS", "Levý sál"], ["VS", "Velký sál"], ["PS", "Pravý sál"], ["G", "Galerie"]];
function arriveIn() { hideGuest(null); seated = false; sel = null; cut(() => walkTo("arr", () => { place = "foyer"; card(); })); }
function enter(h) { hideGuest(null); seated = false; sel = null; const w = () => walkTo(h, () => { been[h] = 1; place = h; card(); }); if (place === "foyer") w(); else cut(w); }
function fly(p, q, f, done, ms) {
  stopWalk(); place = null;
  photoHide();
  if (still) { camera.position.copy(p); camera.quaternion.copy(q); camera.fov = f; camera.updateProjectionMatrix(); flying = null; done(); dirty = 3; return; } const far = camera.position.distanceTo(p), mid = camera.position.clone().lerp(p, 0.62);
  if (far > 9) mid.y = Math.max(mid.y, p.y + Math.min(9, far * 0.28)); else mid.y += 0.35;
  const len = CALM ? 1 : ms || Math.min(3200, 900 + far * 42);
  document.body.classList.toggle("flying", far > 9 && !CALM);
  flying = { mid, len, far, p0: camera.position.clone(), q0: camera.quaternion.clone(), f0: camera.fov, p, q, f, t0: performance.now(), done }; orbit.enabled = false; }
/* PŘELETY v6 */
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches, FOTO = Q.get("foto") === "1";
if (FOTO) document.body.classList.add("foto");
let photos = [], photoOn = true;
const photoFor = () => photos.find((p) => p.stul === sel && p.misto === seat && !!p.stoje === standing);
function photoHide() { $("real").classList.remove("on"); }
function photoShow() {
  const p = photoFor(); if (!p || !photoOn || FOTO) return photoHide();
  const im = $("realImg"); im.onload = () => { if (mode === "seat" && photoFor() === p) $("real").classList.add("on"); };
  im.alt = "Realistická ukázka výhledu, stůl " + p.stul; if (im.getAttribute("src") !== p.soubor) im.src = p.soubor; else im.onload();
}
const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 5, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcf6b, map: beamT, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
ring.rotation.x = PI; ring.visible = false; scene.add(ring);
let standing = Q.get("stoje") === "1";                               // pohled vsedě / ve stoje
const eyeOf = (t, n) => { const p = seatPos(t, n); return new THREE.Vector3(p.x + Math.sin(p.ry) * 0.12, t.base + (standing ? 1.62 : EYE + 0.04), p.z + Math.cos(p.ry) * 0.12); };
let info = null;
function sit(id, n, quick) {
  const t = tables[id]; if (!t || !usable(t)) return;
  sel = id; seat = Math.min(Math.max(1, n), t.cap);
  scene.updateMatrixWorld(true);
  const eye = eyeOf(t, seat), v = { stage: seen(eye, "stage"), floor: seen(eye, "floor"), screen: seen(eye, "screen") };
  info = { v, d: { stage: eye.distanceTo(new THREE.Vector3(X(536), 2, Z(SY))), floor: eye.distanceTo(new THREE.Vector3(X(FX), 1, Z(SY))), screen: eye.distanceTo(new THREE.Vector3(SCR.x, SCR.y, SCR.z)) } };
  let to;
  if (v.stage >= 0.2) to = new THREE.Vector3(X(540), 1.8, Z(SY)); else if (v.floor >= 0.12) to = new THREE.Vector3(X(FX), 1.1, Z(SY));
  else if (t.base) to = v.screen > 0.2 && v.floor < 0.02 && t.x < X(560) ? new THREE.Vector3(X(620), 2.5, Z(370)) : new THREE.Vector3(X(585), 2.2, Z(SY));
  else { const door = DOORS.map((d) => new THREE.Vector3(X((d[0] + d[1]) / 2), 1.4, Z(454))).sort((a, b) => a.distanceTo(eye) - b.distanceTo(eye))[0]; to = door; }
  look(to, eye, quick); hideGuest(id + "#" + seat); card();
}
function look(to, eye, quick) {
  [yaw, pitch] = aim(eye, to); fov = innerWidth < innerHeight ? 74 : 60;
  const q = new THREE.Quaternion().setFromEuler(E.set(pitch, yaw, 0));
  if (quick) { camera.position.copy(eye); camera.quaternion.copy(q); camera.fov = fov; camera.updateProjectionMatrix(); flying = null; setMode("seat"); return; }
  fly(eye, q, fov, () => setMode("seat"));
}
function home() {
  if (SEL) return selBack();
  hideGuest(null); setMode("over");
  const c = camera.clone(); c.position.copy(HOME.p); c.lookAt(HOME.t);
  fly(HOME.p.clone(), c.quaternion.clone(), 45, () => { orbit.target.copy(HOME.t); setMode("over"); orbit.enabled = true; });
  card();
}

/* ---------- VOLNÁ CHŮZE v8 (souřadnice půdorysu, výšky v metrech) ---------- */
/*WALK-A*/
const RAD = 0.22 / S;
// podlahy: [x0, y0, x1, y1, výška]
const FLOORS = [[494, 309, 768, 454, 0], [455, 454, 573, 535, 0], [573, 498, 592, 535, 0], [455, 360, 493, 454, 0], [592, 473, 672, 540, 0], [692, 454, 809, 535, 0], [672, 498, 692, 535, 0], [787, 422, 809, 454, 0],
  [592, 575, 672, 600, GL], [592, 540, 604, 575, GL], [658, 540, 672, 575, GL], [540, 600, 722, 760, GL], [494, 309, 534, 415.5, FG], [727, 309, 768, 415.5, FG], [494, 415.5, 768, 457, FG]];
function floorAt(x, y, h) {
  const c = [];
  if (y >= 315 && y <= 326 && x >= 534 && x <= 565) c.push(FG * (1 - (x - 534) / 31));
  else if (y >= 315 && y <= 326 && x >= 696 && x <= 727) c.push(FG * (x - 696) / 31);
  else {
    if (x >= 604 && x <= 658 && y >= 540 && y <= 575.2) c.push(GL * (y - 540) / 35.2);
    FLOORS.forEach((f) => { if (x >= f[0] && x <= f[2] && y >= f[1] && y <= f[3]) c.push(f[4]); });
  }
  let best = null; c.forEach((v) => { if (Math.abs(v - h) <= 0.5 && (best === null || Math.abs(v - h) < Math.abs(best - h))) best = v; });
  return best;
}
// překážky: [x0, y0, x1, y1, od výšky, do výšky]
const BLOCK = [[494, 453.2, 538, 454.8, 0, HS], [560, 453.2, 573, 454.8, 0, HS], [691, 453.2, 693, 454.8, 0, HS], [729, 453.2, 787, 454.8, 0, HS],
  [591.5, 511, 592.5, 535, 0, HS], [591.5, 497, 592.5, 499, 0, HS], [671.5, 511, 672.5, 535, 0, HS], [671.5, 497, 672.5, 499, 0, HS],
  [592, 599.5, 615, 600.5, GL, 9], [647, 599.5, 672, 600.5, GL, 9], [519, 360, 552, 412, 0, 0.8], [517.5, 327, 518.5, 415, 0, 3], [548.5, 352.5, 553.5, 357.5, 0, 3], [548.5, 413, 553.5, 418, 0, 3],
  [755.4, 319.4, 760, 358.6, 0, 1.1], [764, 320, 768, 358, 0, 2], [763.7, 362, 768, 367, 0, 2], [494, 436, 508, 453, 0, 3], [743, 440, 768, 453, 0, 3]];
[[538, 1], [560, -1], [693, 1], [729, -1]].forEach((d) => BLOCK.push([Math.min(d[0], d[0] + d[1] * 3.2), 454.8, Math.max(d[0], d[0] + d[1] * 3.2), 460.5, 0, 2.6]));
[[497, 495], [532, 497], [767, 495]].forEach((c) => BLOCK.push([c[0] - 1.4, c[1] - 1.4, c[0] + 1.4, c[1] + 1.4, 0, HS]));
[534, 573, 612, 652, 731].forEach((x) => BLOCK.push([x - 1.5, 451, x + 1.5, 454, 0, 3]));
for (let i = 0; i <= 7; i++) { const x = 494 + i * 274 / 7; BLOCK.push([x - 2, 309, x + 2, 313.6, 0, 9]); BLOCK.push([512 + i * 39, 450, 516 + i * 39, 454, FG, 9]); }
Object.keys(tables).forEach((id) => { const t = tables[id], x = t.x / S + 631, y = t.z / S + 422, a = 1.24 / S, b = 0.78 / S; BLOCK.push(t.v ? [x - b, y - a, x + b, y + a, t.base, t.base + 1.2] : [x - a, y - b, x + a, y + b, t.base, t.base + 1.2]); });
// fotokoutky podle plánku: x stěny, střed y, směr do místnosti
const BOOTHS = [{ x: 456, y: 440, d: 1 }, { x: 808, y: 460, d: -1 }];
BOOTHS.forEach((b) => { const r = (a, c, e) => BLOCK.push([Math.min(b.x + b.d * a, b.x + b.d * c), b.y - e, Math.max(b.x + b.d * a, b.x + b.d * c), b.y + e, 0, 2.6]); r(0, 9, 10); r(17.5, 23, 2); });
const CHATS = [[604, 484, 4], [656, 484, 3], [664, 529, 3], [483, 375, 4]];
CHATS.forEach((c) => BLOCK.push(Object.assign([c[0] - 4, c[1] - 4, c[0] + 4, c[1] + 4, 0, 1.8], { chat: 1 })));
/* POHYB v29 */
function canStand(x, y, h, q = RAD, me) {
  const f = floorAt(x, y, h); if (f === null) return null;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (floorAt(x + Math.cos(a) * q, y + Math.sin(a) * q, f) === null) return null; }
  for (const b of BLOCK) {
    if (f > b[5] - 0.1 || f + 1.7 < b[4] || (me && b.chat)) continue;
    const dx = x - Math.max(b[0], Math.min(b[2], x)), dy = y - Math.max(b[1], Math.min(b[3], y));
    if (dx * dx + dy * dy < q * q) return null;
  }
  return f;
}
const PR = 0.17 / S, PPL = [], STAND = [], OUT = [0, 0];   // PR = poloměr hráče, PPL = lidé v pohybu, STAND = lidé na místě
// vytlačí kruh z překážek ven po nejkratší cestě, takže se pohyb svezlе podél hrany
function pushOut(x, y, h, q, me) {
  for (let it = 0; it < 4; it++) {
    let hit = false;
    for (const b of BLOCK) {
      if (h > b[5] - 0.1 || h + 1.7 < b[4] || (me && b.chat)) continue;
      const cx = Math.max(b[0], Math.min(b[2], x)), cy = Math.max(b[1], Math.min(b[3], y)), dx = x - cx, dy = y - cy; let d = dx * dx + dy * dy; if (d >= q * q) continue; hit = true;
      if (d > 1e-9) { d = Math.sqrt(d); x = cx + dx / d * (q + 0.002); y = cy + dy / d * (q + 0.002); }
      else { const l = x - b[0], r = b[2] - x, u = y - b[1], v = b[3] - y, k = Math.min(l, r, u, v); if (k === l) x = b[0] - q; else if (k === r) x = b[2] + q; else if (k === u) y = b[1] - q; else y = b[3] + q; }
    }
    if (!hit) break;
  }
  OUT[0] = x; OUT[1] = y;
}
/*WALK-B*/
const FR = { x: 631, y: 520, h: 0, last: 0, near: null, zone: "", jx: 0, jy: 0, ph: 0, pulse: 0 }, keys = {};
const zoneOf = () => atBar() ? "Bar" : BOOTHS.some((b) => FR.h < 1 && Math.hypot(FR.x - b.x, FR.y - b.y) < 34) ? "Fotokoutek" : FR.y > 600 ? "Před Ideonem" : FR.h < -0.3 ? "Schodiště" : FR.h > 0.3 && FR.h < 3.3 ? "Schody na galerii" : FR.h > 3 ? "Galerie" : FR.x > 592 && FR.x < 672 && FR.y > 470 ? "Foyer" : FR.y < 454 && FR.x > 494 && FR.x < 770 ? "Velký sál" : FR.x < 600 ? "Levý sál" : "Pravý sál";
function startFree(x, y, h, yw) {
  stopWalk(); flying = null; document.body.classList.remove("flying"); hideGuest(null); seated = false; sel = null; ring.visible = false;
  if (x === undefined) { x = camera.position.x / S + 631; y = camera.position.z / S + 422; h = camera.position.y - 1.65; E.setFromQuaternion(camera.quaternion); yaw = E.y; pitch = Math.max(-0.5, Math.min(0.5, E.x)); }
  else { yaw = yw || 0; pitch = 0; }
  h = h > 2.6 ? FG : h < -2 ? GL : Math.abs(h) < 0.8 ? 0 : h;
  let ok = canStand(x, y, h);
  for (let r = 1; ok === null && r < 60; r++) for (let i = 0; i < 24 && ok === null; i++) { const a = i * Math.PI / 12, X1 = x + Math.cos(a) * r, Y1 = y + Math.sin(a) * r, f = canStand(X1, Y1, h); if (f !== null) { x = X1; y = Y1; ok = f; } }
  if (ok === null) { x = 631; y = 520; ok = 0; }
  Object.assign(FR, { x, y, h: ok, last: performance.now(), near: null, zone: "", jx: 0, jy: 0, wx: 0, wy: 0, v: 0, rest: 9, dk: 0, snap: true, dir: yaw + Math.PI, face: yaw + Math.PI });
  Object.keys(keys).forEach((k) => { keys[k] = 0; }); HALLS.forEach((q) => { been[q[0]] = 1; });
  fov = innerWidth < innerHeight ? 78 : 66; camera.fov = fov; camera.updateProjectionMatrix();
  camera.position.set(X(x), ok + EY, Z(y)); setMode("free"); place = "free"; missionShow(); stepFree(performance.now()); card(); dirty = 4;
}
const CAM = { x: 0, z: 0, vx: 0, vz: 0, roll: 0, yaw: 0, shake: 0, on: false }; 
function fillPeople() {
  PPL.length = 0; if (!folk.visible || SHOW.on) return;
  movers.forEach((q) => PPL.push({ x: q.g.position.x / S + 631, y: q.g.position.z / S + 422, h: 0, r: 0.47 / S, m: q }));
  walkers.forEach((w) => PPL.push({ x: w.x, y: w.y, h: w.h, r: 0.19 / S, w }));
}
// strčení: jemné otření, nebo v běhu pořádný náraz, po kterém člověk zavrávorá
function bump(p, nx, ny, run) {
  const k = p.w || p.m || p.f, n = performance.now(); if (!LIDE || n - (k.bt || 0) < (run ? 800 : 500)) return; k.bt = n;
  figs.forEach((f) => { if (p.w ? f.g === p.w.g : p.m ? f.g.parent === p.m.g : f === p.f) { f.push(nx, ny, run ? 3.6 + Math.random() * 1.2 : 0.7); const q = n / 1000; if (run) { f.mad = q + 2.7; f.madk = 1; } else f.att = Math.max(f.att || 0, q + 1.4); } else if (run && f.g === avatars[avaI].g) f.push(-nx, -ny, 1.7); });
  sfx(run ? "telo" : "latka", run ? 1 : 0.6); if (!run) return; if (p.w) { p.w.kx = nx * 2.1; p.w.ky = ny * 2.1; } if (p.m) { p.m.ovx = (p.m.ovx || 0) + nx * 1.5; p.m.ovz = (p.m.ovz || 0) + ny * 1.5; }
  FR.wx *= 0.4; FR.wy *= 0.4; if (!CALM) CAM.shake = 0.9;
}
function tryMove(dx, dy) {
  let x = FR.x + dx, y = FR.y + dy; const run = !!keys.run && FR.v > 2.2;
  const one = (p) => {
    if (Math.abs(p.h - FR.h) > 1) return; const a = x - p.x, b = y - p.y, d = Math.hypot(a, b), q = p.r + PR; if (d >= q || d < 1e-4) return;
    const nx = a / d, ny = b / d, soft = p.w ? 0.55 : p.m ? 0.85 : 1; x += nx * (q - d) * soft; y += ny * (q - d) * soft; if (dx * nx + dy * ny < 0) bump(p, -nx, -ny, run);
    if (p.w && !run) { p.w.kx = -nx * 0.7; p.w.ky = -ny * 0.7; }
  };
  PPL.forEach(one); if (folk.visible && !SHOW.on) { STAND.forEach(one); if (FR.h < 1) CHATS.forEach((c) => { const a = x - c[0], b = y - c[1], d = Math.hypot(a, b), q = 4.4 + PR; if (d < q && d > 1e-4) { x += a / d * (q - d); y += b / d * (q - d); } }); }
  pushOut(x, y, FR.h, PR, true); if (Math.hypot(OUT[0] - x, OUT[1] - y) * S > 0.003) { const n = performance.now(); if (n - (FR.tc || 0) > 500 && FR.v > 0.7) sfx("thud", Math.min(1, FR.v / 3)); FR.tc = n; }
  const f = canStand(OUT[0], OUT[1], FR.h, PR * 0.94, true); if (f === null) return false;
  FR.x = OUT[0]; FR.y = OUT[1]; FR.h = f; return true;
}
function stepFree(now) {
  if (SHOW.on && showStep(now)) return; if (HYB && Q.get("jdi")) keys.f = 1;
  const dt = Math.min(0.25, Math.max(0, (now - FR.last) / 1000)); FR.last = now;
  const turn = (keys.l || 0) - (keys.r || 0); if (turn) { yaw += turn * 1.9 * Math.max(dt, FR.pulse); dirty = Math.max(dirty, 2); }
  // joystick do strany otáčí pohled (jemně u středu, rychleji u kraje), úkrok jen malý
  const jt = Math.abs(FR.jx) > 0.12 ? Math.sign(FR.jx) * Math.pow((Math.abs(FR.jx) - 0.12) / 0.88, 1.5) : 0;
  FR.turn = (FR.turn || 0) + (jt - (FR.turn || 0)) * (1 - Math.exp(-dt * 9));
  if (Math.abs(FR.turn) > 0.004) { yaw -= FR.turn * 1.75 * dt; dirty = Math.max(dirty, 2); }
  let f = (keys.f || 0) - (keys.b || 0) - FR.jy, r = (keys.d || 0) - (keys.a || 0) + FR.jx * 0.3; if (DR.barf > 0) f = r = 0;
  if (DR.lvl > 0.8 && (f || r)) { const q = Math.min(1, DR.lvl / 4.5); r += (Math.sin(now / 610) + 0.6 * Math.sin(now / 370)) * 0.5 * q; yaw += Math.sin(now / 830) * 0.55 * q * dt; }
  /* CHŮZE v34 */
  {
    const n = Math.hypot(f, r), go = n > 0.08; if (n > 1) { f /= n; r /= n; }
    const joy = Math.hypot(FR.jx, FR.jy), vm = keys.run ? 3.8 : 1.75 + 0.85 * Math.max(0, Math.min(1, (joy - 0.6) / 0.4)), tx = go ? (-Math.sin(yaw) * f + Math.cos(yaw) * r) * vm : 0, ty = go ? (-Math.cos(yaw) * f - Math.sin(yaw) * r) * vm : 0;
    const k = still ? 1 : 1 - Math.exp(-dt * (go ? 6.5 : 5.5)); FR.wx = (FR.wx || 0) + (tx - (FR.wx || 0)) * k; FR.wy = (FR.wy || 0) + (ty - (FR.wy || 0)) * k;
    FR.v = Math.hypot(FR.wx, FR.wy); if (!go && FR.v < 0.04) FR.wx = FR.wy = FR.v = 0; if (go) FR.dir = Math.atan2(tx, ty); FR.rest = FR.v > 0.12 ? 0 : (FR.rest || 0) + dt;
    if (FR.v > 0) {
      fillPeople(); const d = Math.max(dt, FR.pulse) / S, dx = FR.wx * d, dy = FR.wy * d, q = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.8));
      for (let i = 0; i < q; i++) if (!tryMove(dx / q, dy / q)) { tryMove(dx / q, 0); tryMove(0, dy / q); }
      FR.ph += dt * Math.PI * 1.667 * (FR.cad || 1); if (Math.floor(FR.ph / Math.PI) !== FR.st) { FR.st = Math.floor(FR.ph / Math.PI); if (FR.v > 0.3 && performance.now() - (FR.ct || 0) > 700) sfx("step", FR.v / 1.75); } dirty = Math.max(dirty, 3);
    }
  }
  if (FR.pulse) { FR.pulse = 0; ["f", "b", "a", "d", "l", "r"].forEach((q) => { if (keys[q + "Up"]) { keys[q] = 0; keys[q + "Up"] = 0; } }); }
  freeCam(dt, FR.v > 0.12);
  const o = Math.max(0, Math.min(1, (Z(600) + 8 - Z(FR.y)) / 5)); doorL.position.x = -o * 2.2; doorR.position.x = o * 2.2; if ((o > 0.1) !== !!FR.door) { FR.door = o > 0.1; if (FR.y > 560) sfx("door"); }
  let near = null, nd = 2.1; ids.forEach((id) => { const t = tables[id]; if (!usable(t) || Math.abs(t.base - FR.h) > 0.6) return; const q = Math.hypot(t.x - X(FR.x), t.z - Z(FR.y)); if (q < nd) { nd = q; near = id; } });
  const z = zoneOf(); if (z === "Bar") near = null; if (z !== FR.zone) flashZone(z);
  drunkStep(dt);
  missionStep(dt); drawMini(now);
  if (near !== FR.near || z !== FR.zone) { FR.near = near; FR.zone = z; card(); }
}
const KEYS = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "a", KeyD: "d", ArrowLeft: "l", ArrowRight: "r", ShiftLeft: "run", ShiftRight: "run", w: "f", s: "b", a: "a", d: "d" };
const keyOf = (e) => KEYS[e.code] || KEYS[e.key];
addEventListener("keydown", (e) => { if (mode !== "free" || flying || /SELECT|INPUT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; if (e.key === "Escape") return home();
  if (!e.repeat) { const c = e.code || "Key" + e.key.toUpperCase(); if (c === "KeyV") return setView(); if (c === "KeyC") return nextAvatar(); if (c === "KeyM") return nextSong(); if (c === "KeyB" && FR.zone === "Bar") return drink(); if (c === "KeyG") return barf(); if (c === "KeyE" && FR.near) { missionSit(); return go(FR.near, firstFree(tables[FR.near])); } }
  const k = keyOf(e); if (!k) return; e.preventDefault(); if (!e.repeat) { FR.pulse = still || HYB ? 0.12 : 0; keys[k + "Up"] = 0; } keys[k] = 1; });
addEventListener("keyup", (e) => { const k = keyOf(e); if (!k) return; if (FR.pulse && k !== "run") keys[k + "Up"] = 1; else keys[k] = 0; });
addEventListener("blur", () => Object.keys(keys).forEach((k) => { keys[k] = 0; }));
(() => {
  const j = $("joy"), b = j.firstElementChild; let id = null;
  const mv = (e) => { const r = j.getBoundingClientRect(), R0 = r.width / 2; let x = (e.clientX - r.left - R0) / (R0 * 0.75), y = (e.clientY - r.top - R0) / (R0 * 0.75); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } FR.jx = x; FR.jy = y; b.style.transform = "translate(" + x * R0 * 0.55 + "px," + y * R0 * 0.55 + "px)"; };
  const end = (e) => { if (e.pointerId !== id) return; id = null; FR.jx = FR.jy = 0; b.style.transform = ""; };
  j.addEventListener("pointerdown", (e) => { if (id !== null) return; id = e.pointerId; j.setPointerCapture(id); mv(e); e.preventDefault(); });
  j.addEventListener("pointermove", (e) => { if (e.pointerId === id) mv(e); });
  j.addEventListener("pointerup", end); j.addEventListener("pointercancel", end);
})();

/* ---------- OVLÁDÁNÍ v20 ---------- */
const IC = (() => { const i = (d) => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; return {
  eye: i('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'), user: i('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c.8-4 3.8-6 7.500-6s6.700 2 7.500 6"/>'),
  map: i('<path d="M3.500 6.500 9 4l6 2.500L20.500 4v13.500L15 20l-6-2.500L3.500 20Z"/><path d="M9 4v13.500M15 6.500V20"/>'), star: i('<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8Z"/>'),
  note: i('<path d="M9 18V5.500l10.500-2V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17" cy="16" r="2.500"/>'), mute: i('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM16 9.500l5 5M21 9.500l-5 5"/>'), people: i('<circle cx="9" cy="8.500" r="3.200"/><path d="M2.800 19.500c.6-3.500 3-5.200 6.200-5.200s5.600 1.700 6.200 5.200M15.500 5.700a3.200 3.200 0 0 1 0 5.600M18 14.800c1.800.8 2.900 2.400 3.200 4.700"/>'),
  left: i('<path d="m14.500 5.500-6.500 6.500 6.500 6.500"/>'), right: i('<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>'), drop: i('<path d="M12 3.500s6 6.300 6 10.700a6 6 0 0 1-12 0C6 9.800 12 3.500 12 3.500Z"/>') }; })();
const tool = (a, ic, t) => '<button class="tool" data-a="' + a + '">' + IC[ic] + "<span>" + t + "</span></button>";

/* ---------- panel ---------- */
let dataState = "load";
const word = (k) => k >= 0.7 ? ["ok", "vidíš dobře"] : k >= 0.2 ? ["mid", "vidíš jen část"] : ["no", "nevidíš"];
const freeTxt = (t) => dataState !== "ok" ? (dataState === "load" ? "Načítám obsazenost…" : "Obsazenost se nepodařilo načíst.") : free(t) ? "Volných míst: " + free(t) + " z " + t.cap : "Stůl je plný";
function card() {
  dirty = 3; if (SEL) return sheet(); if (SHOW.on) return showCard();
  const c = $("card"), t = sel && tables[sel];
  if (place === "free") {
    const n = FR.near && tables[FR.near];
    c.innerHTML = "<h2>" + (n ? "Stůl " + FR.near : FR.zone) + "</h2><p>" + (n ? freeTxt(n) : FR.zone === "Bar" ? barTxt() : MOBILE ? "Kolečkem jdeš a zatáčíš, tažením po obrazu se rozhlížíš." : "<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> chůze, <kbd>Shift</kbd> běh, myší se rozhlížíš") + '</p><div class="rowb acts1">' +
      (n ? '<button class="btn main" data-a="sitnear">Sednout si</button>' : FR.zone === "Bar" ? '<button class="btn main" data-a="drink">Dát si drink</button><button class="btn" data-a="water">Voda</button>' : "") + (DR.lvl >= 2.5 ? '<button class="btn" data-a="barf">Vyblít se</button>' : "") + '</div><div class="tools">' + tool("view", "eye", tpv ? "Z očí" : "Zezadu") + tool("ava", "user", "Postava") + tool("plan", "map", "Plánek") + tool("show", "star", "Večer") + "</div>";
    return;
  }
  if (place) {
    const hb = HALLS.filter((h) => h[0] !== place).map((h) => '<button class="btn" data-a="hall" data-h="' + h[0] + '">' + h[1] + "</button>").join("");
    if (place === "walk") c.innerHTML = '<div class="rowb"><button class="btn" data-a="skip">Přeskočit chůzi</button></div>';
    else if (place === "foyer") c.innerHTML = '<h2>Vítej v Ideonu</h2><p>Jsi ve foyer. Kam půjdeš?</p><div class="rowb two">' + hb + '</div><div class="rowb" style="margin-top:8px"><button class="btn main" data-a="free">Chodit volně</button><button class="btn main" data-a="show">Hrát jako maturant</button><button class="btn" data-a="plan">Plánek stolů</button></div>';
    else c.innerHTML = "<h2>" + HALLS.find((h) => h[0] === place)[1] + '</h2><p>Takhle to uvidíš, až vejdeš.</p><div class="rowb" style="margin-top:12px"><button class="btn main" data-a="free">Chodit volně</button><button class="btn" data-a="here">Sednout si</button></div><div class="rowb" style="margin-top:8px"><button class="btn" data-a="foyer">Zpět do foyer</button><button class="btn" data-a="plan">Plánek stolů</button></div>';
    return;
  }
  if (!t) {
    c.innerHTML = "<h2>Vyber si stůl</h2><p>Klepni na kuličku nad stolem nebo ho najdi v seznamu nahoře. Zlatá = je tam volno, šedá = plno.</p>" +
      '<div class="rowb" style="margin-top:12px"><button class="btn main" data-a="arrive">Projít se Ideonem</button><button class="btn" data-a="show">Hrát jako maturant</button></div>' +
      (photos.length ? '<div class="rowb" style="margin-top:12px">' + photos.map((p, i) => '<button class="btn" data-a="demo" data-i="' + i + '">' + p.nazev + "</button>").join("") + "</div>" : "");
    $("pick").value = ""; return;
  }
  $("pick").value = sel;
  const half = Math.ceil(t.cap / 2), b = (n) => { const f = t.seats.indexOf(n) !== -1; return '<button data-seat="' + n + '" class="' + (f ? "full " : "") + (inSeat() && n === seat ? "cur" : "") + '" aria-label="Místo ' + n + (f ? ", obsazené" : ", volné") + '">' + n + "</button>"; };
  const row = (a, z) => { let s = ""; for (let n = a; n <= z; n++) s += b(n); return s; };
  let h = "<h2>Stůl " + sel + "</h2><p>" + t.hall + ". " + freeTxt(t) + "</p>";
  if (inSeat() && info) {
    const li = (n, k) => { const w = word(info.v[k]); return "<li><span>" + n + ", asi " + Math.round(info.d[k]) + ' m</span><b class="' + w[0] + '">' + w[1] + "</b></li>"; };
    h += '<ul class="see">' + li("Pódium", "stage") + li("Parket", "floor") + li("Plátno", "screen") + "</ul>" +
      '<div class="rowb"><button class="btn" data-a="prev" aria-label="Předchozí místo">' + IC.left + '</button><button class="btn" style="flex:3" data-a="none" disabled>Místo ' + seat + (t.seats.indexOf(seat) !== -1 ? " (obsazené)" : "") + '</button><button class="btn" data-a="next" aria-label="Další místo">' + IC.right + '</button></div>' +
      (photoFor() ? '<div class="rowb" style="margin-top:8px"><button class="btn" data-a="real">' + (photoOn ? "Rozhlédnout se ve 3D" : "Realistický obrázek") + "</button></div>" : "") +
      '<div class="rowb" style="margin-top:8px"><button class="btn" data-a="stand">' + (standing ? "Sednout si" : "Postavit se") + '</button><button class="btn" data-a="free">Jít dál</button><button class="btn main" data-a="home">Celý sál</button></div>';
  } else {
    h += '<div class="seats">' + row(1, half) + '<div class="t">stůl</div>' + row(half + 1, t.cap) + '</div><div class="rowb"><button class="btn main" data-a="go">Podívat se odsud</button></div>';
  }
  c.innerHTML = h;
}
let seated = false;
const inSeat = () => seated;
const go = (id, n, quick) => {
  if (SEL) { Object.assign(SL, { view: "seat", id, hall: id.split(" ")[0], note: false }); cutPlane.constant = 100; folk.visible = true; }
  const h = id.split(" ")[0], first = !seated && !been[h] && !quick && !still && !CALM; seated = true;
  if (!first) return sit(id, n, quick);
  sel = id; seat = n; been[h] = 1;
  const w = () => walkTo(h, () => sit(id, n)); if (place === "foyer") w(); else cut(w);
};
function choose(id) { const t = tables[id]; if (!t || !usable(t)) return; if (seated) { go(id, firstFree(t)); return; }
  sel = id; if (mode !== "over") setMode("over"); place = null; card(); orbit.autoRotate = false;
  const c = new THREE.Vector3(t.x, t.base + 0.8, t.z), cam = camera.clone(); ring.position.set(t.x, t.base + 2.5, t.z); ring.visible = true;
  cam.position.set(t.x - 5.5, t.base + 9, t.z + 10.5); cam.lookAt(c);
  fly(cam.position.clone(), cam.quaternion.clone(), 45, () => { orbit.target.copy(c); setMode("over"); orbit.enabled = true; }, 1500); }
const firstFree = (t) => { for (let n = 1; n <= t.cap; n++) if (t.seats.indexOf(n) === -1) return n; return 1; };
$("card").addEventListener("click", (e) => {
  const s = e.target.closest("[data-seat]"), a = e.target.closest("[data-a]");
  if (s) return go(sel, +s.dataset.seat);
  if (!a) return;
  const t = tables[sel];
  if (a.dataset.a === "go") go(sel, firstFree(t));
  if (a.dataset.a === "skip") { if (walk) { walkPose(walk.r, 1, true, 0); endWalk(); } return; }
  if (a.dataset.a === "arrive") return arriveIn();
  if (a.dataset.a === "drink") return drink();
  if (a.dataset.a === "water") return water();
  if (a.dataset.a === "barf") return barf();
  if (a.dataset.a === "show") return startShow(0);
  if (a.dataset.a.indexOf("sh-") === 0) return showAct(a.dataset.a.slice(3));
  if (a.dataset.a === "view") return setView();
  if (a.dataset.a === "ava") return nextAvatar();
  if (a.dataset.a === "free") { standing = false; return startFree(); }
  if (a.dataset.a === "sitnear") { const id = FR.near; if (id) missionSit(); if (id) go(id, firstFree(tables[id])); return; }
  if (a.dataset.a === "hall") return enter(a.dataset.h);
  if (a.dataset.a === "plan") { seated = false; sel = null; return home(); }
  if (a.dataset.a === "foyer") return cut(() => { const r = ROUTES.arr; setMode("walk"); walkPose(r, 1, true, 0); place = "foyer"; card(); });
  if (a.dataset.a === "here") { const l = ids.filter((i) => i.split(" ")[0] === place && usable(tables[i])), id = l.find((i) => free(tables[i])) || l[0]; return go(id, firstFree(tables[id])); }
  if (a.dataset.a === "real") { photoOn = !photoOn; if (photoOn) photoShow(); else photoHide(); card(); return; }
  if (a.dataset.a === "demo") { const p = photos[+a.dataset.i]; standing = !!p.stoje; photoOn = true; go(p.stul, p.misto); return; }
  if (a.dataset.a === "stand") { standing = !standing; go(sel, seat); }
  if (a.dataset.a === "home") { seated = false; home(); }
  if (a.dataset.a === "next") go(sel, seat % t.cap + 1);
  if (a.dataset.a === "prev") go(sel, (seat + t.cap - 2) % t.cap + 1);
});
$("pick").addEventListener("change", (e) => { if (e.target.value) choose(e.target.value); });
function fillPick() {
  const by = {}; ids.filter((i) => usable(tables[i])).forEach((i) => (by[tables[i].hall] = by[tables[i].hall] || []).push(i));
  $("pick").innerHTML = '<option value="">Vyber stůl</option>' + Object.keys(by).map((h) => '<optgroup label="' + h + '">' + by[h].sort((a, b) => +a.split(" ")[1] - +b.split(" ")[1]).map((i) => '<option value="' + i + '">' + i + (dataState === "ok" ? free(tables[i]) ? " (volno " + free(tables[i]) + ")" : " (plno)" : "") + "</option>").join("") + "</optgroup>").join("");
  if (sel) $("pick").value = sel;
}
const toggle = (b, on) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); };
$("bPeople").addEventListener("click", () => { dirty = 3; folk.visible = !folk.visible; toggle($("bPeople"), folk.visible); renderer.shadowMap.needsUpdate = true; });

/* ---------- myš, prst, klávesy ---------- */
const ptr = new Map(); let down = null, pinch = 0;
canvas.addEventListener("pointerdown", (e) => { orbit.autoRotate = false; ptr.set(e.pointerId, [e.clientX, e.clientY]); down = ptr.size === 1 ? [e.clientX, e.clientY] : null; if (mode === "seat" || mode === "free") canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => {
  const o = ptr.get(e.pointerId); if (!o) return; dirty = 2;
  if ((mode === "seat" || mode === "free") && !flying) {
    if (ptr.size === 1) { const k = fov / innerHeight * Math.PI / 180; yaw += (e.clientX - o[0]) * k; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - o[1]) * k)); }
    else { ptr.set(e.pointerId, [e.clientX, e.clientY]); const a = [...ptr.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch) zoom((pinch - d) * 0.12); pinch = d; }
  }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = (e) => {
  ptr.delete(e.pointerId); pinch = 0;
  if (e.type === "pointerup" && down && mode === "over" && !flying && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) {
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
    const h = SEL ? null : ray.intersectObjects([marks, clothMesh], false)[0]; if (h) choose(ids[h.instanceId]);
  }
  down = null;
};
canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
const zoom = (d) => { fov = Math.max(22, Math.min(80, fov + d)); dirty = 12; };
canvas.addEventListener("wheel", (e) => { if (mode === "seat") { e.preventDefault(); zoom(e.deltaY * 0.03); } }, { passive: false });
addEventListener("keydown", (e) => { if (!seated || /SELECT|INPUT/.test(e.target.tagName)) return; const c = tables[sel].cap; if (e.key === "ArrowRight") go(sel, seat % c + 1); if (e.key === "ArrowLeft") go(sel, (seat + c - 2) % c + 1); if (e.key === "Escape") { seated = false; home(); } });

/* ---------- ŽIVÝ SÁL v9: lidé, co sami chodí ---------- */
/*CROWD-A*/
// kam se chodí: [x, y, výška, kam se tam koukají x, y]
const POI = [[751, 330, 0, 764, 330], [751, 348, 0, 764, 348], [488, 440, 0, 460, 440], [788, 480, 0, 803, 460], [631, 512, 0, 631, 490], [556, 505, 0, 549, 454], [716, 505, 0, 711, 454],
  [585, 426, 0, 560, 386], [630, 386, 0, 590, 386], [627, 326, 0, 590, 386], [508, 350, FG, 600, 386], [631, 421, FG, 590, 386], [752, 375, FG, 600, 386]];
const NAV = (() => {
  const st = 2, nodes = [], idx = new Map(), D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], key = (x, y, h) => x + "," + y + "," + Math.round(h);
  const put = (x, y, h) => { const k = key(x, y, h); if (!idx.has(k)) { idx.set(k, nodes.length); nodes.push({ x, y, h, n: [] }); } return idx.get(k); };
  put(631, 520, 0);
  for (let i = 0; i < nodes.length; i++) { const a = nodes[i]; D8.forEach((d) => {
    const x = a.x + d[0] * st, y = a.y + d[1] * st; if (y > 535 || (a.h < 1 && x > 554 && x < 626 && y > 349 && y < 423)) return;      // na parket mezi tanečníky nelezou
    const h = canStand(x, y, a.h); if (h !== null && (!d[0] || !d[1] || (canStand(a.x + d[0] * st, a.y, a.h) !== null && canStand(a.x, a.y + d[1] * st, a.h) !== null))) a.n.push(put(x, y, h));
  }); }
  const near = (p) => { let b = 0, bd = 1e9; nodes.forEach((n, i) => { if (Math.abs(n.h - p[2]) > 0.4) return; const q = Math.hypot(n.x - p[0], n.y - p[1]); if (q < bd) { bd = q; b = i; } }); return [b, bd]; };
  const fields = [];
  const field = (p) => { if (!fields[p]) { const f = new Int32Array(nodes.length).fill(1e6), q = [near(POI[p])[0]]; f[q[0]] = 0; for (let i = 0; i < q.length; i++) nodes[q[i]].n.forEach((m) => { if (f[m] === 1e6) { f[m] = f[q[i]] + 1; q.push(m); } }); fields[p] = f; } return fields[p]; };
  return { nodes, near, field };
})();
const rnd = (a, b) => a + Math.random() * (b - a);
function newWalker(i) { const n = NAV.near(POI[i % POI.length])[0], q = NAV.nodes[n]; return { x: q.x, y: q.y, h: q.h, node: n, poi: Math.floor(Math.random() * POI.length), stop: Math.floor(rnd(0, 5)), wait: 0, look: null, tgt: null, sp: rnd(0.85, 1.3), ry: 0, ph: rnd(0, 6), v: 0, block: 0 }; }
function clear(x0, y0, h, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.8); for (let i = 1; i <= n; i++) { h = canStand(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, h); if (h === null) return false; } return true; }
const clamp1 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
function stepWalker(w, dt, me) {
  if (w.vx === undefined) Object.assign(w, { vx: 0, vy: 0, kx: 0, ky: 0, st: 0, sc: 0, got: 0 }); if (dt <= 0) return;
  let gx = 0, gy = 0, lx = 0, ly = 0, idle = w.wait > 0;
  if (idle) { w.wait -= dt; if (w.look) { lx = w.look[0] - w.x; ly = w.look[1] - w.y; } if (w.wait <= 0) w.node = NAV.near([w.x, w.y, w.h])[0]; }
  else {
    if (w.tgt === null) {
      const f = NAV.field(w.poi);
      if (f[w.node] <= w.stop) { w.look = [POI[w.poi][3], POI[w.poi][4]]; w.wait = rnd(4, 15); w.sc = 0; w.got++; let p = w.poi; while (p === w.poi) p = Math.floor(Math.random() * POI.length); w.poi = p; w.stop = Math.floor(rnd(0, 5)); return; }
      let c = w.node, best = null;
      for (let i = 0; i < 9 && f[c] > w.stop; i++) { const o = NAV.nodes[c].n.filter((q) => f[q] < f[c]); if (!o.length) break; c = o[Math.floor(Math.random() * o.length)]; if (best === null || clear(w.x, w.y, w.h, NAV.nodes[c].x, NAV.nodes[c].y)) best = c; else break; }
      if (best === null) { w.poi = Math.floor(Math.random() * POI.length); return; } w.tgt = best;
    }
    const t = NAV.nodes[w.tgt], dx = t.x - w.x, dy = t.y - w.y, d = Math.hypot(dx, dy); if (d > 1e-4) { gx = dx / d; gy = dy / d; }
    if (d * S < 0.28) { w.node = w.tgt; w.tgt = null; }
  }
  // síly: odstup od lidí, vyhnutí doprava nebo doleva, odstup od stolů a zdí
  let sx = 0, sy = 0, slow = 1;
  if (me && !idle && Math.abs(me[2] - w.h) < 1) {
    const a = me[0] - w.x, b = me[1] - w.y, l = Math.hypot(a, b) || 1e-4, d = l * S, ahead = (a * gx + b * gy) / l;
    if (!w.bs && d < 1.35 && ahead > 0.75 && !(me[3] > 0.5)) { w.bs = 1; w.bt = rnd(0.6, 1.2); const c = gy * a - gx * b; w.sd = Math.abs(c) / l < 0.08 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(c); const ok = (q) => canStand(w.x - gy * q * 0.7 / S, w.y + gx * q * 0.7 / S, w.h) !== null; if (!ok(w.sd) && ok(-w.sd)) w.sd = -w.sd; }
    if (w.bs) { w.bt -= dt; if (d > 1.9 || ahead < -0.1) w.bs = 0; else if (w.bs === 1) { slow = d < 0.9 ? 0.02 : 0.2; w.st = 0; if (w.bt < 0) { w.bs = 2; w.bt = 3; } } else { const k = clamp1(1.9 - d); sx += -gy * w.sd * 1.25 * k; sy += gx * w.sd * 1.25 * k; if (w.bt < 0) w.bs = 0; } }
  } else w.bs = 0;
  const soc = (p, range, str) => {
    if (p.w === w || Math.abs(p.h - w.h) > 1) return; const a = w.x - p.x, b = w.y - p.y, l = Math.hypot(a, b) || 1e-4, d = (l - p.r) * S; if (d > range) return;
    const k = clamp1(1 - d / range), nx = a / l, ny = b / l, front = -(nx * gx + ny * gy); sx += nx * k * k * str; sy += ny * k * k * str;
    if (!idle && front > 0.25) { const c = gx * ny - gy * nx, side = Math.abs(c) < 0.08 ? 1 : Math.sign(c); sx += -gy * side * k * front * str * 0.9; sy += gx * side * k * front * str * 0.9; slow = Math.min(slow, 1 - 0.55 * k * front); }
  };
  for (const p of PPL) soc(p, idle ? 0.35 : 0.8, idle ? 0.5 : 1.1); if (me) soc({ x: me[0], y: me[1], h: me[2], r: PR }, idle ? 0.65 : 1.15, idle ? 1.5 : 1.7);
  if (!idle) for (const b of BLOCK) { if (w.h > b[5] - 0.1 || w.h + 1.7 < b[4]) continue; const a = w.x - Math.max(b[0], Math.min(b[2], w.x)), c = w.y - Math.max(b[1], Math.min(b[3], w.y)); if (Math.abs(a) > 3.2 || Math.abs(c) > 3.2) continue; const l = Math.hypot(a, c), d = l * S; if (d > 0.46 || l < 1e-4) continue; const k = 1 - d / 0.46; sx += a / l * k * 0.75; sy += c / l * k * 0.75; }
  let ux = gx * w.sp * slow + sx, uy = gy * w.sp * slow + sy; const ul = Math.hypot(ux, uy), um = idle ? 0.8 : w.sp * 1.25; if (ul > um) { ux *= um / ul; uy *= um / ul; } if (idle && ul < 0.1) ux = uy = 0;
  const e = 1 - Math.exp(-dt * 5.5); w.vx += (ux - w.vx) * e; w.vy += (uy - w.vy) * e; const kd = Math.exp(-dt * 3.6); w.kx *= kd; w.ky *= kd;
  const ox = w.x, oy = w.y, mx = (w.vx + w.kx) * dt / S, my = (w.vy + w.ky) * dt / S, q = RAD * 0.85;
  for (const [a, b] of [[mx, my], [mx, 0], [0, my]]) { pushOut(ox + a, oy + b, w.h, q); const f = canStand(OUT[0], OUT[1], w.h, q * 0.94); if (f !== null) { w.x = OUT[0]; w.y = OUT[1]; w.h = f; break; } }
  const act = Math.hypot(w.x - ox, w.y - oy) * S / dt; w.v += (Math.min(act, 2.4) - w.v) * (1 - Math.exp(-dt * 9)); if (w.v < 0.03) w.v = 0;
  if (!idle && act < w.sp * 0.25) { w.st += dt; if (w.st > 1.3) { w.st = 0; w.node = NAV.near([w.x, w.y, w.h])[0]; w.tgt = null; if (++w.sc > 2) { w.sc = 0; w.poi = Math.floor(Math.random() * POI.length); } } } else w.st = Math.max(0, w.st - dt);
  if (!idle && Math.hypot(w.vx, w.vy) > 0.2) { lx = w.vx; ly = w.vy; }
  if (lx || ly) { let a = Math.atan2(lx, ly) - w.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); w.ry += a * Math.min(1, dt * (idle ? 3.5 : 5.5)); }
}
/*CROWD-B*/
/* POSTAVY v11 */
const torsoG = (() => { const g = new THREE.LatheGeometry([[0.001, 0.8], [0.165, 0.81], [0.17, 0.92], [0.155, 1.05], [0.185, 1.24], [0.195, 1.35], [0.16, 1.43], [0.07, 1.48], [0.05, 1.5]].map((q) => new THREE.Vector2(q[0], q[1])), 20); g.scale(1.08, 1, 0.66); return g; })(),
  handG = new THREE.SphereGeometry(0.045, 8, 6).scale(0.85, 1.25, 0.7).translate(0, -0.53, 0), shoeG = new THREE.BoxGeometry(0.095, 0.075, 0.25).translate(0, -0.83, 0.045), shoeM = STD({ color: 0x0b0b0d, roughness: 0.3 }),
  limbs = (o, sk) => { o.arms.forEach((a) => a.add(new THREE.Mesh(handG, sk))); o.legs.forEach((l) => l.add(new THREE.Mesh(shoeG, shoeM))); }, legG = cap(0.075, 0.68, 0, -0.42, 0), limbG = cap(0.045, 0.45, 0, -0.25, 0);
const walkers = Array.from({ length: LO ? 14 : 34 }, (_, i) => {
  const w = newWalker(i), lady = R() < 0.5, g = new THREE.Group(), cm = solid(pick(lady ? DRESS : SUIT), lady ? silkMat : clothMat), sk = solid(pick(SKIN), skinMat), hair = new THREE.Mesh(lady ? hairLong : hairShort, solid(pick(HAIR), hairMat));
  hair.position.y = 1.675; g.add(new THREE.Mesh(lady ? gownG : torsoG, cm), new THREE.Mesh(stSkin, sk), hair, new THREE.Mesh(stEyes, eyeM));
  const joint = (geo, m, x, y) => { const j = new THREE.Mesh(geo, m); j.position.set(x, y, 0); g.add(j); return j; };
  w.arms = [joint(limbG, lady ? sk : cm, -0.225, 1.39), joint(limbG, lady ? sk : cm, 0.225, 1.39)]; w.arms[0].rotation.z = -0.1; w.arms[1].rotation.z = 0.1;
  w.legs = lady ? [] : [joint(legG, cm, -0.09, 0.87), joint(legG, cm, 0.09, 0.87)];
  limbs(w, sk); if (i % 4 === 0) g.add(sash(lady));
  g.scale.setScalar(lady ? 0.97 : 1.05); folk.add(g); w.g = g; w.lady = lady; return w;
});
function poseCrowd(dt) {
  walkers.forEach((w) => {
    w.ph += dt * w.v * 5.2; const k = w.v ? Math.sin(w.ph) : 0;
    w.arms[0].rotation.x = k * 0.5; w.arms[1].rotation.x = -k * 0.5; if (w.legs[0]) { w.legs[0].rotation.x = -k * 0.45; w.legs[1].rotation.x = k * 0.45; }
    w.hh = w.hh === undefined || dt <= 0 ? w.h : w.hh + (w.h - w.hh) * (1 - Math.exp(-dt * 11)); w.g.position.set(X(w.x), w.hh + (LIDE ? 0 : Math.abs(k) * 0.02), Z(w.y)); w.g.rotation.set(0, w.ry, w.lady && !LIDE ? k * 0.03 : 0);
    w.g.visible = mode === "over" || w.g.position.distanceTo(dv.set(camera.position.x, w.h, camera.position.z)) > 0.6 || Math.abs(camera.position.y - w.h) > 2.5;
  });
}
function stepCrowd(dt) { const me = mode === "free" && !SHOW.on ? [FR.x, FR.y, FR.h, FR.v || 0] : null; fillPeople();
  movers.forEach((q) => { if (q.ox === undefined) { q.ox = q.oz = 0; q.ovx = q.ovz = q.ovx || 0; } let ax = -q.ox * 13 - q.ovx * 4.6, az = -q.oz * 13 - q.ovz * 4.6; if (me && me[2] < 1) { const a = q.g.position.x - X(me[0]), b = q.g.position.z - Z(me[1]), l = Math.hypot(a, b) || 1e-4; if (l < 1.25) { ax += a / l * (1.25 - l) * 13; az += b / l * (1.25 - l) * 13; } } q.ovx += ax * dt; q.ovz += az * dt; q.ox += q.ovx * dt; q.oz += q.ovz * dt; }); walkers.forEach((w) => stepWalker(w, dt, me)); poseCrowd(dt); }
for (let i = 0; i < 300 + (+Q.get("ozivit") || 0) * 10; i++) { if (i % 2 === 0) { PPL.length = 0; walkers.forEach((w) => PPL.push({ x: w.x, y: w.y, h: w.h, r: 0.19 / S, w })); } walkers.forEach((w) => stepWalker(w, 0.1, null)); }
poseCrowd(0);

/* skupinky, co si povídají */
const talkers = [];
CHATS.forEach((c) => { for (let i = 0; i < c[2]; i++) { const a = i / c[2] * Math.PI * 2 + 0.4, p = person(i % 2 === 0, false); p.position.set(X(c[0]) + Math.cos(a) * 0.52, 0, Z(c[1]) + Math.sin(a) * 0.52); p.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); folk.add(p); talkers.push(p); } });

/* fotokoutky: pozadí, softboxy, pózující parta, fotograf a blesk */
const flashes = [];
const boothT = canvasTex(1024, 768, (g) => {
  const l = g.createRadialGradient(512, 340, 60, 512, 384, 700); l.addColorStop(0, "#4a3510"); l.addColorStop(0.6, "#1c1408"); l.addColorStop(1, "#0b0805"); g.fillStyle = l; g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(255," + (190 + R() * 50 | 0) + ",110," + (0.15 + R() * 0.6) + ")"; g.beginPath(); g.arc(R() * 1024, R() * 768, 1 + R() * 3.5, 0, 7); g.fill(); }
  g.strokeStyle = "#e2bd6a"; g.lineWidth = 10; g.strokeRect(26, 26, 972, 716);
  g.textAlign = "center"; g.fillStyle = "#f0cf86"; g.font = "700 74px Cinzel, Georgia, serif"; g.fillText("BACK TO THE FUTURE", 512, 135); g.font = "600 40px Cinzel, Georgia, serif"; g.fillText("Maturitní ples 4. F a 4. H", 512, 200);
});
BOOTHS.forEach((b, k) => {
  const at2 = (a, e = 0) => [X(b.x + b.d * a), Z(b.y) + e], [bx0, bz0] = at2(0.7), face = b.d * Math.PI / 2;
  plane(3.4, 2.55, new THREE.MeshBasicMaterial({ map: boothT }), bx0, 1.3, bz0, face, { recv: false });
  box(0.05, 2.7, 3.55, mat(0x1a140a, 0.6), bx0 - b.d * 0.05, 1.33, bz0, {});
  slab(b.x + b.d * 0.5, b.y - 11, b.x + b.d * 11, b.y + 11, 0, 0.015, mat(0x5e1420, 0.95));
  for (let i = 0; i < 4; i++) { const p = person(i % 2 === 1, i === 0 || i === 3), q = at2(5 + (i % 3 ? 0 : 0.8), (i - 1.5) * 0.52); p.position.set(q[0], 0.015, q[1]); p.rotation.y = face + (1.5 - i) * 0.16 * b.d; folk.add(p); talkers.push(p); if (i % 3 === 0) p.add(sash(i % 2 === 1)); }
  [-1.75, 1.75].forEach((e) => { const q = at2(13, e); cyl(0.02, 0.02, 1.9, steel, q[0], 0.95, q[1], 6); const m = box(0.12, 0.62, 0.62, glow(0xfff4dc), q[0], 2.05, q[1], { recv: false }); m.rotation.y = e * b.d * 0.3; });
  const c = at2(18.5), f = at2(21.8); [0, 2.1, 4.2].forEach((a) => { const l = cyl(0.012, 0.012, 1.45, steel, c[0] + Math.cos(a) * 0.14, 0.72, c[1] + Math.sin(a) * 0.14, 5); l.rotation.set(-Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2); });
  box(0.12, 0.12, 0.18, black, c[0], 1.52, c[1], {}); const o = cyl(0.045, 0.05, 0.13, black, c[0] - b.d * 0.11, 1.52, c[1], 12); o.rotation.z = Math.PI / 2;
  const ph = person(false, true); ph.position.set(f[0], 0, f[1]); ph.rotation.y = -face; folk.add(ph);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })); fl.position.set(c[0] - b.d * 0.06, 1.72, c[1]); fl.visible = false; scene.add(fl);
  const li = LO ? null : new THREE.PointLight(0xffffff, 0, 7, 1.4); if (li) { li.position.set(c[0] - b.d * 0.5, 1.8, c[1]); scene.add(li); }
  flashes.push({ fl, li, ph: k * 3.3 });
});

/* ---------- HERNÍ STYL v10: postava, kamera zezadu, minimapa, mise, venek ---------- */
let tpv = Q.get("oci") !== "1", avaI = 0;
const blobG = new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2), blobM = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false });
const blob = (g) => { const b = new THREE.Mesh(blobG, blobM); b.position.y = 0.035; g.add(b); };
walkers.forEach((w) => blob(w.g));
const avatars = [[0xe9e4d8, 0, 0x1b130d, 0xe9bd9c], [0xd01f5b, 1, 0x3a2416, 0xf0cdb2], [0x17335f, 0, 0x6a4526, 0xd9a582], [0x0f7f7a, 1, 0xa67c48, 0xe9bd9c]].map(([c, lady, hc, sc]) => {
  const g = new THREE.Group(), cm = solid(c, lady ? silkMat : clothMat), dark = solid(0x15171d, clothMat), sk = solid(sc, skinMat), hair = new THREE.Mesh(lady ? hairLong : hairShort, solid(hc, hairMat));
  hair.position.y = 1.675; g.add(new THREE.Mesh(lady ? gownG : torsoG, cm), new THREE.Mesh(stSkin, sk), hair, new THREE.Mesh(stEyes, eyeM), sash(lady));
  const joint = (geo, m, x, y) => { const j = new THREE.Mesh(geo, m); j.position.set(x, y, 0); g.add(j); return j; };
  const a = { g, arms: [joint(limbG, lady ? sk : cm, -0.225, 1.39), joint(limbG, lady ? sk : cm, 0.225, 1.39)], legs: lady ? [] : [joint(legG, dark, -0.09, 0.87), joint(legG, dark, 0.09, 0.87)], lady };
  limbs(a, sk); blob(g); g.scale.setScalar(lady ? 0.97 : 1.04); g.visible = false; g.rotation.order = "YXZ"; scene.add(g); return a;
});
function avatarShow(on) { avatars.forEach((a, i) => { a.g.visible = on && tpv && i === avaI; }); marker.visible = on && MIS.i < MISSIONS.length; }
function setView() { tpv = !tpv; FR.snap = true; avatarShow(true); card(); }
function nextAvatar() { avaI = (avaI + 1) % avatars.length; if (!tpv) tpv = true; FR.snap = true; avatarShow(true); card(); dirty = 4; }
const STAIR = [604, 540, 658, 575.2];
function camOk(px, py, h) {
  const inR = (f) => px >= f[0] + 1 && px <= f[2] - 1 && py >= f[1] + 1 && py <= f[3] - 1;
  if (!FLOORS.some((f) => px >= f[0] && px <= f[2] && py >= f[1] && py <= f[3]) && !inR(STAIR)) return false;
  return !BLOCK.some((b) => b[5] - b[4] > 1.6 && h > b[4] && h < b[5] && px > b[0] - 1.2 && px < b[2] + 1.2 && py > b[1] - 1.2 && py < b[3] + 1.2);
}
const cf = new THREE.Vector3(), cp = new THREE.Vector3(), cb = new THREE.Vector3();
function freeCam(dt, moving) {
  const snap = FR.snap || still, hx = X(FR.x), hz = Z(FR.y); FR.cy = snap ? FR.h : FR.cy + (FR.h - FR.cy) * (1 - Math.exp(-dt * 12));
  if (Math.abs(FR.cy - FR.h) > 0.02) dirty = Math.max(dirty, 2);
  const dq2 = DR.lvl > 0.8 ? DR.lvl * (CALM ? 0.25 : 1) : 0, dt2 = performance.now() / 1000;
  camera.quaternion.setFromEuler(E.set(pitch + Math.sin(dt2 * 0.9) * 0.012 * dq2, yaw + Math.sin(dt2 * 0.63) * 0.02 * dq2, Math.sin(dt2 * 0.77) * 0.034 * dq2)); const fw = fov + (!still && !CALM && moving && keys.run ? 7 : 0); if (Math.abs(camera.fov - fw) > 0.05) { camera.fov += (fw - camera.fov) * (fw === fov && camera.fov <= fov ? 0.25 : 1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
  if (!snap && !CALM) { const w = dt > 0 ? Math.max(-3, Math.min(3, Math.atan2(Math.sin(yaw - CAM.yaw), Math.cos(yaw - CAM.yaw)) / dt)) : 0; CAM.roll += ((moving ? w * 0.011 : 0) - CAM.roll) * (1 - Math.exp(-dt * 5)); CAM.shake *= Math.exp(-dt * 6); camera.rotateZ(CAM.roll + Math.sin(dt2 * 47) * 0.006 * CAM.shake); camera.rotateX(Math.sin(dt2 * 39) * 0.008 * CAM.shake); } CAM.yaw = yaw;
  const far1 = Math.hypot(hx - CAM.x, hz - CAM.z) > 1.1; if (snap || CALM || far1) { CAM.x = hx; CAM.z = hz; CAM.vx = CAM.vz = 0; } else { const n = Math.ceil(dt / 0.012) || 1, q = dt / n; for (let i = 0; i < n; i++) { CAM.vx += ((hx - CAM.x) * 190 - CAM.vx * 25) * q; CAM.vz += ((hz - CAM.z) * 190 - CAM.vz * 25) * q; CAM.x += CAM.vx * q; CAM.z += CAM.vz * q; } }
  const av = avatars[avaI];
  if (!tpv) camera.position.set(hx, FR.cy + EY + (CALM ? 0 : Math.sin(FR.ph) * 0.018 * Math.min(1, FR.v / 1.5)), hz);
  else {
    const want = innerWidth < innerHeight ? 3.2 : 2.7; cf.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const ox = Math.cos(yaw) * 0.32, oz = -Math.sin(yaw) * 0.32, side = camOk(FR.x + ox / S, FR.y + oz / S, FR.cy + 1.6) ? 1 : 0;
    const cs = camOk(CAM.x / S + 631, CAM.z / S + 422, FR.cy + 1.6) ? 1 : 0; cp.set((cs ? CAM.x : hx) + ox * side, FR.cy + 1.62, (cs ? CAM.z : hz) + oz * side);
    let d = 0.25; for (let q = 0.4; q <= want; q += 0.12) { if (!camOk((cp.x - cf.x * q) / S + 631, (cp.z - cf.z * q) / S + 422, cp.y)) break; d = q; }
    cb.copy(cf).negate(); ray.set(cp, cb); ray.near = 0; ray.far = d + 0.2; const hit = ray.intersectObjects(occluders, false)[0]; ray.far = Infinity; if (hit) d = Math.max(0.25, hit.distance - 0.2);
    FR.cd = snap || d < FR.cd ? d : FR.cd + (d - FR.cd) * (1 - Math.exp(-dt * 4));
    camera.position.copy(cp).addScaledVector(cb, FR.cd); camera.position.y = Math.max(FR.cy + 0.3, Math.min(FR.cy + 2.85, camera.position.y + 0.12));
    av.g.visible = FR.cd > 0.75;
  }
  let a = FR.dir - FR.face; a = Math.atan2(Math.sin(a), Math.cos(a)); FR.face += a * (snap ? 1 : 1 - Math.exp(-dt * 7));
  const t = performance.now() / 1000, dance = !SHOW.on && !moving && (still || FR.rest > 1.4) && FR.h < 0.3 && FR.x > 556 && FR.x < 624 && FR.y > 351 && FR.y < 421, k = moving ? Math.sin(FR.ph) : 0, run = keys.run ? 1.5 : 1;
  FR.dn = dance; FR.dk = still ? +dance : (FR.dk || 0) + (dance - (FR.dk || 0)) * (1 - Math.exp(-dt * 4)); av.g.position.set(hx, FR.cy + (LIDE ? 0 : Math.abs(k) * 0.025) + Math.abs(Math.sin(t * 5)) * 0.04 * FR.dk, hz); av.g.rotation.set(!LIDE && moving && keys.run ? 0.1 : 0, FR.face + Math.sin(t * 2.5) * 0.5 * FR.dk, Math.sin(t * 5) * 0.05 * FR.dk);
  if (DR.lvl > 0.8) av.g.rotation.z += Math.sin(t * 2.1) * 0.032 * DR.lvl;
  av.arms[0].rotation.set(dance ? -2.2 + Math.sin(t * 5) * 0.5 : k * 0.55 * run, 0, -0.12); av.arms[1].rotation.set(dance ? -2.2 - Math.sin(t * 5) * 0.5 : -k * 0.55 * run, 0, 0.12);
  if (av.legs[0]) { av.legs[0].rotation.x = -k * 0.5 * run; av.legs[1].rotation.x = k * 0.5 * run; }
  if (DR.barf > 0) {
    const q = barfK(); av.g.rotation.x = 0.62 * q; av.g.position.x -= Math.sin(FR.face) * 0.3 * q; av.g.position.z -= Math.cos(FR.face) * 0.3 * q;
    av.arms[0].rotation.set(-0.95 * q, 0, 0.1); av.arms[1].rotation.set(-0.95 * q, 0, -0.1);
  }
  FR.snap = false;
}

/* mise */
const MISSIONS = [["Zajdi k baru", 751, 332, 0, 13], ["Zapózuj ve fotokoutku", 488, 440, 0, 13], ["Roztoč to na parketu", 590, 386, 0, 22], ["Najdi nejlepší výhled na galerii", 631, 421, 3.5, 12], ["Sedni si k libovolnému stolu", 0, 0, 0, 0]];
const MIS = { i: 0 };
const marker = new THREE.Group(); marker.visible = false; scene.add(marker);
const mkM = new THREE.MeshBasicMaterial({ color: 0xe8c272, map: beamT, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
const mkC = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 32, 1, true), mkM); mkC.rotation.x = Math.PI; mkC.position.y = 0.77; marker.add(mkC);
const mkA = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 4), glow(0xe8c272)); mkA.rotation.x = Math.PI; mkA.position.y = 2.35; marker.add(mkA);
function missionShow() { const m = MISSIONS[MIS.i]; marker.visible = mode === "free" && !!m && m[1] > 0; if (m && m[1]) marker.position.set(X(m[1]), m[3], Z(m[2])); $("mis").innerHTML = m ? "<small>Mise " + (MIS.i + 1) + " z " + MISSIONS.length + "</small>" + m[0] : "<small>Hotovo</small>Ples je tvůj"; }
let banT = 0;
function missionDone() { const m = MISSIONS[MIS.i]; if (!m) return; sfx("win"); MIS.i++; $("ban").innerHTML = "<b>Mise splněna</b><span>" + (MIS.i < MISSIONS.length ? m[0] : "Máš hotové všechny mise. Uvidíme se 30. 1. v Ideonu.") + "</span>"; $("ban").classList.add("on"); clearTimeout(banT); banT = setTimeout(() => $("ban").classList.remove("on"), 3400); missionShow(); }
function missionSit() { if (MIS.i === MISSIONS.length - 1) missionDone(); }
function missionStep() {
  if (SHOW.on) return;
  const m = MISSIONS[MIS.i]; if (m && m[1] && Math.abs(FR.h - m[3]) < 0.6 && Math.hypot(FR.x - m[1], FR.y - m[2]) < m[4]) missionDone();
  marker.rotation.y = performance.now() / 700; mkA.position.y = 2.35 + Math.sin(performance.now() / 350) * 0.08;
}
let zoneT = 0;
function flashZone(z) { const e = $("zone"); e.textContent = z; e.classList.add("on"); clearTimeout(zoneT); zoneT = setTimeout(() => e.classList.remove("on"), 2600); }

/* minimapa */
const mapOf = (up) => { const c = document.createElement("canvas"); c.width = 1100; c.height = 1390; const g = c.getContext("2d"), r = (b, f) => { g.fillStyle = f; g.fillRect((b[0] - 450) * 3, (b[1] - 300) * 3, (b[2] - b[0]) * 3, (b[3] - b[1]) * 3); };
  FLOORS.forEach((f) => { if (up === f[4] > 3) r(f, f[4] < -1 ? "#2b2926" : "#3b3834"); });
  if (!up) { r(STAIR, "#57524b"); r([556, 351, 624, 421], "#8a5d38"); r([519, 360, 552, 412], "#171513"); BOOTHS.forEach((b) => r([Math.min(b.x, b.x + b.d * 11), b.y - 11, Math.max(b.x, b.x + b.d * 11), b.y + 11], "#57524b")); r([756, 320, 760, 358], "#b9a27a"); }
  [[534, 315, 565, 326], [696, 315, 727, 326]].forEach((q) => r(q, "#6b655c"));
  BLOCK.forEach((b) => { if (b[5] - b[4] > 2 && (up ? b[4] > 3 : b[4] < 1 && b[5] > 0)) r(b, "#8f897f"); });
  ids.forEach((id) => { const t = tables[id]; if ((t.base > 3) !== up) return; const x = t.x / S + 631, y = t.z / S + 422, a = 7.9, b = 2.8; r(t.v ? [x - b, y - a, x + b, y + a] : [x - a, y - b, x + a, y + b], "#efe6d2"); });
  return c; };
const cars = [[578, 648, 0xd01f5b], [578, 694, 0x1c2f55], [684, 640, 0xe0a030], [684, 688, 0x1f7f86]];
cars.forEach((c) => BLOCK.push([c[0] - 6.4, c[1] - 14.5, c[0] + 6.4, c[1] + 14.5, GL, GL + 1.5]));
const maps = [mapOf(false), mapOf(true)], mg = $("mini").getContext("2d"); let miniT = 0;
function drawMini(now) {
  if (now - miniT < 60) return; miniT = now; const k = 2.3, c = Math.cos(yaw), q = Math.sin(yaw);
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = "#151311"; mg.fillRect(0, 0, 360, 360);
  mg.translate(180, 205); mg.rotate(yaw); mg.scale(k / 3, k / 3); mg.drawImage(maps[FR.h > 1.75 ? 1 : 0], -(FR.x - 450) * 3, -(FR.y - 300) * 3); mg.setTransform(1, 0, 0, 1, 180, 205);
  const pos = (x, y) => { const a = (x - FR.x) * k, b = (y - FR.y) * k; return [a * c - b * q, a * q + b * c]; };
  const dot = (p, r, col) => { mg.fillStyle = col; mg.beginPath(); mg.arc(p[0], p[1], r, 0, 7); mg.fill(); };
  if (folk.visible) walkers.forEach((w) => { if (Math.abs(w.h - FR.h) < 1.5) dot(pos(w.x, w.y), 3.5, "#a9a39a"); });
  const m = MISSIONS[MIS.i]; if (m && m[1]) { const p = pos(m[1], m[2]), cx0 = p[0], cy0 = p[1] + 25, n = Math.hypot(cx0, cy0), r = n > 158 ? 158 / n : 1; const e = [cx0 * r, cy0 * r - 25]; dot(e, 13, "#fff"); dot(e, 10, "#e8c272"); }
  mg.rotate(Math.PI - (FR.face - yaw)); mg.fillStyle = "#fff"; mg.strokeStyle = "#151311"; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(0, -15); mg.lineTo(10, 12); mg.lineTo(0, 6); mg.lineTo(-10, 12); mg.closePath(); mg.stroke(); mg.fill();
}

/* venek: západ slunce, město, lampy a auta */
(() => {
  const A = { to: arrive, recv: false }, sky = canvasTex(2048, 1024, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h * 0.52); l.addColorStop(0, "#1a1246"); l.addColorStop(0.45, "#5b2a86"); l.addColorStop(0.72, "#d1447c"); l.addColorStop(0.9, "#ff8a5c"); l.addColorStop(1, "#ffd08a"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    const o = g.createRadialGradient(w * 0.25, h * 0.46, 8, w * 0.25, h * 0.46, 330); o.addColorStop(0, "rgba(255,244,205,1)"); o.addColorStop(0.12, "rgba(255,226,150,.95)"); o.addColorStop(0.2, "rgba(255,170,110,.45)"); o.addColorStop(1, "rgba(255,120,120,0)"); g.fillStyle = o; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(255," + (140 + R() * 70 | 0) + ",170," + (0.08 + R() * 0.14) + ")"; g.beginPath(); g.ellipse(R() * w, h * (0.27 + R() * 0.18), 60 + R() * 170, 4 + R() * 9, 0, 0, 7); g.fill(); }
    let x = 0; while (x < w) { const bw = 22 + R() * 46, bh = 14 + R() * 58; g.fillStyle = "#20153a"; g.fillRect(x, h * 0.505 - bh, bw + 1, bh + 40); for (let i = 0; i < 7; i++) { g.fillStyle = "rgba(255,210,140," + R() * 0.9 + ")"; g.fillRect(x + 3 + R() * (bw - 8), h * 0.505 - bh + 4 + R() * bh, 3, 3); } x += bw; }
    g.fillStyle = "#120d1c"; g.fillRect(0, h * 0.52, w, h);
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(85, 40, 20), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false })); dome.position.set(X(631), GL + 1, Z(650)); add(dome, A);
  cars.forEach(([x, y, c], i) => {
    /* AUTA v27 */
    const m = LOWQ ? mat(c, 0.25, 0.5) : new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, envMap: envTex, envMapIntensity: 1.1 }), w = LOWQ ? mat(0x0a0d14, 0.1, 0.6) : new THREE.MeshPhysicalMaterial({ color: 0x0a0f18, metalness: 0.2, roughness: 0.04, clearcoat: 1, envMap: envTex, envMapIntensity: 1.5 }), t = mat(0x0b0b0d, 0.9), rim = mat(0xb9bec6, 0.25, 0.9), d = i % 2 ? 1 : -1;
    const ext = (p, wd, bv, mt) => { const sh = new THREE.Shape(); p.forEach((q, k) => k ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); const g = new THREE.ExtrudeGeometry(sh, { depth: wd - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -(wd - 2 * bv) / 2); g.rotateY(-Math.PI / 2 * d); const q = new THREE.Mesh(g, mt); q.position.set(X(x), GL, Z(y)); add(q, A); };
    const arc = (cx) => Array.from({ length: 9 }, (_, k) => { const a = Math.PI * (1 - k / 8); return [cx + Math.cos(a) * 0.4, 0.3 + Math.sin(a) * 0.38]; });
    ext([[-2.05, 0.3], ...arc(-1.37), ...arc(1.37), [2.05, 0.3], [2.08, 0.56], [1.95, 0.7], [0.95, 0.86], [-1.5, 0.92], [-2.02, 0.84], [-2.08, 0.5]], 1.74, 0.05, m);
    ext([[-1.45, 0.9], [0.92, 0.88], [0.18, 1.27], [-0.72, 1.3]], 1.42, 0.06, w); ext([[-0.72, 1.33], [0.14, 1.3], [0.1, 1.34], [-0.7, 1.37]], 1.28, 0.03, m);
    [-1, 1].forEach((a) => [-9, 9].forEach((b) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 28), t), r = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.235, 10), rim); [q, r].forEach((u) => { u.rotation.z = Math.PI / 2; u.position.set(X(x + a * 5.1), GL + 0.33, Z(y + b)); add(u, A); }); }));
    [-4, 4].forEach((a) => { slab(x + a - 1.2, y + d * 14, x + a + 1.2, y + d * 14.2, GL + 0.55, GL + 0.7, glow(0xfff1cf), A); slab(x + a - 1.2, y - d * 14, x + a + 1.2, y - d * 14.2, GL + 0.55, GL + 0.68, glow(0xff2f45), A); });
    slab(x - 6.8, y - 13, x + 6.8, y + 13, GL + 0.02, GL + 0.04, glow([0xa81f7a, 0x2a4fc0, 0xa81f7a, 0x1b8f9a][i]), A);
  });
  [606, 656].forEach((x) => [625, 665, 705, 745].forEach((y) => { slab(x - 0.35, y - 0.35, x + 0.35, y + 0.35, GL, GL + 3.4, steel, A); const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), glow(0xffc4dc)); l.position.set(X(x), GL + 3.5, Z(y)); add(l, A); }));
})();
missionShow();

/* ---------- ZVUK A BAR v12 (hudba je složená tady v kódu, žádné nahrávky) ---------- */
function banner(a, b) { $("ban").innerHTML = "<b>" + a + "</b><span>" + b + "</span>"; $("ban").classList.add("on"); clearTimeout(banT); banT = setTimeout(() => $("ban").classList.remove("on"), 3400); }
const SONGS = ["Valčík", "Disco", "Bez hudby"], AU = { ctx: null, song: 0, step: 0, next: 0 }, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const W_CH = "CCGGGGCCFFCCGGCC", ACC = { C: [48, 60, 64, 67], G: [43, 59, 62, 65], F: [41, 60, 65, 69] };
const W_ME = [76,0,79,0,84,0, 83,0,0,0,79,0, 77,0,79,0,83,0, 81,0,0,0,77,0, 74,0,77,0,81,0, 79,0,77,76,74,0, 76,0,0,0,72,0, 79,0,0,0,0,0, 81,0,84,0,81,0, 77,0,0,0,81,0, 79,0,84,0,79,0, 76,0,0,0,79,0, 77,0,76,0,74,0, 71,0,74,0,77,0, 76,0,74,0,72,0, 72,0,0,0,0,0];
const D_CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]];
const D_ME = [76,0,0,74,0,0,72,0,74,0,76,0,0,0,69,0, 72,0,0,72,0,0,74,0,72,0,69,0,0,0,0,0, 79,0,0,76,0,0,74,0,76,0,79,0,0,0,76,0, 74,0,0,74,0,0,71,0,74,0,76,0,74,0,71,0];
function tone(f, t, d, type, g, to, f2) {
  const c = AU.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  if (to === AU.mus && DR.lvl > 1.5) o.detune.value = Math.sin(t * 1.4) * 16 * DR.lvl;
  a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(to); o.start(t); o.stop(t + d + 0.03);
}
function hiss(t, d, g, type, f, to) { const c = AU.ctx, n = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); n.buffer = AU.noise; q.type = type; q.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); n.connect(q).connect(a).connect(to); n.start(t, Math.random()); n.stop(t + d + 0.02); }
function playStep() {
  const t = AU.next, M = AU.mus;
  if (AU.song === 0) {
    const e = 60 / 172 / 2, i = AU.step % 96, bar = Math.floor(i / 6), k = i % 6, ch = ACC[W_CH[bar]], m = W_ME[i];
    if (k === 0) { tone(hz(ch[0]), t, 0.5, "triangle", 0.3, M); tone(hz(ch[0] + 12), t, 0.35, "sine", 0.12, M); }
    if (k === 2 || k === 4) { ch.slice(1).forEach((n) => tone(hz(n), t, 0.2, "triangle", 0.075, M)); hiss(t, 0.05, 0.035, "highpass", 6500, M); }
    if (m) { let l = 1; while (l < 6 && k + l < 6 && !W_ME[i + l]) l++; tone(hz(m), t, e * l * 1.15, "sawtooth", 0.05, M); tone(hz(m) * 1.004, t, e * l * 1.15, "triangle", 0.13, M); }
    AU.next += e;
  } else {
    const e = 60 / 120 / 4, i = AU.step % 128, k = i % 16, ch = D_CH[Math.floor(i / 16) % 4], m = i >= 64 ? D_ME[i - 64] : 0;
    if (k % 4 === 0) tone(150, t, 0.22, "sine", 0.6, M, 45);
    if (k === 4 || k === 12) hiss(t, 0.16, 0.22, "bandpass", 1800, M);
    if (k % 4 === 2) hiss(t, 0.09, 0.12, "highpass", 7500, M); else if (k % 2 === 1) hiss(t, 0.03, 0.035, "highpass", 8500, M);
    if (k % 2 === 0) tone(hz(ch[0] - 12 + (k % 4 === 2 ? 12 : 0)), t, 0.16, "sawtooth", 0.13, M);
    if (k === 3 || k === 6 || k === 11 || k === 14) ch.slice(1).forEach((n) => tone(hz(n + 12), t, 0.12, "square", 0.028, M));
    if (m) { tone(hz(m), t, 0.24, "square", 0.05, M); tone(hz(m) * 1.006, t, 0.24, "sawtooth", 0.04, M); }
    AU.next += e;
  }
  AU.step++;
}
// zvuk v prostoru: zní z místa, kde se stal
function at3(x, y, z, gain) { const c = AU.ctx, p = c.createPanner(), g = c.createGain(); p.panningModel = "equalpower"; p.distanceModel = "inverse"; p.refDistance = 1.4; p.rolloffFactor = 1.3; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); g.gain.value = gain; g.connect(p); p.connect(AU.fx); setTimeout(() => { g.disconnect(); p.disconnect(); }, 1500); return g; }
// krok přesně při došlapu; vlastní podle rychlosti, cizí jen zblízka a potichu
function stepSound(f) {
  if (f.kind === "me") { if (mode !== "free" || SHOW.on) return; FR.ct = performance.now(); return sfx("step", f.sp / 1.75); }
  const c = AU.ctx; if (!c || c.state !== "running" || AU.mute || mode === "over" || !f.px || performance.now() < (AU.ns || 0)) return; const d = f.px.distanceTo(camera.position); if (d > 5.5) return; AU.ns = performance.now() + 90;
  const g = at3(f.px.x, f.px.y, f.px.z, 0.5), t = c.currentTime + 0.01, q = 0.85 + Math.random() * 0.3; hiss(t, 0.05, 0.05, "lowpass", 420 * q, g); if (f.lady) tone(1250 * q, t, 0.016, "triangle", 0.012, g, 800);
}
function sfx(n, k = 1, pos) {
  const c = AU.ctx; if (!c || c.state !== "running" || AU.mute) return; const t = c.currentTime + 0.01, F = pos ? at3(pos.x, pos.y + 1, pos.z, 1) : AU.fx;
  if (n === "step") {                      // jinak zní parket, koberec, schody a chodník
    const wood = FR.h < 0.3 && FR.h > -0.1 && FR.x > 556 && FR.x < 624 && FR.y > 351 && FR.y < 421, out = FR.y > 600, hard = FR.h < -0.1 || (FR.h > 0.3 && FR.h < 3.3), heel = avatars[avaI].lady, v = (0.18 + 0.85 * Math.pow(Math.min(1.7, k), 1.25)) * (0.85 + Math.random() * 0.3), q = 0.87 + Math.random() * 0.26;
    if (out) { tone(78 * q, t, 0.05, "sine", 0.09 * v, F, 52); hiss(t, 0.05, 0.045 * v, "bandpass", 1900 * q, F); hiss(t + 0.03, 0.07, 0.02 * v, "highpass", 3600 * q, F); if (heel) tone(1700 * q, t, 0.016, "triangle", 0.03 * v, F, 1000); }
    else if (wood || hard) { tone((wood ? 118 : 86) * q, t, 0.07, "sine", 0.12 * v, F, 60 * q); hiss(t, 0.028, 0.07 * v, "bandpass", (heel ? 2900 : 1500) * q, F); if (heel) tone(1500 * q, t, 0.02, "triangle", 0.03 * v, F, 900); }
    else { hiss(t, 0.07, 0.055 * v, "lowpass", 380 * q, F); hiss(t + 0.02, 0.06, 0.008 * v, "bandpass", 2400 * q, F); }
  }
  if (n === "thud") { const q = 0.9 + Math.random() * 0.2; tone(92 * q, t, 0.13, "sine", 0.17 * k, F, 48); hiss(t, 0.07, 0.07 * k, "lowpass", 340 * q, F); if (k > 0.6) hiss(t + 0.03, 0.09, 0.012 * k, "bandpass", 2600, F); }
  if (n === "telo") { tone(74, t, 0.15, "sine", 0.2 * k, F, 44); hiss(t, 0.1, 0.1 * k, "lowpass", 420, F); hiss(t + 0.03, 0.2, 0.03 * k, "bandpass", 1500, F); }
  if (n === "latka") { const q = 0.85 + Math.random() * 0.3; hiss(t, 0.13, 0.03 * k, "bandpass", 1250 * q, F); hiss(t + 0.05, 0.15, 0.018 * k, "bandpass", 2300 * q, F); }
  if (n === "door") { hiss(t, 0.5, 0.05, "bandpass", 700, F); hiss(t + 0.42, 0.08, 0.06, "lowpass", 300, F); }
  if (n === "win") [72, 76, 79, 84].forEach((m, i) => tone(hz(m), t + i * 0.09, 0.35, "triangle", 0.16, F));
  if (n === "drink") { tone(2250, t, 0.5, "sine", 0.1, F); tone(3380, t + 0.01, 0.35, "sine", 0.06, F); [0.35, 0.6, 0.85].forEach((q) => tone(170, t + q, 0.12, "sine", 0.3, F, 320)); }
  if (n === "hic") tone(310, t, 0.09, "triangle", 0.2, F, 780);
  if (n === "barf") { tone(120, t, 0.5, "sawtooth", 0.16, F, 75); [0.45, 0.85, 1.3].forEach((q, i) => { hiss(t + q, 0.42, 0.42 - i * 0.08, "lowpass", 750 - i * 120, F); tone(150 - i * 15, t + q, 0.36, "sawtooth", 0.13, F, 62); }); [0.95, 1.3, 1.65, 1.9].forEach((q) => hiss(t + q, 0.12, 0.2, "bandpass", 1100, F)); }
  if (n === "clap") for (let i = 0; i < 70; i++) hiss(t + Math.random() * 2.8, 0.035, 0.05 + Math.random() * 0.06, "bandpass", 1100 + Math.random() * 1300, F);
  if (n === "ok") tone(880, t, 0.09, "triangle", 0.1, F);
  if (n === "bad") tone(150, t, 0.16, "sawtooth", 0.07, F, 95);
  if (n === "out") tone(420, t, 1.3, "sawtooth", 0.09, F, 48);
}
const ambPlay = (on) => (AU.amb || []).forEach((a) => { if (!on) a.el.pause(); else if (a.el.paused) { const p = a.el.play(); if (p) p.catch(() => {}); } });
function auStart() {
  if (AU.mute) return;
  if (!AU.ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = AU.ctx = new C(), G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); AU.an = c.createAnalyser(); AU.an.fftSize = 2048; comp.connect(AU.an); AU.an.connect(c.destination);
    const out = G(0.75, comp); AU.lp = c.createBiquadFilter(); AU.lp.type = "lowpass"; AU.lp.frequency.value = 900; AU.pan = c.createStereoPanner ? c.createStereoPanner() : G(1, out); AU.lp.connect(AU.pan); AU.pan.connect(out); AU.mus = G(0.2, AU.lp); AU.fx = G(0.9, out);
    // ozvěna sálu: vypočítaný doznívající prostor, síla podle místnosti
    const rl = Math.floor(c.sampleRate * 2.1), ir = c.createBuffer(2, rl, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); let z = 0; for (let i = 0; i < rl; i++) { const k = i / rl; z += ((Math.random() * 2 - 1) - z) * (0.75 - 0.55 * k); q[i] = z * Math.pow(1 - k, 2.6) * (i < 400 ? i / 400 : 1); } }
    AU.rev = c.createConvolver(); AU.rev.buffer = ir; AU.wet = G(0.3, out); AU.rev.connect(AU.wet); AU.lp.connect(G(0.55, AU.rev)); AU.fx.connect(G(0.6, AU.rev)); AU.clp = c.createBiquadFilter(); AU.clp.type = "lowpass"; AU.clp.frequency.value = 6000; AU.clp.connect(out); AU.crowd = G(0, AU.clp);
    const b = AU.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // tichý podklad: vzduchotechnika uvnitř, vítr venku
    const bed = c.createBufferSource(); bed.buffer = b; bed.loop = true; AU.bedF = c.createBiquadFilter(); AU.bedF.type = "lowpass"; AU.bedF.frequency.value = 160; AU.bed = G(0, out); bed.connect(AU.bedF).connect(AU.bed); bed.start();
    // ŠUM SÁLU v36: žádné nahrávky. Růžový šum jako teplý podklad a šest hloučků, které "mluví" od skutečných stolů kolem hráče
    AU.can = c.createAnalyser(); AU.can.fftSize = 2048; AU.clp.connect(AU.can);
    const pb = c.createBuffer(1, c.sampleRate * 5, c.sampleRate), pd = pb.getChannelData(0); { let b0 = 0, b1 = 0, b2 = 0, br = 0; for (let i = 0; i < pd.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; br = (br + 0.02 * w) / 1.02; pd[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11 + br * 1.4; } const n = 2000; for (let i = 0; i < n; i++) { const k = i / n; pd[i] = pd[i] * k + pd[pd.length - n + i] * (1 - k); } }
    const loopN = (rate) => { const q = c.createBufferSource(); q.buffer = pb; q.loop = true; q.loopEnd = 5 - 2000 / c.sampleRate; q.playbackRate.value = rate; q.start(0, Math.random() * 4); return q; }, bpf = (f, q) => { const b2 = c.createBiquadFilter(); b2.type = "bandpass"; b2.frequency.value = f; b2.Q.value = q; return b2; };
    AU.warmF = bpf(360, 0.5); AU.warm = G(0.5, AU.crowd); loopN(0.9).connect(AU.warmF).connect(AU.warm);
    AU.mur = Array.from({ length: MOBILE ? 4 : 6 }, () => { const p = c.createPanner(); p.panningModel = "equalpower"; p.distanceModel = "inverse"; p.refDistance = 2; p.rolloffFactor = 1; p.connect(AU.crowd); const g = G(0, p), f1 = bpf(450, 1.6), f2 = bpf(1150, 3), g2 = G(0.3, g); f1.connect(g); f2.connect(g2); const n = loopN(0.8 + Math.random() * 0.4); n.connect(f1); n.connect(f2); const o = c.createOscillator(), og = G(0.16, f1); o.type = "sawtooth"; o.frequency.value = 130; o.connect(og); og.connect(f2); o.start(); return { p, g, f1, f2, o, id: null, till: 0, ph: 0, on: false, f0: 130 }; });
    AU.next = c.currentTime + 0.1;
  }
  if (AU.ctx.state !== "running" && !document.hidden) AU.ctx.resume();
  if (!document.hidden) ambPlay(true);
}
// drobné zvuky kolem: cinkání, led a nalévání u baru, závěrka ve fotokoutku, auto venku
function near3(gain, pan, fn) { const c = AU.ctx, p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), g = c.createGain(); if (p.pan) p.pan.value = pan; g.gain.value = gain; g.connect(p); p.connect(AU.fx); fn(c.currentTime + 0.02, g); }
function ambience(hall, n) {
  const now = performance.now(); if (now < (AU.ev || 0) || mode === "over" || !folk.visible) return; AU.ev = now + 900 + Math.random() * 3200;
  const pan = Math.random() * 1.5 - 0.75, x = camera.position.x / S + 631, y = camera.position.z / S + 422, h = camera.position.y;
  if (y > 600) { if (Math.random() < 0.3) near3(0.5, pan, (t, g) => { hiss(t, 2.4, 0.05, "bandpass", 420, g); tone(72, t, 2.2, "sawtooth", 0.012, g, 58); }); return; }
  if (h < 2.5 && h > 0 && Math.hypot(x - 757, y - 340) < 45) { near3(0.5, pan, (t, g) => { if (Math.random() < 0.5) for (let i = 0; i < 5; i++) tone(2600 + Math.random() * 1900, t + i * (0.05 + Math.random() * 0.05), 0.07, "sine", 0.035, g); else { hiss(t, 1.1, 0.035, "bandpass", 1900, g); [0, 0.25, 0.5, 0.75].forEach((q) => tone(260 + q * 340, t + q, 0.22, "sine", 0.03, g, 330 + q * 420)); } }); return; }
  if (h < 2.5 && BOOTHS.some((b) => Math.hypot(x - b.x, y - b.y) < 40) && Math.random() < 0.6) { near3(0.6, pan, (t, g) => { hiss(t, 0.025, 0.12, "highpass", 3000, g); hiss(t + 0.07, 0.03, 0.09, "highpass", 2300, g); tone(3800, t + 0.12, 0.7, "sine", 0.005, g, 7200); }); return; }
  if (n) near3(0.22 + Math.random() * 0.3, pan, (t, g) => { const f = 1900 + Math.random() * 1700, two = Math.random() < 0.55; [1, 2.76, 5.4].forEach((k, i) => tone(f * k, t, 0.55 / (i + 1), "sine", 0.05 / (i * 1.6 + 1), g)); if (two) tone(f * 1.13, t + 0.06, 0.5, "sine", 0.04, g); });
}
const rgt = new THREE.Vector3(), upL = new THREE.Vector3();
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
function auTick() {
  const c = AU.ctx; if (!c || c.state !== "running" || AU.mute) return;
  if (AU.next < c.currentTime) AU.next = c.currentTime + 0.05; while (AU.song !== 2 && AU.next < c.currentTime + 0.35) playStep();
  const L = camera.position, x = L.x / S + 631, y = L.z / S + 422, hall = x > 494 && x < 768 && y > 309 && y < 457, dist = Math.hypot(L.x - X(536), L.z - Z(SY));
  let v = 0.32, f = 1100, p = 0.085, cl = 6500;
  if (mode === "over") { v = 0.45; f = 7000; p = 0.035; } else if (hall) { v = Math.max(0.42, 1 - dist / 48); f = 9500; p = 0.1; } else if (y > 600) { v = 0.2; f = 330; p = 0.02; cl = 420; } else if (y > 540) { v = 0.24; f = 550; p = 0.045; cl = 1300; }
  if (mode === "free" && DR.lvl > 2.5) f = Math.min(f, 5200 - DR.lvl * 850);
  // čím víc stolů s lidmi kolem, tím víc je slyšet hovor
  let nT = 0;
  if (mode !== "over") { let n = 0; ids.forEach((id) => { const t = tables[id]; if (Math.abs(t.base - (L.y - 1.5)) < 1.6 && Math.hypot(t.x - L.x, t.z - L.z) < 6) n++; }); p *= 0.55 + 0.45 * Math.min(1, n / 5); nT = n; }
  if (mode === "free" && DR.lvl > 2.5) cl = Math.min(cl, 4200 - DR.lvl * 600);
  if (!folk.visible) p = 0;
  const out1 = y > 600, st1 = y > 540 && !out1, go1 = (q, v1, s1) => q.setTargetAtTime(v1, c.currentTime, s1);
  go1(AU.wet.gain, mode === "over" ? 0.25 : out1 ? 0.03 : st1 ? 0.6 : hall ? 0.46 : 0.24, 0.4); go1(AU.bed.gain, mode === "over" ? 0 : out1 ? 0.045 + Math.sin(performance.now() / 2300) * 0.02 : 0.02, 0.6); go1(AU.bedF.frequency, out1 ? 420 + Math.sin(performance.now() / 1700) * 160 : 130, 0.6);
  if (AU.pan.pan) { rgt.set(1, 0, 0).applyQuaternion(camera.quaternion); const a = X(536) - L.x, b = Z(SY) - L.z, m = Math.hypot(a, b) || 1; go1(AU.pan.pan, mode === "over" ? 0 : Math.max(-0.65, Math.min(0.65, (rgt.x * a + rgt.z * b) / m * 0.65)), 0.15); }
  ambience(hall, nT);
  murmur();
  AU.clp.frequency.setTargetAtTime(Math.max(350, cl), c.currentTime, 0.4);
  AU.mus.gain.setTargetAtTime(v, c.currentTime, 0.25); AU.lp.frequency.setTargetAtTime(Math.max(300, f), c.currentTime, 0.25); AU.crowd.gain.setTargetAtTime(p, c.currentTime, 0.4);
}
function songLabel() { $("bSound").innerHTML = IC.note + "<span>" + SONGS[AU.song] + "</span>"; $("bSound").classList.toggle("on", AU.song !== 2); }
function nextSong() { AU.song = (AU.song + 1) % 3; AU.step = 0; auStart(); if (AU.ctx) AU.next = AU.ctx.currentTime + 0.12; songLabel(); }
const SPK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4Z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg>';
function muteLabel() { const b = $("bMute"); if (!b) return; b.innerHTML = (AU.mute ? IC.mute : SPK) + "<span>Zvuk</span>"; b.classList.toggle("on", !AU.mute); b.setAttribute("aria-pressed", AU.mute ? "false" : "true"); }
if ($("bMute")) { muteLabel(); $("bMute").addEventListener("click", () => { AU.mute = !AU.mute; if (AU.mute) { if (AU.ctx) AU.ctx.suspend(); } else auStart(); muteLabel(); }); }
$("bPeople").innerHTML = IC.people + "<span>Hosté</span>"; songLabel(); $("bSound").addEventListener("click", nextSong);
["pointerup", "click", "keydown"].forEach((n) => addEventListener(n, (e) => { if (!(e.target.closest && e.target.closest("#bMute"))) auStart(); }, { passive: true }));
document.addEventListener("visibilitychange", () => { if (!AU.ctx) return; if (document.hidden) { ambPlay(false); AU.ctx.suspend(); } else auStart(); });
setInterval(auTick, 90);
if (Q.get("test") === "zvuk") setInterval(() => { if (!AU.an) return; const d = new Float32Array(2048); AU.an.getFloatTimeDomainData(d); let m = 0, q = 0; d.forEach((v) => { q += v * v; m = Math.max(m, Math.abs(v)); }); document.title = "zvuk " + AU.ctx.state + " " + SONGS[AU.song] + " rms " + Math.sqrt(q / 2048).toFixed(3) + " max " + m.toFixed(2) + " krok " + AU.step + " drink " + DR.lvl.toFixed(1); AU.can.getFloatTimeDomainData(d); let r2 = 0; d.forEach((v) => { r2 += v * v; }); document.title += " | lide rms " + Math.sqrt(r2 / 2048).toFixed(4) + " " + AU.mur.map((a) => a.id || "-").join(","); }, 300);

/* bar */
const DR = { lvl: Math.min(4.6, +Q.get("pit") || 0), hic: 6, css: "", out: false, barf: 0, sick: 18 };
/* ZVRACENÍ v13 */
const BT = 2.8, barfM = mat(0xa89a3a, 0.45), drops = [], puddles = [];
const dropMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 7, 5), barfM, 70); dropMesh.count = 0; dropMesh.frustumCulled = false; scene.add(dropMesh);
const barfK = () => Math.max(0, Math.min(1, (BT - DR.barf) / 0.45, DR.barf / 0.5));
function barfStop() { DR.barf = 0; drops.length = 0; dropMesh.count = 0; }
function barf() {
  if (mode !== "free" || DR.out || DR.barf > 0 || DR.lvl < 2.5) return;
  // postava se natočí bokem ke kameře, kde je před ní volno
  const base = yaw + Math.PI, opts = tpv ? [base - 1.25, base + 1.25, base, base + Math.PI] : [base];
  FR.dir = opts.find((a) => canStand(FR.x + Math.sin(a) * 0.9 / S, FR.y + Math.cos(a) * 0.9 / S, FR.h) !== null); if (FR.dir === undefined) FR.dir = opts[0];
  if (!tpv) pitch = -0.65;
  DR.barf = BT; DR.sick = 18; sfx("barf");
  const g = new THREE.CircleGeometry(0.34, 22), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const k = 0.68 + Math.random() * 0.45; p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
  p.setXY(p.count - 1, p.getX(1), p.getY(1)); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, barfM); m.position.set(X(FR.x) + Math.sin(FR.dir) * 0.88, FR.h + 0.045, Z(FR.y) + Math.cos(FR.dir) * 0.88); m.scale.setScalar(0.01); scene.add(m); puddles.push(m);
  if (puddles.length > 8) { const o = puddles.shift(); scene.remove(o); o.geometry.dispose(); }
  card();
}
function barfStep(dt) {
  if (DR.barf <= 0 && !drops.length) return;
  dirty = Math.max(dirty, 3);
  if (DR.barf > 0) {
    DR.barf -= dt; const t = BT - DR.barf, sx = Math.sin(FR.dir), cz = Math.cos(FR.dir), a = tpv ? 0.62 : 0.3, y = FR.h + (tpv ? 1.24 : 1.42);
    if (t > 0.45 && t < 2.1) for (let i = 0; i < Math.ceil(dt * 45) && drops.length < 70; i++) { const v = 0.7 + Math.random() * 0.6, e = (Math.random() - 0.5) * 0.35; drops.push({ x: X(FR.x) + sx * a, y, z: Z(FR.y) + cz * a, vx: sx * v + cz * e, vy: -0.3 - Math.random() * 0.8, vz: cz * v - sx * e, s: 0.6 + Math.random() * 0.9, h: FR.h }); }
    puddles[puddles.length - 1].scale.setScalar(Math.max(0.01, Math.min(1, (t - 0.7) / 1.3)));
    if (DR.barf <= 0) { DR.barf = 0; puddles[puddles.length - 1].scale.setScalar(1); DR.lvl = Math.max(0, DR.lvl - 2); banner("Vyblil ses", "Hned je ti líp. Uklízečce ne."); if (!tpv) pitch = 0; card(); }
  }
  for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i]; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.h + 0.04) drops.splice(i, 1); }
  drops.forEach((q, i) => { D.position.set(q.x, q.y, q.z); D.rotation.set(0, 0, 0); D.scale.setScalar(q.s); D.updateMatrix(); dropMesh.setMatrixAt(i, D.matrix); });
  dropMesh.count = drops.length; dropMesh.instanceMatrix.needsUpdate = true;
}
function atBar() { return FR.h < 0.5 && FR.h > -0.5 && FR.x > 738 && FR.x < 757 && FR.y > 316 && FR.y < 362; }
const MOOD = ["Jsi střízlivý. Co to bude?", "Máš dobrou náladu.", "Začínáš se motat.", "Sál se houpe. Nechceš radši vodu?", "Sotva stojíš. Ještě jeden a je konec."];
function barTxt() { return "Barman: " + MOOD[Math.min(4, Math.round(DR.lvl))]; }
function drink() {
  if (DR.out || DR.barf > 0 || !atBar()) return; DR.lvl += 1; sfx("drink"); dirty = 4;
  if (DR.lvl < 4.95) { card(); return; }
  DR.out = true; sfx("out"); banner("Vytuhl jsi", "Tohle už bylo moc."); $("fade").classList.add("on");
  setTimeout(() => { DR.out = false; DR.lvl = 0.6; $("fade").classList.remove("on"); if (mode !== "free") return; startFree(618, 512, 0, 0); banner("Probral ses ve foyer", "Kamarádi tě odnesli. Příště prokládej vodou."); }, 2600);
}
function water() { if (DR.out || DR.barf > 0) return; DR.lvl = Math.max(0, DR.lvl - 1); sfx("drink"); dirty = 4; card(); }
function drunkStep(dt) {
  const was = Math.round(DR.lvl); if (!DR.out && !Q.get("pit")) DR.lvl = Math.max(0, DR.lvl - dt / 40);
  if (Math.round(DR.lvl) !== was) card();
  if (DR.lvl > 3.3 && !DR.out && DR.barf <= 0) { if ((DR.sick -= dt) < 0) barf(); } else if (DR.lvl <= 3.3) DR.sick = 14 + Math.random() * 10;
  barfStep(dt);
  if (DR.lvl > 2.2 && (DR.hic -= dt) < 0) { DR.hic = 4 + Math.random() * 7; sfx("hic"); }
  const css = DR.lvl > 1.6 ? "blur(" + ((DR.lvl - 1.4) * 0.75).toFixed(1) + "px) saturate(" + (1 + DR.lvl * 0.12).toFixed(1) + ")" : "";
  if (css !== DR.css || canvas.style.filter !== css) { DR.css = css; canvas.style.filter = css; }
}
(() => { const b = person(false, false); b.position.set(X(762.3), 0, Z(338)); b.rotation.y = -Math.PI / 2; folk.add(b); talkers.push(b); })();

/* ---------- VÝBĚR MÍSTA v15 (vyber.html): celý Ideon → sál → stůl → židle → výhled ---------- */
const SL = { view: "all", hall: null, id: null, note: false, tags: [], dots: null, key: "" };
const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);      // u přízemních sálů odřízne galerii, aby bylo vidět dolů
if (SEL) { renderer.clippingPlanes = [cutPlane]; AU.song = 2; HALLS.forEach((h) => { been[h[0]] = 1; }); orbit.minDistance = 4; orbit.maxDistance = 170; }
const offered = (t) => usable(t) && (CFG.teacherTables || []).indexOf(t.id) === -1 && !(CFG.reservedNotes || {})[t.id];
const hallName = (h) => HALLS.find((q) => q[0] === h)[1], inHall = (h) => ids.filter((i) => !h || i.split(" ")[0] === h);
const freeIn = (h) => inHall(h).reduce((a, i) => a + (offered(tables[i]) ? free(tables[i]) : 0), 0);
const places = (n) => n + (n === 1 ? " volné místo" : n > 1 && n < 5 ? " volná místa" : " volných míst");
// kamera tak, aby se vešla celá skupina stolů a dole zbylo místo na kartu
function frameOf(list, dir, pad) {
  const b = new THREE.Box3(); list.forEach((i) => { const t = tables[i]; b.expandByPoint(D.position.set(t.x - pad, t.base, t.z - pad)); b.expandByPoint(D.position.set(t.x + pad, t.base, t.z + pad)); });
  const c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), tan = Math.tan(22.5 * Math.PI / 180), asp = innerWidth / innerHeight, tall = asp < 1;
  if (tall && list.length > 1) {                            // na výšku se sál otočí: díváme se od baru k pódiu
    const v2 = new THREE.Vector3(0.5, 1, 0.0001).normalize(), d2 = Math.max(z.z * 1.12 / 2 / (tan * asp), z.x * 0.92 / 2 / (tan * 0.7)) + 1.5;
    c.x += d2 * 0.015; return { p: c.clone().addScaledVector(v2, d2), t: c };
  }
  const d = Math.max(z.x / 2 / (tan * asp), z.z / 2 / (tan * 0.62)) + z.z * 0.25 + 1.5, v = new THREE.Vector3(...dir).normalize();
  c.z += d * (tall ? 0.04 : 0.05); if (!tall) c.x -= d * 0.1; return { p: c.clone().addScaledVector(v, d), t: c };
}
function selFly(f, ms) {
  hideGuest(null); seated = false; standing = false; orbit.autoRotate = false; if (mode !== "over") setMode("over");
  const c = camera.clone(); c.position.copy(f.p); c.lookAt(f.t); card();
  fly(f.p.clone(), c.quaternion.clone(), 45, () => { orbit.target.copy(f.t); setMode("over"); orbit.enabled = true; card(); }, ms || 1700);
  document.body.classList.toggle("flying", !!flying);
}
function selAll(ms) { Object.assign(SL, { view: "all", hall: null, id: null }); sel = null; cutPlane.constant = 100; selPaint(); selFly(frameOf(ids, [-0.3, 0.85, 0.8], 2), ms); }
function selHall(h) { Object.assign(SL, { view: "hall", hall: h, id: null }); sel = null; cutPlane.constant = h === "G" ? 100 : 3; selPaint(); selFly(frameOf(inHall(h), [-0.12, 1, 0.62], 1.6)); }
function selTable(id) { Object.assign(SL, { view: "table", hall: id.split(" ")[0], id }); sel = id; cutPlane.constant = SL.hall === "G" ? 100 : 3; selPaint(); selFly(frameOf([id], [-0.2, 1, 0.75], 2.1), 1300); }
function selBack() { if (SL.view === "seat") selTable(SL.id); else if (SL.view === "table") selHall(SL.hall); else selAll(); }
// barevné tečky nad všemi židlemi
function selPaint() {
  const l = []; ids.forEach((id) => { const t = tables[id]; if (id === SOUND) return; const on = SL.id ? SL.id === id : !SL.hall || id.split(" ")[0] === SL.hall; for (let n = 1; n <= t.cap; n++) { const p = seatPos(t, n), f = offered(t) && t.seats.indexOf(n) === -1; l.push({ x: p.x, y: t.base + 1.08, z: p.z, s: on ? (f ? 1 : 0.7) : 0.4, c: f ? (on ? 0x5fe39a : 0x2f6b4a) : 0x3c3f48 }); } });
  if (SL.dots) { scene.remove(SL.dots); SL.dots.dispose(); }
  SL.dots = inst(SL.geo || (SL.geo = new THREE.SphereGeometry(0.2, 12, 9)), SL.mat || (SL.mat = new THREE.MeshBasicMaterial()), l, { recv: false });
  SL.dots.visible = mode === "over"; SL.key = ""; dirty = 4;
}
function buildTags() {
  const box = $("tags"); box.textContent = ""; SL.tags = [];
  const tag = (cls, html, p, fn, label, off) => { const b = document.createElement("button"); b.className = cls; b.innerHTML = html; b.disabled = !!off; if (label) b.setAttribute("aria-label", label); b.addEventListener("click", fn); box.appendChild(b); SL.tags.push({ b, p }); };
  if (SL.view === "all") HALLS.forEach(([h, name]) => { const l = inHall(h), p = new THREE.Vector3(); l.forEach((i) => p.add(D.position.set(tables[i].x, tables[i].base + 2, tables[i].z))); p.divideScalar(l.length); if (h === "G") p.set(X(631), FG + 2, Z(440)); if (h === "VS") p.z = Z(365); tag("big", name + (dataState === "ok" ? "<small>" + places(freeIn(h)) + "</small>" : ""), p, () => selHall(h)); });
  if (SL.view === "hall") inHall(SL.hall).filter((i) => offered(tables[i]) && free(tables[i])).forEach((id) => { const t = tables[id]; tag("", id + (dataState === "ok" ? "<small>" + free(t) + " z " + t.cap + "</small>" : ""), new THREE.Vector3(t.x, t.base + 1, t.z), () => selTable(id), "Stůl " + id + ", volných míst " + free(t)); });
  if (SL.view === "table") { const t = tables[SL.id]; for (let n = 1; n <= t.cap; n++) { const p = seatPos(t, n), off = !offered(t) || t.seats.indexOf(n) !== -1; tag("seat", n, new THREE.Vector3(p.x, t.base + 1.08, p.z), () => go(SL.id, n), "Místo " + n + (off ? ", obsazené" : ", volné"), off); } }
}
function selTags() {
  const k = SL.view + SL.hall + SL.id + dataState; if (k !== SL.key) { SL.key = k; buildTags(); }
  if (SL.dots) SL.dots.visible = mode === "over" && SL.view !== "seat";
  camera.updateMatrixWorld();
  // štítky se nesmí překrývat: níž položený se posune pod ten nad ním
  SL.tags.forEach((q) => { if (!q.w) { q.w = q.b.offsetWidth; q.h = q.b.offsetHeight; } dv.copy(q.p).project(camera); q.v = dv.z < 1; q.x = (dv.x + 1) / 2 * innerWidth; q.y = (1 - dv.y) / 2 * innerHeight; });
  if (SL.view !== "table") { const done = []; SL.tags.slice().sort((a, b) => a.y - b.y).forEach((q) => { for (let i = 0; i < done.length; i++) { const o = done[i]; if (Math.abs(o.x - q.x) < (o.w + q.w) / 2 + 2 && Math.abs(o.y - q.y) < (o.h + q.h) / 2 + 2) { q.y = o.y + (o.h + q.h) / 2 + 3; i = -1; } } done.push(q); }); }
  SL.tags.forEach((q) => { q.b.style.visibility = q.v ? "" : "hidden"; q.b.style.transform = "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px) translate(-50%,-50%)"; });
}
function sheet() {
  const c = $("card"), t = SL.id && tables[SL.id], load = dataState === "load" ? "Načítám volná místa…" : dataState === "err" ? "Obsazenost se nepodařilo načíst." : "";
  $("back").hidden = SL.view === "all";
  $("halls").innerHTML = HALLS.map((h) => '<button data-h="' + h[0] + '" class="' + (SL.hall === h[0] ? "on" : "") + '" aria-pressed="' + (SL.hall === h[0]) + '">' + h[1] + "</button>").join("");
  if (SL.view === "all") c.innerHTML = "<h2>Kde chceš sedět?</h2><p>" + (load || places(freeIn(null)) + ". Vyber sál.") + "</p>";
  else if (SL.view === "hall") c.innerHTML = "<h2>" + hallName(SL.hall) + "</h2><p>" + (load || (freeIn(SL.hall) ? places(freeIn(SL.hall)) + ". Klepni na stůl." : "Všechno je obsazené.")) + "</p>";
  else if (SL.view === "table") c.innerHTML = "<h2>Stůl " + SL.id + "</h2><p>" + (load || places(offered(t) ? free(t) : 0) + ". Klepni na zelenou židli a uvidíš výhled.") + "</p>";
  else if (info) {
    const taken = t.seats.indexOf(seat) !== -1 || !offered(t), tile = (k, n) => { const w = word(info.v[k]); return "<div><b>" + Math.round(info.d[k]) + " m</b><span>" + n + '</span><i class="' + w[0] + '">' + w[1] + "</i></div>"; };
    c.innerHTML = "<h2>Stůl " + SL.id + ", místo " + seat + "</h2><p>" + hallName(SL.hall) + (taken ? ", obsazené" : dataState === "ok" ? ", volné" : "") + '</p><div class="tiles">' + tile("stage", "k pódiu") + tile("floor", "na parket") + tile("screen", "k plátnu") + "</div>" +
      (SL.note ? '<p class="note">Volný prodej začne na začátku ledna, o velkých přestávkách ve škole. Zapamatuj si stůl ' + SL.id + " a místo " + seat + ".</p>" : "") +
      '<div class="acts"><button data-s="back">Jiné místo</button>' + (t.base ? '<button data-s="stand">' + (standing ? "Sednout" : "Postavit se") + "</button>" : "") + (taken ? "" : '<button class="main" data-s="buy">' + "Vstupenka " + (CFG.price || 450) + " Kč</button>") + "</div>";
  }
}
function selInit() {
  $("back").addEventListener("click", selBack);
  $("halls").addEventListener("click", (e) => { const b = e.target.closest("[data-h]"); if (b) selHall(b.dataset.h); });
  $("card").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (!b) return; if (b.dataset.s === "back") selBack(); if (b.dataset.s === "stand") { standing = !standing; sit(sel, seat); } if (b.dataset.s === "buy") { SL.note = !SL.note; card(); } });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !seated && SL.view !== "all" && !flying) selBack(); });
  camera.position.set(70, 95, 120); camera.lookAt(0, 0, 0); setMode("over"); selAll(3000);
  if (KROK[0] && HALLS.some((h) => h[0] === KROK[0])) selHall(KROK[0]); if (tables[Q.get("u")]) selTable(Q.get("u"));
}

/* ---------- VEČER MATURANTA v17: předtančení, šerpování, tanec s rodiči, půlnočka ---------- */
const SHOW = { on: false, i: 0, phase: "intro", T: 0, last: 0, t0: 0, notes: [], pts: 0, res: [], sash: false, kick: 0, slip: 0, given: false, say: "", sayT: 0 };
const ACTS = [
  { name: "Předtančení", song: 0, n: 20, gap: 1.0465, text: "Celý sál se dívá. Když šipka dojede do kroužku, zmáčkni ji." },
  { name: "Šerpování", text: "Třídní čte jména. Až uslyšíš svoje, dojdi si pro šerpu." },
  { name: "Tanec s rodiči", song: 0, n: 12, gap: 1.0465, text: "Teď vyzvi k tanci mámu nebo tátu." },
  { name: "Půlnoční překvapení", song: 1, n: 26, gap: 1, text: "Půlnoc. Hraje disco a celá třída tančí s tebou." }
];
const cast = new THREE.Group(); cast.visible = false; scene.add(cast);
const grads = SEL ? [] : Array.from({ length: 10 }, (_, i) => { const p = person(i % 2 === 1, false), q = sash(i % 2 === 1); p.add(q); p.userData.sash = q; cast.add(p); return p; });
const teacher = person(true, true), gift = sash(true); gift.position.set(0, 0.1, 0.42); teacher.add(gift); cast.add(teacher);
const parents = [person(true, true), person(false, true)]; parents.forEach((p) => { p.children[3].material = solid(0x8a8580, hairMat); cast.add(p); });
const CN = LO ? 70 : 160, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.045), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN), confP = []; conf.frustumCulled = false; conf.visible = false; scene.add(conf);
for (let i = 0; i < CN; i++) { conf.setColorAt(i, new THREE.Color([0xffcf6b, 0xffffff, 0xd01f5b, 0x5fa8ff][i % 4])); confP.push({ x: 0, y: -1, z: 0, v: 1, r: 0 }); }
function confetti(x, z) { confP.forEach((q) => { q.x = x + (Math.random() - 0.5) * 6; q.z = z + (Math.random() - 0.5) * 6; q.y = 3.2 + Math.random() * 3; q.v = 0.8 + Math.random() * 0.9; q.r = Math.random() * 6; }); conf.visible = true; }
const CX = X(FX), CZ = Z(SY), KEYSYM = ["←", "↑", "↓", "→"];
const partner = () => SHOW.i === 2 ? parents[avatars[avaI].lady ? 1 : 0] : avatars[avaI ^ 1].g;
function sashes() {
  avatars.forEach((a) => { a.g.children[4].visible = !SHOW.on || SHOW.sash; });
  movers.forEach((m) => m.g.children.forEach((p) => { const q = p.children.find((c) => c.geometry === sashG); if (q) q.visible = !SHOW.on || SHOW.sash; }));
  grads.forEach((p, i) => { p.userData.sash.visible = SHOW.sash || (SHOW.i === 1 && i < 7); });
}
function startShow(i) {
  if (SHOW.on) showEnd();
  DR.lvl = 0; barfStop(); canvas.style.filter = ""; folk.visible = true; toggle($("bPeople"), true); tpv = true;
  startFree(616, 386, 0, Math.PI / 2); Object.assign(SHOW, { on: true, res: [] }); document.body.classList.add("show"); setAct(i);
}
function setAct(i) {
  Object.assign(SHOW, { i, phase: "intro", T: 0, last: performance.now(), notes: [], pts: 0, sash: i > 1, given: false, kick: 0, slip: 0 });
  cast.visible = true; gift.visible = true; conf.visible = false; document.body.classList.remove("rytm", "jdu"); sashes(); card(); dirty = 4;
}
function showEnd() {
  SHOW.on = false; cast.visible = false; conf.visible = false; avatars.forEach((a) => { a.g.visible = false; }); movers.forEach((m) => { m.g.visible = true; });
  document.body.classList.remove("show", "rytm", "jdu"); sashes(); FR.snap = true;
}
function showAct(a) {
  if (a === "ava") { avatars.forEach((q) => { q.g.visible = false; }); avaI = (avaI + 1) % avatars.length; dirty = 4; return; }
  if (a === "end") { showEnd(); return startFree(600, 424, 0, 0); }
  if (a === "again") return setAct(SHOW.i);
  if (a === "restart") return startShow(0);
  if (a === "next") { if (SHOW.i < 3) return setAct(SHOW.i + 1); SHOW.phase = "final"; sfx("win"); confetti(CX, CZ); return card(); }
  if (a !== "go") return;
  const A = ACTS[SHOW.i], now = performance.now(); SHOW.last = now;
  if (SHOW.i === 1) {
    SHOW.phase = "walk"; document.body.classList.add("jdu"); Object.keys(keys).forEach((k) => { keys[k] = 0; });
    Object.assign(FR, { x: 616, y: 386, h: 0, last: now, snap: true, jx: 0, jy: 0, dir: -Math.PI / 2, face: -Math.PI / 2 }); yaw = Math.PI / 2; pitch = 0; fov = innerWidth < innerHeight ? 78 : 66;
    marker.position.set(X(565), 0, CZ); sfx("clap"); banner("Teď jsi na řadě", "Třídní právě přečetla tvoje jméno."); return card();
  }
  SHOW.phase = "play"; SHOW.t0 = now + 3200; SHOW.pts = 0; SHOW.say = "Připrav se"; SHOW.sayT = now + 2600;
  let k = -1; SHOW.notes = Array.from({ length: A.n }, (_, i) => { let q = Math.floor(Math.random() * 4); if (q === k) q = (q + 1) % 4; k = q; return { t: SHOW.t0 + (i + 1) * A.gap * 1000, k: q, r: 0 }; });
  if (AU.song !== 2) { AU.song = A.song; AU.step = 0; if (AU.ctx) AU.next = AU.ctx.currentTime + 3.2; songLabel(); }
  document.body.classList.add("rytm"); card();
}
function hit(k) {
  if (SHOW.phase !== "play") return; const now = performance.now(); let b = null;
  SHOW.notes.forEach((n) => { if (!n.r && Math.abs(n.t - now) < 380 && (!b || Math.abs(n.t - now) < Math.abs(b.t - now))) b = n; }); if (!b) return;
  const d = Math.abs(b.t - now); SHOW.sayT = now + 600;
  if (b.k !== k) { b.r = -1; SHOW.slip = 1; SHOW.say = "Vedle"; sfx("bad"); return; }
  b.r = d < 150 ? 2 : 1; SHOW.pts += b.r; SHOW.kick = b.r; SHOW.say = b.r === 2 ? "Skvěle" : "Dobře"; sfx("ok");
}
function finishAct() {
  const p = Math.round(SHOW.pts / (ACTS[SHOW.i].n * 2) * 100); SHOW.res[SHOW.i] = p; SHOW.phase = "result"; SHOW.T = 0; document.body.classList.remove("rytm"); sfx("clap"); if (p >= 55) confetti(CX, CZ); card();
}
function showCard() {
  const A = ACTS[SHOW.i], c = $("card"), p = SHOW.res[SHOW.i], b = (a, t, m) => '<button class="btn' + (m ? " main" : "") + '" data-a="sh-' + a + '">' + t + "</button>", row = (h) => '<div class="rowb" style="margin-top:12px">' + h + "</div>";
  if (SHOW.phase === "intro") c.innerHTML = "<h2>" + A.name + "</h2><p>" + (SHOW.i + 1) + ". část ze 4. " + A.text + "</p>" + row(b("go", "Začít", 1) + b("ava", "Postava") + b("end", "Odejít"));
  else if (SHOW.phase === "walk") c.innerHTML = "<h2>Šerpování</h2><p>Dojdi k třídní, stojí před pódiem u růžové značky.</p>";
  else if (SHOW.phase === "result") c.innerHTML = "<h2>" + (SHOW.i === 1 ? "Šerpa je tvoje" : p + " %") + "</h2><p>" + (SHOW.i === 1 ? "Oficiálně maturant. Sál tleská." : p >= 85 ? "Sál stojí a tleská." : p >= 55 ? "Povedlo se, potlesk je zasloužený." : "Pár kroků uteklo, ale nikdo si toho nevšiml.") + "</p>" + row(b("next", SHOW.i < 3 ? "Dál: " + ACTS[SHOW.i + 1].name : "Konec večera", 1) + b("again", "Znovu"));
  else if (SHOW.phase === "final") { const r = SHOW.res.filter((q, i) => i !== 1 && q !== undefined), m = r.length ? Math.round(r.reduce((x, y) => x + y, 0) / r.length) : 0; c.innerHTML = "<h2>Večer je za tebou</h2><p>Taneční forma: " + m + " %. Uvidíme se 30. 1. v Ideonu.</p>" + row(b("restart", "Hrát znovu", 1) + b("end", "Chodit volně")); }
  else c.innerHTML = "";
}
function drawNotes(now) {
  const c = $("rytC"), g = c.getContext("2d"), w = c.width, h = c.height, tx = 90; g.clearRect(0, 0, w, h);
  g.fillStyle = "rgba(10,7,16,.8)"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle";
  g.strokeStyle = "#ffcf6b"; g.lineWidth = 6; g.beginPath(); g.arc(tx, h / 2, 42, 0, 7); g.stroke();
  SHOW.notes.forEach((n) => { const x = tx + (n.t - now) * 0.3; if (n.r > 0 || x < -40 || x > w + 40) return; g.fillStyle = n.r < 0 ? "#6b5560" : "#f3ead6"; g.beginPath(); g.arc(x, h / 2, 34, 0, 7); g.fill(); g.fillStyle = "#140d18"; g.font = "700 40px Montserrat, Arial, sans-serif"; g.fillText(KEYSYM[n.k], x, h / 2 + 2); });
  $("rytT").textContent = now < SHOW.sayT ? SHOW.say : ""; $("rytP").textContent = SHOW.pts + " b.";
}
// scéna tance: moje dvojice uprostřed, ostatní v kruhu nebo v řadách
function danceScene(T, go) {
  const av = avatars[avaI], pg = partner(), disco = SHOW.i === 3, k = SHOW.kick, sl = SHOW.slip;
  movers.forEach((m, i) => { m.g.visible = !disco && i < 8; if (!m.g.visible) return; const a = i / 8 * Math.PI * 2 + T * 0.28, r = 2.6 + Math.sin(T * 0.6) * 0.2; m.g.position.set(CX + Math.cos(a) * r, 0.03 + Math.abs(Math.sin(T * 3)) * 0.03, CZ + Math.sin(a) * r); m.g.rotation.y = go ? T * 1.5 + i : -a; });
  teacher.visible = false; parents.forEach((p) => { p.visible = p === pg; });
  grads.forEach((p, i) => { p.visible = disco; if (!disco) return; const row = Math.floor(i / 5); p.position.set(CX - 1.4 - row * 1.3, Math.abs(Math.sin(T * Math.PI)) * 0.09 * (go ? 1 : 0.2), CZ + (i % 5 - 2) * 1.25 + (row ? 0.5 : 0) + Math.sin(T * Math.PI / 2) * 0.25); p.rotation.y = Math.PI / 2 + (go ? Math.sin(T * Math.PI) * 0.35 : 0); });
  avatars.forEach((a) => { a.g.visible = a === av || a.g === pg; }); av.legs.forEach((l, i) => { l.rotation.x = go ? Math.sin(T * 6 + i * Math.PI) * 0.22 : 0; });
  if (disco) {
    const up = go ? -1.7 - Math.abs(Math.sin(T * Math.PI)) * 0.9 - k * 0.2 : -0.2; pg.position.set(CX + 0.5, Math.abs(Math.sin(T * Math.PI)) * 0.07, CZ + 1.15); pg.rotation.set(0, Math.PI / 2 + Math.sin(T * Math.PI) * 0.3, 0);
    av.g.position.set(CX + 0.7, Math.abs(Math.sin(T * Math.PI)) * 0.08 + k * 0.09, CZ - 0.1); av.g.rotation.set(sl * 0.35, Math.PI / 2 + (go ? Math.sin(T * Math.PI) * 0.35 : 0) + k * k * 1.57, 0);
    av.arms[0].rotation.set(up, 0, -0.15); av.arms[1].rotation.set(go ? -1.7 - Math.abs(Math.cos(T * Math.PI)) * 0.9 : -0.2, 0, 0.15);
  } else {
    const w = go ? T * 1.5 : T * 0.15, dx = Math.sin(w), dz = Math.cos(w), y = 0.03 + Math.abs(Math.sin(T * 3)) * 0.03 + k * 0.03;
    av.g.position.set(CX - dx * 0.33, y, CZ - dz * 0.33); av.g.rotation.set(sl * 0.25, w, sl * 0.12); pg.position.set(CX + dx * 0.33, y, CZ + dz * 0.33); pg.rotation.set(0, w + Math.PI, 0);
    av.arms[0].rotation.set(-1.25, 0, 0.1); av.arms[1].rotation.set(-1.45, 0, -0.1);
  }
  const o = avatars[avaI ^ 1]; if (o.g === pg) { o.arms[0].rotation.set(disco ? -2.2 : -1.25, 0, 0.1); o.arms[1].rotation.set(disco ? -2.2 : -1.45, 0, -0.1); }
}
function sashScene(T) {
  const av = avatars[avaI], q = SHOW.phase === "gift" ? T : SHOW.phase === "result" ? 9 : 0;
  movers.forEach((m) => { m.g.visible = false; }); parents.forEach((p) => { p.visible = false; });
  grads.forEach((p, i) => { p.visible = true; const south = i % 2; p.position.set(X(570 + Math.floor(i / 2) * 9), 0, Z(south ? 407 : 365)); p.rotation.set(0, south ? Math.PI : 0, Math.sin(performance.now() / 900 + i) * 0.02); });
  teacher.visible = true; teacher.position.set(X(557), 0, CZ); teacher.rotation.set(q > 0.5 && q < 2 ? 0.14 : 0, Math.PI / 2, 0);
  if (SHOW.phase === "walk") return; avatars.forEach((a) => { a.g.visible = a === av; });
  const turn = Math.max(0, Math.min(1, (q - 2) / 0.8)), cheer = Math.max(0, Math.min(1, (q - 2.6) / 0.5));
  av.g.position.set(X(q ? 563.5 : 616), cheer * Math.abs(Math.sin(performance.now() / 260)) * 0.06, CZ); av.g.rotation.set(0, -Math.PI / 2 + turn * Math.PI, 0);
  av.legs.forEach((l) => { l.rotation.x = 0; }); av.arms[0].rotation.set(-2.7 * cheer, 0, -0.12 - cheer * 0.2); av.arms[1].rotation.set(-2.7 * cheer, 0, 0.12 + cheer * 0.2);
}
function showCam(px, py, pz, tx, ty, tz) { camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz); const f = innerWidth < innerHeight ? 74 : 54; if (camera.fov !== f) { camera.fov = f; camera.updateProjectionMatrix(); } fov = f; }
function showStep(now) {
  const dt = Math.min(0.25, Math.max(0, (now - SHOW.last) / 1000)); SHOW.last = now; SHOW.T += dt; dirty = Math.max(dirty, 2);
  SHOW.kick = Math.max(0, SHOW.kick - dt * 2.6); SHOW.slip = Math.max(0, SHOW.slip - dt * 2.4); marker.visible = SHOW.phase === "walk";
  if (conf.visible) { confP.forEach((q, i) => { if (q.y > 0.05) { q.y -= q.v * dt; q.r += dt * 4; } D.position.set(q.x + Math.sin(q.r) * 0.1, Math.max(0.05, q.y), q.z); D.rotation.set(q.r, q.r * 0.7, 0); D.scale.setScalar(1); D.updateMatrix(); conf.setMatrixAt(i, D.matrix); }); conf.instanceMatrix.needsUpdate = true; }
  if (SHOW.i === 1 && SHOW.phase !== "final") {
    sashScene(SHOW.T);
    if (SHOW.phase === "walk") {
      marker.rotation.y = now / 700; if (FR.x < 567 && Math.abs(FR.y - 386) < 12) { SHOW.phase = "gift"; SHOW.T = 0; document.body.classList.remove("jdu"); FR.jx = FR.jy = 0; card(); } else return false;
    }
    if (SHOW.phase === "gift") {
      if (SHOW.T > 1.5 && !SHOW.given) { SHOW.given = true; SHOW.sash = true; gift.visible = false; sashes(); sfx("win"); sfx("clap"); confetti(X(563), CZ); banner("Šerpa je tvoje", "Od téhle chvíle oficiálně maturant."); }
      if (SHOW.T > 5) { SHOW.phase = "result"; card(); }
    }
    if (SHOW.phase === "intro") showCam(X(622), 2.5, CZ + 1.4, X(565), 1.1, CZ); else { const a = 0.75 - Math.min(5, SHOW.T) * 0.1; showCam(X(561) + Math.cos(a) * 2.7, 1.75, CZ + Math.sin(a) * 2.3, X(561), 1.2, CZ); }
    return true;
  }
  const go = SHOW.phase === "play" && now > SHOW.t0 - 100, T = SHOW.phase === "play" ? Math.max(0, (now - SHOW.t0) / 1000) : SHOW.T; danceScene(T, go || SHOW.phase === "final");
  const a = SHOW.i === 3 ? Math.sin(SHOW.T * 0.22) * 0.55 : SHOW.T * 0.13 + 0.5, r = SHOW.i === 3 ? 4.9 : 5.1; showCam(CX + Math.cos(a) * r, SHOW.i === 3 ? 2.2 : 2.7, CZ + Math.sin(a) * Math.min(r, 4.6), CX, innerWidth < innerHeight ? 0.7 : 1, CZ);
  if (SHOW.phase === "play") {
    if (Q.get("auto") === "1") SHOW.notes.forEach((n) => { if (!n.r && now >= n.t - 60) hit(n.k); });
    SHOW.notes.forEach((n) => { if (!n.r && now - n.t > 380) { n.r = -1; SHOW.slip = 0.6; SHOW.say = "Uteklo"; SHOW.sayT = now + 500; } });
    drawNotes(now); if (now > SHOW.notes[SHOW.notes.length - 1].t + 900) finishAct();
  }
  return true;
}
if ($("ryt")) $("ryt").addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-k]"); if (b) { e.preventDefault(); hit(+b.dataset.k); } });
addEventListener("keydown", (e) => {
  if (!SHOW.on || mode !== "free" || /SELECT|INPUT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
  const own = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.key === "Escape") { own(); return showAct("end"); }
  if (SHOW.phase === "walk") { if (/^(KeyV|KeyC|KeyB|KeyE|KeyG)$/.test(e.code)) own(); return; }
  if (e.code === "KeyM") return;
  const k = { ArrowLeft: 0, KeyA: 0, ArrowUp: 1, KeyW: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 }[e.code || e.key];
  if (k !== undefined) { own(); if (!e.repeat) hit(k); }
}, true);

/* ---------- REÁLNÝ VZHLED v19: odrazy, živé stíny, záře, disco koule ---------- */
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
const galC = new THREE.Group(); scene.add(galC);
if (T.carpet) [[H.x0, H.y0, RAIL_W, RAIL_S], [RAIL_E, H.y0, H.x1, RAIL_S], [H.x0, RAIL_S, H.x1, 457]].forEach((r) => slab(r[0], r[1], r[2], r[3], FG - 0.02, FG + 0.005, carpet, { to: galC }));
// měkký stín pod každým stolem
(() => {
  const t = canvasTex(128, 64, (g) => { g.clearRect(0, 0, 128, 64); g.filter = "none"; for (let i = 0; i < 16; i++) { g.fillStyle = "rgba(0,0,0,.055)"; g.beginPath(); g.ellipse(64, 32, 62 - i * 1.9, 31 - i * 1.1, 0, 0, 7); g.fill(); } });
  const g = new THREE.PlaneGeometry(TL + 1.3, TW + 1.5); g.rotateX(-Math.PI / 2);
  inst(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.8 }), ids.map((id) => ({ x: tables[id].x, y: tables[id].base + 0.012, z: tables[id].z, ry: tables[id].v ? Math.PI / 2 : 0 })), { recv: false });
})();
// prostření: talíř a sklenička u každého místa
if (HI) {
  const gl = [], pt = [];
  ids.forEach((id) => { const t = tables[id]; if (id === SOUND) return; for (let n = 1; n <= 8; n++) { const p = seatPos(t, n), a = Math.sin(p.ry), b = Math.cos(p.ry); pt.push({ x: p.x + a * (0.41 - (t.tuck || 0)), y: t.base + 0.748, z: p.z + b * (0.41 - (t.tuck || 0)) }); gl.push({ x: p.x + a * (0.53 - (t.tuck || 0)) + b * 0.14, y: t.base + 0.742, z: p.z + b * (0.53 - (t.tuck || 0)) - a * 0.14 }); } });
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
if (SHOWY && HI && SEL) { const l = []; for (let i = 0; i < 520; i++) l.push({ x: xL + Math.random() * W, y: 0.5 + Math.random() * 6.5, z: zN + Math.random() * (zS - zN) }); dust = halo(l, 0.04, 0xffdcae, 0.26, inside); }
// zrcadlení v naleštěném parketu
let mirror = null, frameId = 0;
if (SHOWY && !LOWQ && T.parquetN) {
  mirror = new Reflector(new THREE.PlaneGeometry(68 * S, 70 * S), { textureWidth: MOBILE ? 512 : 1024, textureHeight: MOBILE ? 320 : 640, clipBias: 0.003, shader: { name: "parket",
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tN: { value: null }, uG: { value: 1 } },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform sampler2D tN; uniform float uG; varying vec4 vU; varying vec3 vW; void main(){ vec2 u = vU.xy / vU.w; vec2 n = texture2D(tN, vec2(vW.x, -vW.z) / 3.4).xy * 2.0 - 1.0; u += n * 0.014; vec3 c = vec3(0.0); float s = 0.0; for (int i = -3; i <= 3; i++) { for (int j = -1; j <= 1; j++) { float w = 1.0 / (1.0 + float(i * i) * 0.35 + float(j * j)); c += min(texture2D(tDiffuse, u + vec2(float(j) * 0.0022, float(i) * 0.0046)).rgb, vec3(4.0)) * w; s += w; } } vec3 V = normalize(cameraPosition - vW); float f = 0.1 + 0.62 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0); gl_FragColor = vec4(c / s, min(0.95, f * uG));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" } });
  mirror.material.transparent = true; mirror.material.depthWrite = false; mirror.material.uniforms.tN.value = T.parquetN; mirror.rotation.x = -Math.PI / 2; mirror.position.set(X(590), 0.036, Z(386)); mirror.visible = false; scene.add(mirror);
  const ob = mirror.onBeforeRender; let last = -1; mirror.onBeforeRender = (r, sc, cam) => { if (last === frameId) return; last = frameId; const d = dots.visible, h = MOBILE ? seatedMeshes.concat(chairMesh) : []; h.forEach((m) => { m.visible = false; }); ob.call(mirror, r, sc, cam); h.forEach((m) => { m.visible = true; }); dots.visible = d; };
}
let puddle = null, rain = null;
if (SHOWY && !LOWQ) {
  const pw = 150 * S, ph = 150 * S; puddle = new Reflector(new THREE.PlaneGeometry(pw, ph), { textureWidth: MOBILE ? 384 : 1024, textureHeight: MOBILE ? 320 : 640, clipBias: 0.003, shader: { name: "dlazba",
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uW: { value: 0.55 }, uT: { value: 0 } },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU = textureMatrix * vec4(position, 1.0); vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform float uW, uT; varying vec4 vU; varying vec3 vW; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ vec2 p = vW.xz; float a = n(p * 0.55) * 0.65 + n(p * 1.7) * 0.35, pud = smoothstep(0.78 - uW * 0.5, 0.86 - uW * 0.5, a); vec2 r = (vec2(n(p * 9.0 + uT * 1.6), n(p * 9.0 - uT * 1.3 + 7.0)) - 0.5) * 0.02 * uW; vec2 u = vU.xy / vU.w + r + (1.0 - pud) * (vec2(h(floor(p * 60.0)), h(floor(p * 60.0) + 3.0)) - 0.5) * 0.005; vec3 c = vec3(0.0); float s = 0.0; for (int i = -2; i <= 2; i++) { float w = 1.0 / (1.0 + float(i * i) * 0.5); c += min(texture2D(tDiffuse, u + vec2(0.0, float(i) * mix(0.014, 0.002, pud))).rgb, vec3(4.0)) * w; s += w; } vec3 V = normalize(cameraPosition - vW); float f = 0.06 + 0.9 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.4); float e = smoothstep(0.0, 2.0, 11.4 - abs(vW.x)); gl_FragColor = vec4(c / s, clamp(f * (pud + 0.35 * (1.0 - pud)) * smoothstep(0.0, 0.25, uW) * e * smoothstep(2.68, 2.85, abs(vW.x)), 0.0, 0.92));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" } });
  puddle.material.transparent = true; puddle.material.depthWrite = false; puddle.rotation.x = -Math.PI / 2; puddle.position.set(X(631), GL + 0.03, Z(678)); puddle.visible = false; scene.add(puddle);
  // kaluž světla pod každou lampou
  [606, 656].forEach((x) => [625, 665, 705, 745].forEach((y) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: softT, color: 0xff9fc4, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); q.rotation.x = -Math.PI / 2; q.position.set(X(x), GL + 0.045, Z(y)); arrive.add(q); }));
  const RN = MOBILE ? 260 : 700, rp = new Float32Array(RN * 6); for (let i = 0; i < RN; i++) { const x = X(631) + (Math.random() - 0.5) * 24, y = GL + Math.random() * 8, z = Z(612) + Math.random() * 24; rp.set([x, y, z, x + 0.015, y + 0.32, z], i * 6); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3)); rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaebfe0, transparent: true, opacity: 0.22, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
}
function stepWet(dt) {
  if (!puddle) return; const on = mode !== "over" && GFX.mirror && camera.position.z > Z(560) && camera.position.y > GL + 0.1; puddle.visible = on && GFX.wet > 0.02; rain.visible = on && GFX.wet > 0.6; puddle.material.uniforms.uW.value = GFX.wet; puddle.material.uniforms.uT.value += dt;
  if (rain.visible && !still) { const a = rain.geometry.attributes.position, p = a.array, v = 9 * dt; for (let i = 0; i < p.length; i += 6) { p[i + 1] -= v; p[i + 4] -= v; if (p[i + 1] < GL) { p[i + 1] += 8; p[i + 4] += 8; } } a.needsUpdate = true; }
}
// živé stíny: každý snímek se obnoví jedno světlo, hlavní stín sálu zůstává nehybný
const DYN = { on: !LOWQ && SHOWY, i: 0, m: [], cast: false, me: null };
if (DYN.on) {
  const people = [].concat(movers.map((m) => m.g), band, walkers.map((w) => w.g), avatars.map((a) => a.g), talkers, [cast]);
  people.forEach((g) => g.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material !== eyeM) DYN.m.push(o); }));
  DYN.me = new THREE.SpotLight(0xffe0b8, 0, 7, 0.78, 0.9, 2); scene.add(DYN.me, DYN.me.target);
  const dl = danceL[danceL.length - 1]; (HI ? [[stageL, 1024], [dl, 2048], [DYN.me, 1024]] : [[dl, 1024], [DYN.me, 512]]).forEach(([l, n]) => { l.castShadow = true; l.shadow.mapSize.set(n, n); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.025; l.shadow.radius = HI ? 4 : 2.5; l.shadow.camera.near = 0.3; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; });
  dl.intensity = HI ? 165 : 145; dl.angle = 0.7; dl.color.set(0xffd2a0); dl.position.set(X(606), 7.2, Z(374)); key.shadow.radius = 2.5; key.shadow.autoUpdate = false; key.shadow.needsUpdate = true;
}
function dynCast(on) { if (DYN.cast !== on) { DYN.cast = on; DYN.m.forEach((o) => { o.castShadow = on; }); } }
function stepReal(t) {
  stepMood(t); frameId++; stepWet(Math.min(0.1, Math.max(0, t - (stepReal.t || t)))); stepReal.t = t; if (dots && (!still || !dots.userData.ok)) { stepDots(t); dots.userData.ok = 1; }
  if (dust) dust.position.set(Math.sin(t * 0.11) * 0.5, Math.sin(t * 0.17) * 0.25, Math.cos(t * 0.09) * 0.5);
  const px = camera.position.x / S + 631, py = camera.position.z / S + 422;
  if (mirror) mirror.visible = GFX.mirror && mode !== "over" && camera.position.y > 0.1 && px > 494 && px < 768 && py > 309 && py < 457;
  galC.visible = mode !== "over";
  if (!DYN.on) return;
  const fr = mode === "free" && avatars.some((a) => a.g.visible); DYN.me.intensity = fr ? 12 : 0;
  if (fr) { const a = avatars[avaI].g.position; DYN.me.position.set(a.x + 0.75, a.y + 2.9, a.z + 0.45); DYN.me.target.position.set(a.x, a.y, a.z); }
  if (renderer.shadowMap.needsUpdate) { dynCast(false); key.shadow.needsUpdate = true; return; }
  if (mode === "over" && still) return;
  dynCast(true); const dl = danceL[danceL.length - 1], l = HI ? (fr ? [stageL, DYN.me, dl, DYN.me] : [stageL, dl]) : (fr ? [DYN.me, dl] : [dl]); l[DYN.i++ % l.length].shadow.needsUpdate = true; renderer.shadowMap.needsUpdate = true;
}
// odrazy v kovu, skle a laku se vyfotí přímo ze sálu
function captureEnv() {
  if (LOWQ) return; const m0 = marks.visible; marks.visible = false; inside.visible = true; if (dots) dots.visible = false;
  const rt = new THREE.WebGLCubeRenderTarget(MOBILE ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(0.1, 90, rt); c.position.set(X(612), 2.6, Z(392)); scene.add(c); c.update(renderer, scene); scene.remove(c);
  const env = new THREE.PMREMGenerator(renderer).fromCubemap(rt.texture).texture; rt.dispose();
  const seen1 = new Set(), set = (m) => { if (!m || seen1.has(m)) return; seen1.add(m); if (m.envMap === envTex) { m.envMap = env; m.envMapIntensity *= 1.7; m.needsUpdate = true; } };
  scene.traverse((o) => { if (o.material) [].concat(o.material).forEach(set); }); Object.values(matCache).forEach(set); set(silkMat);
  marks.visible = m0; if (dots) dots.visible = true;
}
const LENS0 = SHOWY && (!LOWQ || Q.get("cocka") === "1");
const GFX = { mirror: !!mirror, ao: null, wet: 0.5, eve: 0.5, haze: 0.5, dof: !!LENS0, dofU: false, bloom: true, fps: 0 };

/* OBJEKTIV v36 */
// scéna se vykreslí i s hloubkou, dálka se rozostří v malém rozlišení a složí zpátky; hráč a blízké stoly zůstanou ostré
const LENS = (() => {
  if (!SHOWY || (LOWQ && Q.get("cocka") !== "1") || !renderer.capabilities.isWebGL2) return null;
  const gl = renderer.getContext(); if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;
  const HF = THREE.HalfFloatType, rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: MOBILE ? 2 : 4 }), a = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), b = a.clone(); rt.depthTexture = new THREE.DepthTexture(4, 4);
  const U = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, tA: { value: a.texture }, tB: { value: b.texture }, uF: { value: 3 }, uK: { value: 0 }, uP: { value: new THREE.Vector2(1, 1) }, uR: { value: new THREE.Vector2(0, 0) }, uCA: { value: 0 }, uT: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector2(camera.near, camera.far) } };
  const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", COC = "uniform sampler2D tD; uniform vec2 uN; uniform float uF, uK; float coc(vec2 p){ float d = texture2D(tD, p).x, z = uN.x * uN.y / (uN.y - d * (uN.y - uN.x)); return smoothstep(uF + 3.0, uF + 21.0, z) * uK; }\n";
  const M = (f) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: "varying vec2 v;\n" + f, depthTest: false, depthWrite: false }));
  const qA = M(COC + "uniform sampler2D tC; uniform vec2 uP; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -0.5 : 0.5, i == 0 || i == 2 ? -0.5 : 0.5); c += min(texture2D(tC, v + o * uP).rgb, vec3(5.0)); } gl_FragColor = vec4(c * 0.25, coc(v)); }");
  const qB = M("#define N " + (MOBILE ? 12 : 20) + "\nuniform sampler2D tA; uniform vec2 uR; void main(){ vec4 c = texture2D(tA, v); vec3 s = c.rgb; float w = 1.0; for (int i = 1; i <= N; i++) { float f = float(i), r = sqrt(f / float(N)), a = f * 2.39996; vec4 q = texture2D(tA, v + vec2(cos(a), sin(a)) * r * uR * c.a); float k = (q.a >= c.a * 0.7 ? 1.0 : q.a + 0.01) * (1.0 + 0.35 * dot(q.rgb, vec3(0.33))); s += q.rgb * k; w += k; } gl_FragColor = vec4(s / w, c.a); }");
  const qC = M(COC + "uniform sampler2D tC, tB; uniform float uCA; uniform vec3 uT; void main(){ vec2 d = v - 0.5, o; float e = dot(d, d) * 4.0, k = uK > 0.01 ? smoothstep(0.03, 0.4, coc(v)) : 0.0; o = d * e * uCA; vec3 c; c.g = mix(texture2D(tC, v).g, texture2D(tB, v).g, k); c.r = mix(texture2D(tC, v + o).r, texture2D(tB, v + o).r, k); c.b = mix(texture2D(tC, v - o).b, texture2D(tB, v - o).b, k); c = c * (1.0 + uT * e * 0.3) + uT * e * 0.006; gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}");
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

/* ---------- vykreslování ---------- */
let composer = null;
if (!MOBILE && (!still || KV === "vysoka")) {
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LENS ? 0 : 4 }));
  composer.addPass(LENS ? { enabled: true, needsSwap: false, clear: false, renderToScreen: false, setSize() {}, dispose() {}, render(r, wb, rb) { LENS.draw(rb); } } : new RenderPass(scene, camera));
  if (SHOWY && Q.get("ao") === "1") {                  // jemné ztmavení v koutech a pod nábytkem
    const ao = GFX.ao = new GTAOPass(scene, camera, 4, 4); ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = 0.85;
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    const hid = []; ao.overrideVisibility = () => { hid.length = 0; scene.traverse((o) => { if (o.visible && (o.isPoints || o.isSprite || (o.isMesh && o.material.transparent && !o.children.length))) { hid.push(o); o.visible = false; } }); }; ao.restoreVisibility = () => { hid.forEach((o) => { o.visible = true; }); };
    composer.addPass(ao);
  }
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.38, 0.6, 0.9)); composer.addPass(new OutputPass());
}
function resize() { dirty = 3; const w = host.clientWidth, h = host.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio(ratio); composer.setSize(w, h); } if (LENS) LENS.size(w * ratio, h * ratio); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();
/* ZKOUŠKA v30 */
const HYB = Q.get("hybat") === "1"; if (HYB) { addEventListener("error", (e) => { document.title = "CHYBA " + e.message + " @" + e.lineno; }); setInterval(() => { if (!/^CHYBA/.test(document.title)) { const w = figs.filter((f) => f.kind === "walk"); document.title = "snimek " + frameId + " | hrac " + FR.x.toFixed(1) + "," + FR.y.toFixed(1) + " | jde " + w.filter((f) => f.wk > 0.5).length + "/" + w.length + " | vrstva " + figs.filter((f) => f.lon).length + " | vravora " + figs.filter((f) => f.sg).length + " | v " + (FR.v || 0).toFixed(2) + " krok " + figs.filter((f) => f.g === avatars[avaI].g).map((f) => (f.wk || 0).toFixed(2) + "x" + (f.lts || 0).toFixed(2)).join() + " | NaN " + figs.filter((f) => f.lb && f.lb.some && f.lb.some((b) => b && isNaN(b.quaternion.x))).length; } }, 1000); }
const clock = new THREE.Clock(); let frames = 0, tF = 0, slow = 0;
function loop() {
  requestAnimationFrame(loop); if (document.hidden) { tF = 0; return; }
  const t = still ? 2 : clock.getElapsedTime(), now = performance.now();
  if (walk) stepWalk(now);
  else if (flying) {
    const f = flying, k = Math.min(1, (now - f.t0) / f.len), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const u = 1 - e; camera.position.set(0, 0, 0).addScaledVector(f.p0, u * u).addScaledVector(f.mid, 2 * u * e).addScaledVector(f.p, e * e); camera.quaternion.slerpQuaternions(f.q0, f.q, e); camera.fov = f.f0 + (f.f - f.f0) * e + (f.far > 9 ? 11 * Math.sin(Math.PI * e) : 0); camera.updateProjectionMatrix();
    if (k === 1) { flying = null; document.body.classList.remove("flying"); f.done(); }
  } else if (mode === "seat") {
    const br = still || CALM ? 0 : 1; camera.quaternion.setFromEuler(E.set(pitch + br * Math.sin(t * 0.9) * 0.0022, yaw + br * Math.sin(t * 0.37) * 0.004, 0)); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * 0.25; camera.updateProjectionMatrix(); }
  } else if (mode === "free") stepFree(now);
  else if (mode === "over") orbit.update();
  if (still && !flying) { if (dirty <= 0) return; dirty--; }
  if (folk.visible) {
    if (!SHOW.on) movers.forEach((m) => { m.g.position.set(m.x + (m.ox || 0) + Math.sin(t * 0.3 + m.ph) * 0.45, 0.03 + Math.abs(Math.sin(t * 2.4 + m.ph)) * 0.03, m.z + (m.oz || 0) + Math.cos(t * 0.27 + m.ph) * 0.45); m.g.rotation.y = t * m.sp + m.ph; m.g.visible = mode === "over" || Math.hypot(m.g.position.x - camera.position.x, m.g.position.z - camera.position.z) > 0.95 || camera.position.y > 2.6; });
    if (!still) { stepCrowd(Math.min(0.1, Math.max(0, (now - (loop.last || now)) / 1000))); talkers.forEach((p, i) => { p.rotation.z = LIDE ? 0 : Math.sin(t * 1.1 + i * 1.7) * 0.022; }); }
    band.forEach((b, i) => { b.rotation.z = Math.sin(t * 2.2 + i) * 0.035; });
  }
  if (ring.visible) { ring.material.opacity = 0.45 + Math.sin(t * 3) * 0.12; }
  loop.last = now;
  if (LIDE) stepPeople(still ? 0 : Math.min(0.1, clockP.getDelta()), t);
  flashes.forEach((q) => { const on = !still && folk.visible && (t + q.ph) % 6.5 < 0.13; q.fl.visible = on; if (q.li) q.li.intensity = on ? 60 : 0; });
  danceL.forEach((l, i) => l.target.position.set(X(FX) + Math.sin(t * 0.5 + i * 2.1) * 4, 0, Z(SY) + Math.cos(t * 0.42 + i * 2.1) * 3.6));
  beams.children.forEach((b, i) => { b.rotation.z = 1.22 + Math.sin(t * 0.6 + i) * 0.1; });
  if (SEL) selTags();
  stepReal(t);
  if (LENS) LENS.step(still ? 0 : Math.min(0.1, (now - (LENS.t || now)) / 1000), now), LENS.t = now;
  if (composer) composer.render(); else if (LENS && !LENS.off) LENS.draw(null); else renderer.render(scene, camera);
  // když to zařízení nestíhá, uber kvalitu
  frames++; if (!tF) { tF = now; frames = 0; } else if (!HYB && now - tF > 2500) { const fps = frames * 1000 / (now - tF); tF = now; frames = 0; GFX.fps = Math.round(fps); if (window.__fps) window.__fps(); if (!still && LENS && GFX.dof && fps < (GFX.dofU ? 24 : 42)) { GFX.dof = false; LENS.off = !composer; if (window.__dof) window.__dof(); } else if (!still && GFX.ao && GFX.ao.enabled && fps < 42) GFX.ao.enabled = false; else if (!still && GFX.mirror && fps < 32) GFX.mirror = false; else if (!still && fps < 26) { slow++; if (slow === 1 && VOL.cone) VOL.cone.count = Math.ceil(VOL.cone.count / 2); if (slow === 2) DYN.on = false; if (composer) composer = null; else if (slow < 4) ratio = Math.max(0.8, ratio * 0.75); else if (fps < 14) still = true; resize(); } }
}

/* ---------- data ---------- */
function jsonp(params) {
  return new Promise((res) => {
    const cb = "__poh" + Date.now() + Math.floor(Math.random() * 1e5), s = document.createElement("script"), to = setTimeout(() => fin(null), 30000);
    function fin(d) { clearTimeout(to); s.remove(); window[cb] = () => {}; res(d); }
    window[cb] = fin; s.onerror = () => fin(null);
    s.src = CFG.api + "?" + new URLSearchParams(params) + "&callback=" + cb; document.head.appendChild(s);
  });
}
function paint() {
  ids.forEach((id, i) => { const t = tables[id]; marks.setColorAt(i, new THREE.Color(dataState !== "ok" ? 0xb79a5c : usable(t) && free(t) ? 0xffc64a : 0x57524a)); });
  marks.instanceColor.needsUpdate = true; fillPick(); if (SEL) selPaint();
}
async function load(first) {
  const r = await jsonp({ action: "state" });
  if (r && r.ok && r.tables) {
    let re = false;
    ids.forEach((id) => { const s = r.tables[id]; if (!s) return; if (+s.cap !== tables[id].cap) { tables[id].cap = +s.cap || 0; re = true; } tables[id].seats = (s.seats || []).map(Number); });
    dataState = "ok"; if (re) { ghost = null; buildSeats(); if (seated) hideGuest(sel + "#" + seat); }
  } else if (first) dataState = "err";
  paint(); card();
}

if (!SEL) (() => {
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
    vertexShader: "uniform vec3 uC; varying vec3 vC, vN, vW; varying float vL; void main(){ mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\n m = modelMatrix * instanceMatrix;\n#endif\n vC = uC;\n#ifdef USE_INSTANCING_COLOR\n vC *= instanceColor;\n#endif\n vL = 1.0 - uv.y; vN = mat3(m) * vec3(position.x, 0.0, position.z); vec4 w = m * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "uniform float uTm, uOp; varying vec3 vC, vN, vW; varying float vL; void main(){ vec3 d = cameraPosition - vW; float l = length(d), e = abs(dot(normalize(vN), d / l)); float n = sin(vW.x * 1.7 + uTm * 0.23) * sin(vW.y * 1.3 - uTm * 0.17 + vW.x) * sin(vW.z * 1.9 + uTm * 0.19); float a = uOp * e * e * e * pow(1.0 - vL, 1.35) * smoothstep(0.0, 0.03, vL) * smoothstep(0.5, 2.6, l) * (0.85 + 0.35 * n); gl_FragColor = vec4(vC, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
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
      fragmentShader: "uniform vec3 uC; uniform float uOp; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC, max(0.0, vA) * uOp * 0.6 * smoothstep(1.0, 0.1, r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" })); m.frustumCulled = false; m.renderOrder = 4; to.add(m); D.position.set(0, 0, 0);
  };
  motes(IN, MOBILE ? 14 : 30, inside, 0xffdcae); motes(OU, MOBILE ? 10 : 22, arrive, 0xffc4dc);
  scene.remove(key.target); if (!LOWQ) [wallM, wallIn, white].forEach((m) => { m.roughness = 0.88; });
})();
// celkové světlo podle místa: uvnitř teplé a tlumené, venku studené
const MC = { a: new THREE.Color(0xffd9b0), b: new THREE.Color(0x7f9ce0), c: new THREE.Color(0x33241a), d: new THREE.Color(0x2b2340), e: new THREE.Color(0xffe2b8), f: new THREE.Color(0x8fabff), g: new THREE.Color(0x23170e), h: new THREE.Color(0x141a38) };
function stepMood(t) {
  if (SEL) return; const over = mode === "over", z = camera.position.z / S + 422, k = over ? 0 : Math.max(0, Math.min(1, (z - 560) / 50)), ev = 1.45 - GFX.eve * 0.9, hz = GFX.haze * 2;
  hemi.color.lerpColors(MC.a, MC.b, k); hemi.groundColor.lerpColors(MC.c, MC.d, k); key.color.lerpColors(MC.e, MC.f, k); scene.fog.color.lerpColors(MC.g, MC.h, k);
  hemi.intensity = (over ? 0.62 : 0.34 + 0.16 * k) * ev; key.intensity = (over ? 0.5 : 0.13 + 0.16 * k) * ev; VOL.k.value = over ? 0.85 : 1; scene.fog.density = over ? 0 : (0.02 + 0.003 * k) * Math.sqrt(hz);
  VOL.tm.value = t; VOL.op.value = hz; VOL.px.value = host.clientHeight * ratio * 0.5;
}

/* LIDÉ v22 */
const clockP = new THREE.Clock(), figs = [];
async function peopleIn() {
  const M = await import("./lide.mjs?v=36");
  const L = await M.nacti({ LO, LOWQ, MOBILE, envTex, sashM2: LOWQ ? new THREE.MeshLambertMaterial({ color: 0xb0913f, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xb0913f, roughness: 0.68, metalness: 0, envMap: envTex, envMapIntensity: 0.22, side: THREE.DoubleSide }) });
  const cnt = [0, 0], nx = (lady) => { const a = lady ? L.women : L.men; return a[cnt[lady ? 1 : 0]++ % a.length]; }, gown = (() => { let i = 0; return () => L.gowns[i++ % L.gowns.length]; })();
  // starého panáčka schovat (zůstává jako neviditelné vodítko pohybu), novou postavu připojit na stejné místo
  const on = (g, lady, li, drive) => {
    const pers = g.children[1] && (g.children[1].geometry === armUp || g.children[1].geometry === armDn), old = g.children.find((c) => c.geometry === sashG && c !== gift);
    g.children.slice().forEach((c, i) => { if (c.geometry === blobG || c === gift || (pers && i > 4 && c.geometry !== sashG)) return; c.traverse((q) => q.layers.set(5)); });
    const f = L.spawn(li); f.root.scale.setScalar((0.98 + Math.random() * 0.05) / g.scale.x); f.g = g; f.old = old; f.drive = drive; f.px = null; f.sp = 0; g.add(f.root); drive(f, 0); figs.push(f);
    if (DYN.on) f.root.traverse((o) => { if (o.isMesh) { DYN.m.push(o); o.castShadow = DYN.cast; } }); return f;
  };
  const hash = (a) => { const v = Math.sin(a * 78.233 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const GR = []; CHATS.forEach((c, id) => { const b = GR.length; for (let i = 0; i < c[2]; i++) GR.push({ id, b, n: c[2] }); });
  const calm = ["talk", "listen", "idle", "idle_breathe"], loopOf = (n) => (f) => f.play(n);
  const is = (g) => g.children[0].geometry === gownG;
  movers.forEach((m) => { on(m.g.children[0], false, nx(0), (f) => { f.play("valcik", 0.62 + m.sp * 0.25); f.root.position.y = -m.g.position.y + 0.03; }); on(m.g.children[1], true, gown(), (f) => { f.play("valcik", 0.62 + m.sp * 0.25); f.root.position.y = -m.g.position.y + 0.03; }); });
  band.forEach((g, i) => on(g, is(g), is(g) ? gown() : L.men[(i + 2) % L.men.length], loopOf(i === 1 ? "mikrofon" : "kytara")));
  walkers.forEach((w, i) => on(w.g, w.lady, nx(w.lady), (f) => { const r = w.wait > 0 && w.v < 0.1 ? hash(i * 3.1 + (w.got || 0) * 7.7) : 1; f.loco(r < 0.2 ? "drink" : r < 0.36 ? "telefon" : calm[i % 4], w.v); }));
  figs.slice(-walkers.length).forEach((f, i) => { f.lean = true; f.kind = "walk"; f.hold = () => walkers[i].bs === 1; });
  avatars.forEach((a, i) => on(a.g, !!a.lady, [L.men[0], L.gowns[0], L.men[1], L.gowns[1]][i], (f) => {
    if (SHOW.on && (SHOW.i === 0 || SHOW.i === 2)) return f.play("valcik", 1); if (SHOW.on && SHOW.i === 3) return f.play("disko", 1.25);
    if (SHOW.on ? a.arms[0].rotation.x < -1.9 : FR.dn) return f.play(SHOW.on ? "sleva" : "disko", 1.2); f.loco("idle", f.sp); FR.cad = f.lts;
  }));
  figs.slice(-avatars.length).forEach((f) => { f.lean = true; f.kind = "me"; });
  talkers.forEach((g, i) => on(g, is(g), nx(is(g)), g.children[1].geometry === armUp ? loopOf("wave") : (f, t = 0) => {
    const q = GR[i], r = hash(Math.floor((t + i * 5.3) / 11) * 1.7 + i * 9.1); if (!q) return f.play(r < 0.3 ? "talk" : r < 0.6 ? "listen" : "idle");
    const sp = q.b + Math.floor(hash(Math.floor((t + q.id * 2.3) / 6.5) + q.id * 31) * q.n), o = q.b + Math.floor(hash(Math.floor(t / 2.4) + i) * q.n); f.spk = i === sp ? (o === i ? null : talkers[o]) : talkers[sp];
    f.play(i === sp ? "talk" : r < 0.17 ? "drink" : r < 0.3 ? "telefon" : r < 0.65 ? "listen" : "idle");
  }));
  figs.slice(-talkers.length).forEach((f) => { f.kind = "talk"; }); const before = figs.length;
  folk.children.filter((g) => g.isGroup && g.children[1] && (g.children[1].geometry === armUp || g.children[1].geometry === armDn) && !figs.some((f) => f.g === g)).forEach((g, i) => on(g, is(g), nx(is(g)), g.children[1].geometry === armUp ? loopOf("fotak") : (f, t = 0) => { const r = hash(Math.floor((t + i * 4.1) / 12) * 2.3 + i * 5.7); f.play(r < 0.34 ? "drink" : r < 0.5 ? "telefon" : calm[i % 3]); }));
  figs.slice(before).forEach((f) => { f.kind = "stoji"; STAND.push({ x: f.g.position.x / S + 631, y: f.g.position.z / S + 422, h: 0, r: 0.2 / S, f }); });
  grads.forEach((g, i) => on(g, is(g), is(g) ? gown() : nx(0), (f) => f.play(SHOW.i === 3 ? "disko" : "idle", SHOW.i === 3 ? 1.25 : 1)));
  on(teacher, true, L.women[L.women.length - 1], loopOf("podava")); parents.forEach((g) => on(g, is(g), is(g) ? L.gowns[2 % L.gowns.length] : L.men[2], (f) => f.play("valcik", 1)));
  // měkký stín přímo pod nohama
  blobM.map = canvasTex(128, 128, (g) => { const l = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 0.92], [0.28, 0.74], [0.55, 0.36], [0.8, 0.1], [1, 0]].forEach((q) => l.addColorStop(q[0], "rgba(255,255,255," + q[1] + ")")); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }); blobM.opacity = 0.85; blobM.needsUpdate = true;
  figs.forEach((f) => { let b = f.g.children.find((c) => c.geometry === blobG); if (!b) { blob(f.g); b = f.g.children[f.g.children.length - 1]; } b.scale.setScalar(f.lady ? 1.75 : 1.4); b.position.y = 0.014; });
  figs.forEach((f) => { f.hned = still; if (f.kind === "me" || f.kind === "walk") f.onstep = stepSound; });
  LIDE = L;
}
const seenF = new THREE.Vector3(), lookP = new THREE.Vector3(), WW = { l: 0, r: 0, look: null, walk: 0, run: 0, idle: false }; let nearT = 0;
// co má tělo vnímat: překážky po stranách, kam se dívat, jestli jde nebo běží
function sense(f, d) {
  const me = f.kind === "me", ry = Math.atan2(f.g.matrixWorld.elements[8], f.g.matrixWorld.elements[10]), c = Math.cos(ry), q = Math.sin(ry), cx = seenF.x / S + 631, cy = seenF.z / S + 422, fy = seenF.y;
  WW.l = WW.r = 0; WW.look = null; WW.down = WW.shake = 0; WW.walk = Math.min(1, (f.wk || 0) * 1.5); WW.run = me && f.wk > 0.5 ? Math.max(0, Math.min(1, (f.sp - 2.4) / 1.2)) : 0; WW.idle = /talk|listen|idle|drink|telefon/.test(f.cur) && !(f.wk > 0.4);
  const side = (a, b) => { const l = Math.hypot(a, b); if (l > 0.66) return; const lat = a * c - b * q, fw = a * q + b * c; if (Math.abs(lat) < Math.abs(fw) * 0.6) return; const k = Math.min(1, (0.66 - l) / 0.34); if (lat > 0) WW.l = Math.max(WW.l, k); else WW.r = Math.max(WW.r, k); };
  let bd = 2.6, bp = null;
  if (me || f.kind === "walk") {
    for (const b of BLOCK) { if (fy > b[5] - 0.1 || fy + 1.7 < b[4] || b.chat) continue; const a = Math.max(b[0], Math.min(b[2], cx)) - cx, e = Math.max(b[1], Math.min(b[3], cy)) - cy; if (Math.abs(a) < 4.4 && Math.abs(e) < 4.4) side(a * S, e * S); }
    const pp = (p) => { if (Math.abs(p.h - fy) > 1) return; const a = (p.x - cx) * S, b = (p.y - cy) * S, l = Math.hypot(a, b); if (l < 0.12 || l > 2.6) return; const k = Math.max(0, l - p.r * S) / l; side(a * k, b * k); if (l < bd && a * q + b * c > l * 0.2) { bd = l; bp = p; } }; PPL.forEach(pp); if (me) STAND.forEach(pp); else if (mode === "free") pp({ x: FR.x, y: FR.y, h: FR.h, r: PR });
  }
  if (me) { if (!SHOW.on && f.cur !== "disko") { if (bp && bd < 1.9) WW.look = lookP.set(X(bp.x), 0, Z(bp.y)); else WW.look = lookP.set(seenF.x - Math.sin(yaw) * 4, 0, seenF.z - Math.cos(yaw) * 4); } }
  else if (mode === "free" && !SHOW.on) {
    // všimne si hráče, chvíli ho sleduje a zase se vrátí ke svému; po strčení se ohlédne a zavrtí hlavou
    const T0 = performance.now() / 1000, l = Math.hypot(X(FR.x) - seenF.x, Z(FR.y) - seenF.z), same = Math.abs(FR.h - seenF.y) < 1.2; if (same && l < (FR.v > 2.6 ? 3.8 : 2.3) && T0 > (f.cd || 0)) { f.att = T0 + 1.7 + Math.random() * 2; f.cd = f.att + 4 + Math.random() * 6; }
    const mad = (f.mad || 0) - T0; if (same && (WW.idle || WW.walk) && (T0 < (f.att || 0) || mad > 0 || (f.hold && f.hold()))) WW.look = lookP.set(X(FR.x), 0, Z(FR.y)); if (mad > 0.5 && mad < 1.9) WW.shake = Math.sin((mad - 0.5) / 1.4 * Math.PI) * (f.madk || 1);
  }
  else if (mode === "seat" && WW.idle && d < 4.2) WW.look = lookP.copy(camera.position);
  if (!me && !WW.look && f.spk && WW.idle && f.cur !== "telefon") WW.look = lookP.copy(f.spk.position); if (f.cur === "telefon" && !WW.look) WW.down = 1;
  return WW;
}
function stepPeople(dt, t) {
  if (still || (nearT -= dt) < 0) { nearT = 0.3; if (mode === "over" || flying) LIDE.far(); else LIDE.near(camera.position, ghost ? LIDE.skip : null); }
  if (!still) LIDE.live(dt, camera.position, mode === "free" && !SHOW.on ? { x: X(FR.x), y: FR.h, z: Z(FR.y), v: FR.v || 0 } : null);
  for (const f of figs) {
    let p = f.g, vis = true; while (p) { if (!p.visible) { vis = false; break; } p = p.parent; } if (!vis) { f.px = null; continue; }
    f.g.getWorldPosition(seenF); if (f.px) { if (dt > 0) f.sp += (Math.hypot(seenF.x - f.px.x, seenF.z - f.px.z) / dt - f.sp) * Math.min(1, dt * 14); f.px.copy(seenF); } else { f.px = seenF.clone(); f.sp = 0; }
    f.serpa.visible = !!f.old && f.old.visible; f.lt = 0; f.drive(f, t); f.blend(dt); f.wait += dt;
    // proběhnutí těsně kolem: uhne ramenem a ohlédne se
    if (!still && mode === "free" && !SHOW.on && FR.v > 2.4 && /walk|talk|stoji/.test(f.kind) && Math.abs(seenF.y - FR.h) < 1) { const a = seenF.x - X(FR.x), b = seenF.z - Z(FR.y), l = Math.hypot(a, b) || 1, n = performance.now(); if (l < 0.95 && n > (f.bc || 0)) { f.bc = n + 1600; f.push(a / l, b / l, 1.1); f.mad = Math.max(f.mad || 0, n / 1000 + 1.9); f.madk = 0.55; sfx("latka", 0.7, seenF); } }
    if (f.par === undefined) { f.par = movers.some((q) => q.g === f.g.parent); f.bl = f.g.children.find((c) => c.geometry === blobG); }
    if (!f.par) { const cx = seenF.x / S + 631, cy = seenF.z / S + 422, up = cx > 556 && cx < 624 && cy > 351 && cy < 421 && seenF.y > -0.1 && seenF.y < 0.1; f.root.position.y = (up ? Math.max(0, 0.032 - seenF.y) : 0) - (f.drop || 0); if (f.bl) f.bl.position.y = up ? Math.max(0.014, 0.043 - seenF.y) : 0.014; }
    if (!still) { const er = f.g.matrixWorld.elements; f.step(dt, seenF.x, seenF.z, Math.atan2(er[8], er[10])); }
    const d = seenF.distanceTo(camera.position), n = d < 7 ? 1 : d < 14 ? 2 : d < 25 ? 4 : 8; if (still || !f.ok || (frameId + f.n) % n === 0) { const ww = f.ok ? f.wait : 0.001; f.relax(); f.mx.update(ww); f.wait = 0; f.ok = 1; if (!still && d < 12 && mode !== "over") f.layer(Math.min(0.1, ww), sense(f, d)); }
  }
}
if (Q.get("malo") === "1") { folk.visible = false; const l = []; scene.traverse((o) => { if (o.isPointLight) l.push(o); }); l.forEach((o) => o.parent.remove(o)); }
if (!SEL && Q.get("lide") !== "0") try { await Promise.race([peopleIn(), new Promise((a, b) => setTimeout(() => b(new Error("pomalé připojení")), 45000))]); } catch (e) { console.warn("postavy se nenačetly", e); window.LIDE_ERR = String(e && e.stack || e); if (Q.get("lide") === "test") document.title = "LIDE " + e; }
buildSeats(); captureEnv(); setMode("over"); orbit.enabled = true; paint(); card();
renderer.shadowMap.needsUpdate = true;
fetch("vyhledy/seznam.json?t=" + Date.now()).then((r) => r.ok ? r.json() : []).then((l) => { photos = l; card(); if (mode === "seat" && !flying) photoShow(); }).catch(() => {});
/* GRAFIKA v26 */
if ($("bGfx")) {
  const box = $("gfx"), rng = (id, f) => $(id).addEventListener("input", (e) => { f(+e.target.value / 100); dirty = 4; }), sw = (id, get, set) => { const b = $(id), p = () => { b.setAttribute("aria-checked", get() ? "true" : "false"); }; b.addEventListener("click", () => { set(!get()); p(); dirty = 4; }); p(); return p; };
  $("bGfx").addEventListener("click", () => { const o = box.hidden; box.hidden = !o; $("bGfx").setAttribute("aria-expanded", o ? "true" : "false"); });
  window.__eve = () => { const e = GFX.eve; renderer.toneMappingExposure = 1.06 - e * 0.28; }; window.__fps = () => { $("gFps").textContent = still ? "úsporný režim" : GFX.fps + " snímků/s"; };
  rng("gEve", (v) => { GFX.eve = v; window.__eve(); }); rng("gHaz", (v) => { GFX.haze = v; }); rng("gWet", (v) => { GFX.wet = v; }); rng("gGlo", (v) => { if (mirror) mirror.material.uniforms.uG.value = v * 2; });
  const bp = () => composer && composer.passes.find((p) => p.strength !== undefined && p.threshold !== undefined); sw("gBlo", () => !!(bp() && bp().enabled), (v) => { if (bp()) bp().enabled = v; }); sw("gSha", () => DYN.on, (v) => { DYN.on = v && !LOWQ; }); sw("gRef", () => GFX.mirror, (v) => { GFX.mirror = v && !!mirror; });
  window.__dof = sw("gDof", () => !!LENS && GFX.dof, (v) => { GFX.dof = v && !!LENS; GFX.dofU = v; if (LENS && v) LENS.off = false; });
  window.__eve(); window.__fps();
}
loop(); $("load").hidden = true;
const KROK = (Q.get("krok") || "").split(":");
const CH = (Q.get("chodit") || "").split(",").map(Number);
if (SEL) selInit();
else if (Q.get("show") !== null) startShow(Math.max(0, Math.min(3, (+Q.get("show") || 1) - 1)));
else if (CH.length > 2) { seated = false; startFree(CH[0], CH[1], CH[2], (CH[3] || 0) * Math.PI / 180); }
else if (ROUTES[KROK[0]]) { setMode("walk"); place = "foyer"; walkPose(ROUTES[KROK[0]], +KROK[1] || 0, true, 0); card(); dirty = 5; }
else if (!Q.get("stul") && !still && !CALM) walkTo("arr", () => { place = "foyer"; card(); });
if (Q.get("stul") && tables[Q.get("stul")]) go(Q.get("stul"), +Q.get("misto") || 1, true);
load(true); setInterval(() => { if (!document.hidden) load(false); }, 60000);
