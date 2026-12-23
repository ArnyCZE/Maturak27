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

const P = window.IDEON_PLAN, CFG = window.PLES_CONFIG || {};
const $ = (id) => document.getElementById(id);
const MOBILE = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
const Q = new URLSearchParams(location.search);

/* ---------- měřítko: 1 jednotka plánku = 0,42 m ---------- */
const S = 0.42;
const X = (x) => (x - 66.5) * S, Z = (y) => (y - 36) * S;
const FG = 3.5;            // podlaha galerie
const HC = 8;              // strop velkého sálu
const HS = 3.2;            // strop bočních sálů
const EYE = 1.2;           // oči sedícího
const RAIL_W = 15, RAIL_E = 108, RAIL_S = 37.5;     // hrany galerie v plánku
const TL = 2.4, TW = 0.85;                          // stůl pro 8

let seed = 7;
const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = (a) => a[Math.floor(R() * a.length)];

/* ---------- základ ---------- */
const host = $("scene");
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
let ratio = Math.min(MOBILE ? 1.5 : 1.75, devicePixelRatio || 1);
renderer.setPixelRatio(ratio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
host.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0907);
const pm = new THREE.PMREMGenerator(renderer);
const envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 220);

const matCache = {};
function mat(color, rough = 0.8, metal = 0, extra) {
  const k = color + "|" + rough + "|" + metal + "|" + JSON.stringify(extra || 0);
  if (!matCache[k]) {
    matCache[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal, envMap: envTex, envMapIntensity: metal > 0.3 ? 0.9 : 0.12 }, extra || {}));
  }
  return matCache[k];
}
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const occluders = [];
function add(mesh, o = {}) {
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

/* ---------- povrchy ---------- */
const carpetC = (g, w, h) => {
  g.fillStyle = "#6b655f"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) { const v = 78 + R() * 50; g.fillStyle = "rgba(" + v + "," + (v - 4) + "," + (v - 9) + ",.5)"; g.fillRect(R() * w, R() * h, 2, 2); }
  g.fillStyle = "rgba(50,46,44,.22)";
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(R() * w, R() * h, 26, 16, R() * 3, 0, 7); g.fill(); }
};
const carpet = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, carpetC, 26, 15), roughness: 1 });
const parquet = new THREE.MeshStandardMaterial({
  map: canvasTex(512, 512, (g, w, h) => {
    const n = 16, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j += 1) {
      const v = R() * 26; g.fillStyle = "rgb(" + (150 + v) + "," + (101 + v * 0.8) + "," + (58 + v * 0.6) + ")";
      const off = (i % 2) * s; g.fillRect(i * s, j * s * 2 - off, s - 1, s * 2 - 1);
      g.fillRect(i * s, j * s * 2 - off + h, s - 1, s * 2 - 1);
    }
  }, 4, 4), roughness: 0.32, envMap: envTex, envMapIntensity: 0.35 });
const foldsC = (dark) => (g, w, h) => {
  for (let i = 0; i < w; i++) {
    const k = 0.5 + 0.5 * Math.sin(i / w * Math.PI * 2 * 7 + Math.sin(i / 19) * 0.7), v = dark + Math.round(24 * k * k);
    g.fillStyle = "rgb(" + v + "," + v + "," + (v + 3) + ")"; g.fillRect(i, 0, 1, h);
  }
};
const drape = (w) => new THREE.MeshStandardMaterial({ map: canvasTex(256, 4, foldsC(9), Math.max(1, Math.round(w / 2.4)), 1), roughness: 1, side: THREE.DoubleSide });
const wallM = mat(0xe4d9c6, 0.95), wallIn = mat(0xd9cebb, 0.95), white = mat(0xf0e9db, 0.85), woodM = mat(0xa9682f, 0.5), capM = mat(0xd9b27a, 0.5);

/* ---------- podlahy ---------- */
slab(0, 1, 122, 73, -0.2, 0, carpet, { occ: true });
slab(38.1, 11.8, 62.9, 36.2, 0, 0.03, parquet);

/* ---------- velký sál: stěny a strop (roviny jsou vidět jen zevnitř) ---------- */
const xL = X(2), xR = X(120.5), W = xR - xL, cx = (xL + xR) / 2, zN = Z(3), zS = Z(50);
plane(W, HC, wallM, cx, HC / 2, zN, 0, { occ: true });
plane(zS - zN, HC, wallM, xL, HC / 2, (zN + zS) / 2, Math.PI / 2, { occ: true });
plane(zS - zN, HC, wallM, xR, HC / 2, (zN + zS) / 2, -Math.PI / 2, { occ: true });
plane(W, HC - FG, wallM, cx, (HC + FG) / 2, zS, Math.PI, { occ: true });
// zvlněný strop
(() => {
  const g = new THREE.PlaneGeometry(W, zS - zN, 160, 1);
  g.rotateX(Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, -Math.abs(Math.sin((p.getX(i) + W / 2) / W * Math.PI * 9)) * -0.45 - 0.45);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(0xe9dfcd, 0.95));
  m.position.set(cx, HC + 0.2, (zN + zS) / 2);
  add(m, { recv: false });
})();
// okenní zeď: pilíře a černé závěsy
const BAYS = 9, bw = W / BAYS;
for (let i = 0; i <= BAYS; i++) box(0.55, HC, 0.5, white, xL + i * bw, HC / 2, zN + 0.2, { occ: true });
for (let i = 0; i < BAYS; i++) plane(bw - 0.7, 2.7, drape(bw), xL + (i + 0.5) * bw, 1.35, zN + 0.12, 0);

/* ---------- stěna mezi velkým a bočními sály s dřevěnými dveřmi ---------- */
const DOORS = [[36.5, 46.5], [88.6, 96.4]], DH = 2.6;
[[1, 36.5], [46.5, 62.9], [62.9, 71.2], [71.2, 88.6], [96.4, 120.5]].forEach((r) => slab(r[0], 44.05, r[1], 44.55, 0, HS, wallIn, { occ: true, cast: true }));
DOORS.forEach((d) => {
  slab(d[0], 44.05, d[1], 44.55, DH, HS, wallIn, { occ: true });
  // otevřená křídla složená po stranách
  [[d[0], 1], [d[1], -1]].forEach((q) => { for (let i = 0; i < 4; i++) slab(q[0] + q[1] * (0.15 + i * 0.32), 44.7, q[0] + q[1] * (0.35 + i * 0.32), 46.9, 0, DH, woodM, { occ: true, cast: true }); });
});

/* ---------- boční sály ---------- */
[[1, 62.9], [71.2, 120.5]].forEach((r) => {
  const a = X(r[0]), b = X(r[1]), z0 = Z(44.3), z1 = Z(71.2), w = b - a, d = z1 - z0;
  plane(w, HS, wallM, (a + b) / 2, HS / 2, z1, Math.PI, { occ: true });
  plane(d, HS, wallM, a, HS / 2, (z0 + z1) / 2, Math.PI / 2, { occ: true });
  plane(d, HS, wallM, b, HS / 2, (z0 + z1) / 2, -Math.PI / 2, { occ: true });
  const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: 0xe9dfcd, roughness: 0.95, shadowSide: THREE.DoubleSide }));
  c.rotation.x = Math.PI / 2; c.position.set((a + b) / 2, HS, (z0 + z1) / 2);
  add(c, { cast: true, recv: false });
});
P.floors.ground.zones.filter((z) => z.t === "WC").forEach((z) => slab(z.x, z.y + 0.3, z.x + z.w, z.y + z.h, 0, HS - 0.05, wallIn, { occ: true }));

/* ---------- galerie do U ---------- */
const slabM = new THREE.MeshStandardMaterial({ color: 0x8b8378, roughness: 0.95 });
const gal = new THREE.Group(); scene.add(gal);
const G0 = 3.05;
[[2, 3, RAIL_W, RAIL_S], [RAIL_E, 3, 120.5, RAIL_S], [2, RAIL_S, 120.5, 50]].forEach((r) => slab(r[0], r[1], r[2], r[3], G0, FG, slabM, { occ: true, cast: true, to: gal }));
const fasM = new THREE.MeshStandardMaterial({ roughness: 0.8, color: 0xffffff,
  map: canvasTex(64, 128, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, "#ece4d4"); l.addColorStop(0.3, "#e6e0d6"); l.addColorStop(0.55, "#a9cdf5"); l.addColorStop(0.75, "#dfe0de"); l.addColorStop(0.92, "#8fc3ff"); l.addColorStop(1, "#4aa6ff");
    g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(90,85,75,.45)"; g.fillRect(0, 0, 1, h);
  }, 1, 1) });
fasM.emissiveMap = fasM.map; fasM.emissive = new THREE.Color(0x3f6ea8); fasM.emissiveIntensity = 0.55;
const glassM = new THREE.MeshStandardMaterial({ color: 0xcfe6e2, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.1, envMap: envTex, envMapIntensity: 0.7, side: THREE.DoubleSide, depthWrite: false });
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
rail(RAIL_W, 6.6, RAIL_W, RAIL_S); rail(RAIL_E, 6.6, RAIL_E, RAIL_S); rail(RAIL_W, RAIL_S, RAIL_E, RAIL_S);
for (let i = 0; i < 6; i++) slab(14 + i * 18.4, 47, 15.3 + i * 18.4, 48.3, FG, HC, white, { occ: true, to: gal });
for (let i = 0; i < 5; i++) slab(22 + i * 19.5, 43, 23 + i * 19.5, 44, 0, G0, white, { occ: true });
slab(RAIL_W - 0.6, 3, RAIL_W - 0.2, 44, 0, G0, wallIn, { occ: true });       // zázemí pod galerií za pódiem

/* ---------- schody podél oken ---------- */
const steel = mat(0x23262b, 0.45, 0.6), stepM = mat(0x5a544d, 0.9);
[[RAIL_W + 5, 1], [RAIL_E, -1]].forEach(([top, dir]) => {
  const n = 17, run = 13;
  if (dir === 1) slab(RAIL_W, 3.2, top, 6.4, FG - 0.2, FG, slabM, { occ: true, to: gal });
  for (let i = 0; i < n; i++) { const h = FG * (1 - (i + 1) / (n + 1)), a = top + dir * run * i / n, b = top + dir * run * (i + 1) / n; slab(Math.min(a, b), 3.4, Math.max(a, b), 6.2, h - 0.07, h, stepM, { cast: true }); }
  const L = Math.hypot(run * S, FG), ang = -dir * Math.atan2(FG, run * S);
  [3.4, 6.2].forEach((y) => [[-0.1, 0.22], [0.55, 0.04], [0.95, 0.05]].forEach(([dy, t]) => {
    const r = box(L, t, 0.05, steel, X(top + dir * run / 2), FG / 2 + dy, Z(y), {}); r.rotation.z = ang;
  }));
});

/* ---------- pódium, kapela, závěs ---------- */
const PO = { x0: 21.7, x1: 35.4, y0: 15.1, y1: 32.9, h: 1 };
slab(PO.x0, PO.y0, PO.x1, PO.y1, 0, PO.h - 0.03, mat(0x0d0d10, 0.95), { occ: true, cast: true });
slab(PO.x0 - 0.1, PO.y0 - 0.1, PO.x1 + 0.1, PO.y1 + 0.1, PO.h - 0.03, PO.h, mat(0x4a4540, 0.8));
for (let i = 0; i < 3; i++) slab(PO.x1, 22.6, PO.x1 + 0.8 * (i + 1), 25.4, 0, PO.h * (3 - i) / 4, mat(0x1a1a1d, 0.8), { cast: true });
const curtain = new THREE.Group(); scene.add(curtain);
const cw = (39 - 8.5) * S;
const curtainMesh = plane(cw, 6.9, drape(cw), X(20.9), 3.45, Z(23.7), Math.PI / 2, { to: curtain });
const black = mat(0x101114, 0.6), chrome = mat(0xc9ccd2, 0.2, 0.95), gold = mat(0xd4a94a, 0.3, 0.85);
const sx = X(28), sz = Z(24);
function cyl(r0, r1, h, m, x, y, z, seg = 18, o = { cast: true }) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); return add(c, o); }
// bicí
const kit = mat(0x7a1420, 0.3, 0.3), dx = X(24), py = PO.h;
const kick = cyl(0.3, 0.3, 0.42, kit, dx + 0.35, py + 0.31, sz, 24); kick.rotation.z = Math.PI / 2;
[[0.3, -0.24, 0.72, 0.16], [0.3, 0.24, 0.72, 0.16], [0, -0.55, 0.5, 0.2], [0.05, 0.5, 0.55, 0.17]].forEach((d) => cyl(d[3], d[3], 0.2, kit, dx + d[0], py + d[2], sz + d[1]));
[[0.25, -0.75, 1.15], [0.25, 0.75, 1.2], [-0.15, 0.85, 0.9]].forEach((d) => { cyl(0.23, 0.23, 0.012, gold, dx + d[0], py + d[2], sz + d[1], 24); cyl(0.012, 0.012, d[2], chrome, dx + d[0], py + d[2] / 2, sz + d[1], 6); });
// mikrofony, odposlechy, aparát, reproduktory
[-2.4, 0, 2.4].forEach((d) => { cyl(0.012, 0.012, 1.5, chrome, X(33) + 0.3, py + 0.75, sz + d, 6); const h = cyl(0.035, 0.025, 0.14, black, X(33) + 0.26, py + 1.53, sz + d, 10); h.rotation.z = 0.9; const m = box(0.35, 0.28, 0.55, black, X(34.7), py + 0.14, sz + d, { cast: true }); m.rotation.z = 0.45; });
[-1.9, 1.9].forEach((d) => box(0.35, 0.9, 0.7, black, X(23.4), py + 0.45, sz + d, { cast: true }));
[PO.y0 - 1.6, PO.y1 + 1.6].forEach((y) => { box(0.7, 1.1, 0.7, black, X(35), 0.55, Z(y), { cast: true, occ: true }); box(0.5, 1.0, 0.5, black, X(35), 2.35, Z(y), { cast: true, occ: true }); cyl(0.03, 0.03, 0.8, steel, X(35), 1.5, Z(y), 8); });
// světelné stojany s reflektory
const beams = new THREE.Group(); scene.add(beams);
const beamC = [0xffb347, 0xff5f8a, 0x5fa8ff, 0xffb347];
[PO.y0 + 0.6, PO.y1 - 0.6].forEach((y, k) => {
  cyl(0.035, 0.035, 3.6, steel, X(22.6), py + 1.8, Z(y), 8);
  box(0.06, 0.06, 1.7, steel, X(22.6), py + 3.6, Z(y), {});
  for (let i = 0; i < 4; i++) {
    const z = Z(y) - 0.7 + i * 0.47, c = beamC[(i + k) % 4];
    const l = cyl(0.09, 0.12, 0.24, black, X(22.6) + 0.06, py + 3.45, z, 12); l.rotation.z = Math.PI / 2.6;
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), glow(c)); d.position.set(X(22.6) + 0.19, py + 3.39, z); d.rotation.y = Math.PI / 2; add(d, { recv: false });
    const len = 9, cone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 1.15, len, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.035, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    cone.geometry.translate(0, -len / 2, 0);
    cone.position.set(X(22.6) + 0.2, py + 3.4, z); cone.rotation.set((i - 1.5) * 0.12 * (k ? 1 : -1), 0, 1.22); beams.add(cone);
  }
});

/* ---------- plátno nad zvukařem ---------- */
const SCR = { x: X(58.8), y: 5.15, z: zN + 0.55, w: 7.6, h: 3.2 };
const scrC = document.createElement("canvas"); scrC.width = 1024; scrC.height = 432;
const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
function drawScreen() {
  const g = scrC.getContext("2d"), l = g.createLinearGradient(0, 0, 1024, 432);
  l.addColorStop(0, "#120d05"); l.addColorStop(0.5, "#3b2a0c"); l.addColorStop(1, "#120d05");
  g.fillStyle = l; g.fillRect(0, 0, 1024, 432);
  g.textAlign = "center"; g.fillStyle = "#f0cf86"; g.font = "700 78px Cinzel, Georgia, serif"; g.fillText("BACK TO THE FUTURE", 512, 205);
  g.font = "600 36px Cinzel, Georgia, serif"; g.fillText("Maturitní ples 4. F a 4. H", 512, 290);
  scrT.needsUpdate = true;
}
drawScreen();
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("700 78px Cinzel", "Ař"), document.fonts.load("600 36px Cinzel", "Ař")]).then(drawScreen).catch(() => {});
box(SCR.w + 0.16, SCR.h + 0.16, 0.05, black, SCR.x, SCR.y, SCR.z - 0.04, {});
plane(SCR.w, SCR.h, new THREE.MeshBasicMaterial({ map: scrT }), SCR.x, SCR.y, SCR.z, 0, { recv: false });

/* ---------- bar pod východní galerií ---------- */
slab(110.4, 12.3, 112, 27, 0, 1.08, mat(0xb5301d, 0.4), { cast: true, occ: true });
slab(110.1, 12.1, 112.3, 27.2, 1.08, 1.13, mat(0x2a2320, 0.3));
slab(118.6, 12.3, 120.3, 27, 0, 2.1, mat(0x3a322b, 0.7), { occ: true });
slab(118.4, 13, 118.6, 26, 1.25, 1.95, glow(0xffe3ae), { recv: false });
for (let i = 0; i < 26; i++) cyl(0.035, 0.04, 0.27, mat(pick([0x2e5b34, 0x6b2a1a, 0xd6b25c, 0xe8e4da]), 0.2, 0.1), X(118.1), 1.38, Z(13.3 + i * 0.48), 8, {});
slab(118.4, 28.2, 120.3, 30.4, 0, 2, mat(0xb01c1c, 0.4)); slab(118.3, 28.5, 118.4, 30.1, 0.4, 1.8, glow(0xe9f4ff), { recv: false });

/* ---------- stoly ---------- */
const tables = {};       // id → { x, z, ry, base, hall, cap, seats }
const LSX = { "LS 47": [5.6, 47.8], "LS 48": [5.6, 52.1], "LS 49": [5.6, 56.4], "LS 50": [5.6, 60.7] };   // v plánku jsou moc natěsno na židle
P.floors.ground.tables.forEach((t) => { const q = LSX[t[0]] || [t[1], t[2]]; tables[t[0]] = { x: X(q[0]), z: Z(q[1]), v: t[3] === "v", base: 0 }; });
P.floors.gallery.tables.forEach((t) => {
  let x, y;
  if (t[2] > 60) { x = 15.5 + (t[1] - 14) / 80 * 90.5; y = 42.2; }
  else { x = t[1] < 50 ? 9.4 : 113.2; y = 10 + (t[2] - 12) * 29 / 42; if (t[1] < 50) y = Math.min(y, 38.6); }
  tables[t[0]] = { x: X(x), z: Z(y), v: false, base: FG };
});
const ids = Object.keys(tables), SOUND = "VS 5";
ids.forEach((id) => { const t = tables[id]; t.id = id; t.hall = P.halls[id.split(" ")[0]]; t.cap = 8; t.seats = []; });
function seatPos(t, n) {
  const half = Math.max(1, Math.ceil((t.cap || 8) / 2)), i = n - 1, side = i < half ? -1 : 1, k = i % half;
  const a = ((k + 0.5) / half - 0.5) * TL, off = TW / 2 + 0.28;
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
  const g = new THREE.BoxGeometry(TL + 0.06, 0.68, TW + 0.06, 24, 1, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const x = p.getX(i), z = p.getZ(i), k = 1.035 + 0.022 * Math.sin(x * 17 + z * 19); p.setX(i, x * k); p.setZ(i, z * (k + 0.03)); }
  g.computeVertexNormals(); return g;
})();
const tl = ids.map((id) => ({ x: tables[id].x, y: tables[id].base + 0.4, z: tables[id].z, ry: tables[id].v ? Math.PI / 2 : 0 }));
const clothMesh = inst(cloth, mat(0xf4efe6, 0.85), tl, { cast: true });
const at = (dx2, y, dz) => ids.filter((i) => i !== SOUND).map((id) => { const t = tables[id]; return { x: t.x + (t.v ? dz : dx2), y: t.base + y, z: t.z + (t.v ? dx2 : dz), ry: t.v ? Math.PI / 2 : 0 }; });
inst(new THREE.BoxGeometry(TL + 0.08, 0.006, 0.26), mat(0xb98f3c, 0.45, 0.35), at(0, 0.745, 0));
const flame = glow(0xffd58a);
[-0.45, 0.45].forEach((d) => {
  inst(new THREE.CylinderGeometry(0.035, 0.03, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.45, roughness: 0.1 }), at(d, 0.795, 0));
  inst(new THREE.SphereGeometry(0.014, 8, 6), flame, at(d, 0.8, 0), { recv: false });
});
inst(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 10), mat(0xe9e2d2, 0.4), at(0, 0.83, 0));
const flowers = (() => { const a = []; for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.042, 1); g.translate(Math.cos(i * 2.4) * 0.028 * Math.sqrt(i), 0.02 * Math.cos(i), Math.sin(i * 2.4) * 0.028 * Math.sqrt(i)); a.push(g); } return mergeGeometries(a); })();
inst(flowers, mat(0xf3ead8, 0.8), at(0, 0.95, 0));
const bottle = mergeGeometries([new THREE.CylinderGeometry(0.036, 0.036, 0.2, 10).translate(0, 0.1, 0), new THREE.CylinderGeometry(0.013, 0.034, 0.1, 10).translate(0, 0.25, 0)]);
inst(bottle, mat(0x1f3b26, 0.12, 0.1), at(0.2, 0.745, 0.09)); inst(bottle, mat(0x4d1220, 0.12, 0.1), at(-0.22, 0.745, -0.08));
// mixpult na VS 5
(() => {
  const t = tables[SOUND]; if (!t) return;
  const T = canvasTex(256, 128, (g) => { g.fillStyle = "#121315"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 24; i++) { g.fillStyle = "#3a3d42"; g.fillRect(6 + i * 10.4, 44, 2, 74); g.fillStyle = "#e6e6e6"; g.fillRect(3 + i * 10.4, 52 + (i * 29) % 50, 8, 6); g.fillStyle = ["#58d06a", "#f5c344", "#ea5a4a"][i % 3]; g.fillRect(4 + i * 10.4, 12, 6, 4); } });
  const m = box(0.7, 0.14, 1.5, new THREE.MeshStandardMaterial({ map: T, emissive: 0xffffff, emissiveMap: T, emissiveIntensity: 0.5, roughness: 0.5 }), t.x, 0.82, t.z, {}); m.rotation.z = 0.08;
})();

/* ---------- židle a lidé ---------- */
function tint(g, c) { const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; }
const bx = (w, h, d, x, y, z, c) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const chairG = mergeGeometries([bx(0.44, 0.06, 0.42, 0, 0.45, 0, 0x27408f), bx(0.43, 0.38, 0.035, 0, 0.72, -0.22, 0x15161a)]
  .concat([[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.2], [0.2, -0.2]].map((l) => bx(0.022, 0.45, 0.022, l[0], 0.22, l[1], 0x9a9da3))));
const chairM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
const cap = (r, l, x, y, z, rx = 0, rz = 0, s = 8) => { const g = new THREE.CapsuleGeometry(r, l, 3, s); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g; };
const sph = (r, x, y, z, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h).translate(x, y, z);
// sedící: oblečení / kůže / vlasy
const sitBody = mergeGeometries([(() => { const g = new THREE.CapsuleGeometry(0.17, 0.26, 4, 12); g.scale(1.05, 1, 0.68); g.translate(0, 0.78, -0.02); return g; })(),
  cap(0.052, 0.22, -0.215, 0.86, 0.03, -0.25, -0.12), cap(0.052, 0.22, 0.215, 0.86, 0.03, -0.25, 0.12), cap(0.045, 0.2, -0.2, 0.76, 0.17, 1.35), cap(0.045, 0.2, 0.2, 0.76, 0.17, 1.35), cap(0.08, 0.28, -0.1, 0.53, 0.16, 1.57), cap(0.08, 0.28, 0.1, 0.53, 0.16, 1.57)]);
const headG = () => { const g = new THREE.SphereGeometry(0.1, 14, 11); g.scale(0.92, 1.18, 1); return g; };
const sitSkin = mergeGeometries([headG().translate(0, 1.2, 0), new THREE.CylinderGeometry(0.045, 0.055, 0.12, 8).translate(0, 1.07, -0.01), sph(0.04, -0.18, 0.79, 0.3, 8, 6), sph(0.04, 0.18, 0.79, 0.3, 8, 6)].map((g) => g));
const hairShort = (() => { const g = new THREE.SphereGeometry(0.108, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52); g.scale(0.95, 1.18, 1.03); g.rotateX(-0.42); return g; })();
const hairLong = mergeGeometries([hairShort.clone(), (() => { const g = new THREE.CapsuleGeometry(0.088, 0.17, 3, 10); g.scale(1.05, 1, 0.5); g.translate(0, -0.1, -0.075); return g; })()]);
const SUIT = [0x15171d, 0x1c2233, 0x23252b, 0x2b2320, 0x101114], DRESS = [0x6d1428, 0x123a3f, 0x24346b, 0x4b2359, 0xb08a4a, 0x8f2f45, 0x1d4a36, 0x15151b, 0xa8b7c9];
const SKIN = [0xe9bd9c, 0xd9a582, 0xf0cdb2, 0xc18e68], HAIR = [0x1b130d, 0x3a2416, 0x6a4526, 0xa67c48, 0x2a2725, 0x8a8580];
const clothMat = new THREE.MeshStandardMaterial({ roughness: 0.65 }), skinMat = new THREE.MeshStandardMaterial({ roughness: 0.6 }), hairMat = new THREE.MeshStandardMaterial({ roughness: 0.75 });
const folk = new THREE.Group(); scene.add(folk);
let seatedMeshes = [], chairMesh = null, seatIndex = {};
function buildSeats() {
  seatedMeshes.concat(chairMesh ? [chairMesh] : []).forEach((m) => { m.parent.remove(m); m.dispose(); });
  const chairs = [], body = [], skin = [], hs = [], hl = []; seatIndex = {}; seed = 91;
  ids.forEach((id) => {
    const t = tables[id]; if (id === SOUND) return;
    for (let n = 1; n <= t.cap; n++) {
      const p = seatPos(t, n), lady = R() < 0.52, s = 0.96 + R() * 0.08, ry = p.ry + (R() - 0.5) * 0.3;
      chairs.push({ x: p.x, y: t.base, z: p.z, ry: p.ry });
      const q = { x: p.x, y: t.base, z: p.z, ry, s }, h = lady ? hl : hs;
      seatIndex[id + "#" + n] = [body.length, h, h.length, q];
      body.push(Object.assign({ c: pick(lady ? DRESS : SUIT) }, q)); skin.push(Object.assign({ c: pick(SKIN) }, q));
      h.push(Object.assign({}, q, { y: t.base + 1.215 * s, c: pick(HAIR) }));
    }
  });
  chairMesh = inst(chairG, chairM, chairs, { cast: true });
  const mb = inst(sitBody, clothMat, body, { cast: true, to: folk }), ms = inst(sitSkin, skinMat, skin, { to: folk }), a = inst(hairShort, hairMat, hs, { to: folk }), b = inst(hairLong, hairMat, hl, { to: folk });
  seatedMeshes = [mb, ms, a, b];
  Object.values(seatIndex).forEach((v) => { v.meshes = [[mb, v[0]], [ms, v[0]], [v[1] === hl ? b : a, v[2]]]; });
  renderer.shadowMap.needsUpdate = true;
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
let ghost = null;
function hideGuest(key) {
  if (ghost) { ghost.meshes.forEach(([m, i], k) => { m.setMatrixAt(i, ghost.keep[k]); m.instanceMatrix.needsUpdate = true; }); ghost = null; }
  const v = key && seatIndex[key]; if (!v) return;
  ghost = { meshes: v.meshes, keep: v.meshes.map(([m, i]) => { const k = new THREE.Matrix4(); m.getMatrixAt(i, k); return k; }) };
  v.meshes.forEach(([m, i]) => { m.setMatrixAt(i, ZERO); m.instanceMatrix.needsUpdate = true; });
}
// stojící postavy
const gownG = mergeGeometries([new THREE.LatheGeometry([[0.36, 0.02], [0.33, 0.3], [0.22, 0.75], [0.135, 1.03], [0.165, 1.25], [0.12, 1.4]].map((q) => new THREE.Vector2(q[0], q[1])), 18)]);
const suitG = mergeGeometries([(() => { const g = new THREE.CapsuleGeometry(0.18, 0.4, 4, 12); g.scale(1.08, 1, 0.68); g.translate(0, 1.17, 0); return g; })(), cap(0.075, 0.68, -0.09, 0.45, 0), cap(0.075, 0.68, 0.09, 0.45, 0)]);
const armsG = (up) => up ? mergeGeometries([cap(0.045, 0.42, -0.25, 1.32, 0.2, 1.3), cap(0.045, 0.42, 0.25, 1.32, 0.2, 1.3)]) : mergeGeometries([cap(0.045, 0.45, -0.25, 1.13, 0.02, 0, -0.12), cap(0.045, 0.45, 0.25, 1.13, 0.02, 0, 0.12)]);
const armUp = armsG(true), armDn = armsG(false);
const stSkin = mergeGeometries([headG().translate(0, 1.66, 0), new THREE.CylinderGeometry(0.045, 0.055, 0.14, 8).translate(0, 1.51, -0.01)]);
const solid = (c, m) => { const k = "p" + c + m.roughness; if (!matCache[k]) { matCache[k] = m.clone(); matCache[k].color.set(c); } return matCache[k]; };
function person(lady, up) {
  const g = new THREE.Group(), c = pick(lady ? DRESS : SUIT), sk = solid(pick(SKIN), skinMat), cm = solid(c, clothMat);
  const hair = new THREE.Mesh(lady ? hairLong : hairShort, solid(pick(HAIR), hairMat)); hair.position.y = 1.675;
  g.add(new THREE.Mesh(lady ? gownG : suitG, cm), new THREE.Mesh(up ? armUp : armDn, lady ? sk : cm), new THREE.Mesh(stSkin, sk), hair);
  g.scale.setScalar(lady ? 0.97 : 1.05);
  return g;
}
const sashM = mat(0xd9b65c, 0.4, 0.3);
const movers = [];
for (let i = 0; i < (MOBILE ? 9 : 17); i++) {
  const g = new THREE.Group(), a = person(false, true), b = person(true, true);
  a.position.z = -0.3; b.position.z = 0.3; b.rotation.y = Math.PI;
  [a, b].forEach((p) => { const s = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 6, 20), sashM); s.scale.set(1.1, 1.35, 1); s.position.y = 1.2; s.rotation.set(Math.PI / 2, 0.75, 0); p.add(s); });
  g.add(a, b); folk.add(g);
  const col = i % 6, row = Math.floor(i / 6);
  movers.push({ g, x: X(41.5 + col * 3.8 + (row % 2) * 1.4), z: Z(15.5 + row * 7.6 + (col % 2) * 1.8), ph: R() * 6.3, sp: 0.7 + R() * 0.5 });
}
const band = [[33, -2.4, 0], [33, 0, 1], [33, 2.4, 0], [28, 2.2, 0]].map(([x, z, l], i) => {
  const p = person(!!l, true); p.position.set(X(x), PO.h, sz + z); p.rotation.y = Math.PI / 2;
  if (!l) { const gt = new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.17, 0.17, 0.06, 18).rotateX(Math.PI / 2), new THREE.BoxGeometry(0.7, 0.05, 0.03).translate(0.45, 0, 0)]), mat(i ? 0x7c3b16 : 0x9a5a22, 0.3, 0.1)); gt.position.set(0, 1.08, 0.2); gt.rotation.z = 0.35; p.add(gt); }
  folk.add(p); return p;
});
(() => { const p = person(false, true); p.position.set(dx - 0.4, PO.h - 0.28, sz); p.rotation.y = Math.PI / 2; folk.add(p); band.push(p); })();
for (let i = 0; i < (MOBILE ? 5 : 9); i++) { const p = person(R() < 0.5, false); p.position.set(X(108.2) - (i % 2) * 0.7, 0, Z(13.5 + i * 1.55)); p.rotation.y = Math.PI / 2 + (R() - 0.5); folk.add(p); }

/* ---------- světla ---------- */
scene.add(new THREE.HemisphereLight(0xffe9cc, 0x4a3a2c, 0.62));
const key = new THREE.DirectionalLight(0xffe2b8, 0.85);
key.position.set(8, 26, -5); key.castShadow = true;
Object.assign(key.shadow.camera, { left: -28, right: 28, top: 20, bottom: -20, near: 2, far: 45 });
key.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
scene.add(key);
const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); scene.add(l); return l; };
pl(0xffc98a, 16, 16, X(20 + 11), 2.5, Z(58)); pl(0xffc98a, 16, 16, X(50), 2.5, Z(60)); pl(0xffc98a, 16, 16, X(95), 2.5, Z(59));
pl(0xffb870, 12, 12, X(113), 2.6, Z(20)); pl(0x6fb2ff, 14, 14, X(62), 2.7, Z(36));
const stageL = new THREE.SpotLight(0xffc27a, 160, 22, 0.55, 0.6, 1.7); stageL.position.set(X(44), 7.2, Z(24)); stageL.target.position.set(X(28), 1.4, Z(24)); scene.add(stageL, stageL.target);
const danceL = [[0xff6f91, 45, 17], [0x6aa8ff, 57, 30], [0xffc46b, 50, 24]].map(([c, x, y]) => { const l = new THREE.SpotLight(c, 70, 14, 0.5, 0.8, 1.6); l.position.set(X(x), 7.3, Z(y)); scene.add(l, l.target); return l; });
// svítidla a řetězy – vidět jen zevnitř
const inside = new THREE.Group(); scene.add(inside);
const lampM = glow(0xfff0d2), lamp = new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), lamps = [];
for (let i = 0; i < 14; i++) [5.2, 34].forEach((y) => lamps.push({ x: X(10 + i * 8.1), y: 7.62, z: Z(y) }));
[[6, 58, 8], [75, 117, 6]].forEach((r) => { for (let i = 0; i < r[2]; i++) [52, 62].forEach((y) => lamps.push({ x: X(r[0] + (r[1] - r[0]) * i / (r[2] - 1)), y: HS - 0.03, z: Z(y) })); });
inst(lamp, lampM, lamps, { recv: false, to: inside });
const bulbs = [];
for (let s = 0; s < 8; s++) for (let i = 0; i <= 30; i++) { const t = i / 30; bulbs.push({ x: X(26 + s * 11.2), y: 7.1 - 3.4 * t * (1 - t), z: Z(4.5 + (RAIL_S - 5) * t) }); }
inst(new THREE.SphereGeometry(0.035, 8, 6), glow(0xffdf9e), bulbs, { recv: false, to: inside });

/* ---------- značky stolů v celkovém pohledu ---------- */
const markM = new THREE.MeshBasicMaterial();
const marks = inst(new THREE.SphereGeometry(0.42, 18, 14), markM, ids.map((id) => ({ x: tables[id].x, y: tables[id].base + 2.05, z: tables[id].z, c: 0xe2bd6a })), { recv: false });
const free = (t) => Math.max(0, t.cap - t.seats.length);
const usable = (t) => t.id !== SOUND && t.cap > 0;

/* ---------- co je z místa vidět ---------- */
const TARGETS = { stage: [], floor: [], screen: [] };
for (let i = 0; i < 5; i++) [PO.x0 + 3, PO.x1 - 2].forEach((x) => TARGETS.stage.push(new THREE.Vector3(X(x), PO.h + 1.4, Z(PO.y0 + 2 + i * 3.45))));
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) TARGETS.floor.push(new THREE.Vector3(X(41 + i * 6.3), 1.2, Z(14.5 + j * 6.3)));
for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) TARGETS.screen.push(new THREE.Vector3(SCR.x + i * 3, SCR.y + j * 1.2, SCR.z + 0.1));
const ray = new THREE.Raycaster();
function seen(eye, kind) {
  const occ = curtain.visible ? occluders.concat(curtainMesh) : occluders, dir = new THREE.Vector3();
  let n = 0;
  TARGETS[kind].forEach((p) => { dir.subVectors(p, eye); const d = dir.length(); ray.set(eye, dir.normalize()); ray.near = 0.05; ray.far = d - 0.12; if (!ray.intersectObjects(occ, false).length) n++; });
  ray.near = 0; ray.far = Infinity;
  return n / TARGETS[kind].length;
}

/* ---------- kamera ---------- */
const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true; orbit.minDistance = 8; orbit.maxDistance = 85; orbit.maxPolarAngle = 1.4;
const HOME = { p: MOBILE ? new THREE.Vector3(-22, 48, 50) : new THREE.Vector3(-17, 27, 33), t: new THREE.Vector3(0, 0, 1) };
camera.position.copy(HOME.p); orbit.target.copy(HOME.t); orbit.update();
let mode = "over", sel = null, seat = 1, yaw = 0, pitch = 0, fov = 62, flying = null;
const E = new THREE.Euler(0, 0, 0, "YXZ");
const aim = (from, to) => { const d = new THREE.Vector3().subVectors(to, from); return [Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
function setMode(m) {
  mode = m; const over = m === "over";
  inside.visible = !over; marks.visible = over; beams.visible = !over;
  slabM.transparent = over; slabM.opacity = over ? 0.35 : 1; slabM.depthWrite = !over; slabM.needsUpdate = true;
  orbit.enabled = over && !flying;
}
function fly(p, q, f, done) { flying = { p0: camera.position.clone(), q0: camera.quaternion.clone(), f0: camera.fov, p, q, f, t0: performance.now(), done }; orbit.enabled = false; }
const eyeOf = (t, n) => { const p = seatPos(t, n); return new THREE.Vector3(p.x, t.base + EYE, p.z); };
let info = null;
function sit(id, n, quick) {
  const t = tables[id]; if (!t || !usable(t)) return;
  sel = id; seat = Math.min(Math.max(1, n), t.cap);
  scene.updateMatrixWorld(true);
  const eye = eyeOf(t, seat), v = { stage: seen(eye, "stage"), floor: seen(eye, "floor"), screen: seen(eye, "screen") };
  info = { v, d: { stage: eye.distanceTo(new THREE.Vector3(X(28.5), 2, Z(24))), floor: eye.distanceTo(new THREE.Vector3(X(50.5), 1, Z(24))), screen: eye.distanceTo(new THREE.Vector3(SCR.x, SCR.y, SCR.z)) } };
  let to;
  if (v.stage >= 0.2) to = new THREE.Vector3(X(30), 1.9, Z(24)); else if (v.floor >= 0.12) to = new THREE.Vector3(X(50.5), 1.1, Z(24));
  else { const door = DOORS.map((d) => new THREE.Vector3(X((d[0] + d[1]) / 2), 1.4, Z(44.3))).sort((a, b) => a.distanceTo(eye) - b.distanceTo(eye))[0]; to = door; }
  look(to, eye, quick); hideGuest(id + "#" + seat); card();
}
function look(to, eye, quick) {
  [yaw, pitch] = aim(eye, to); fov = innerWidth < innerHeight ? 74 : 60;
  const q = new THREE.Quaternion().setFromEuler(E.set(pitch, yaw, 0));
  if (quick) { camera.position.copy(eye); camera.quaternion.copy(q); camera.fov = fov; camera.updateProjectionMatrix(); flying = null; setMode("seat"); return; }
  fly(eye, q, fov, () => setMode("seat"));
}
function home() {
  hideGuest(null); setMode("over");
  const c = camera.clone(); c.position.copy(HOME.p); c.lookAt(HOME.t);
  fly(HOME.p.clone(), c.quaternion.clone(), 45, () => { orbit.target.copy(HOME.t); setMode("over"); orbit.enabled = true; });
  card();
}

/* ---------- panel ---------- */
let dataState = "load";
const word = (k) => k >= 0.7 ? ["ok", "vidíš dobře"] : k >= 0.2 ? ["mid", "vidíš jen část"] : ["no", "nevidíš"];
const freeTxt = (t) => dataState !== "ok" ? (dataState === "load" ? "Načítám obsazenost…" : "Obsazenost se nepodařilo načíst.") : free(t) ? "Volných míst: " + free(t) + " z " + t.cap : "Stůl je plný";
function card() {
  const c = $("card"), t = sel && tables[sel];
  if (!t) {
    c.innerHTML = "<h2>Vyber si stůl</h2><p>Klepni na kuličku nad stolem nebo ho najdi v seznamu nahoře. Zlatá = je tam volno, šedá = plno.</p>";
    $("pick").value = ""; return;
  }
  $("pick").value = sel;
  const half = Math.ceil(t.cap / 2), b = (n) => { const f = t.seats.indexOf(n) !== -1; return '<button data-seat="' + n + '" class="' + (f ? "full " : "") + (inSeat() && n === seat ? "cur" : "") + '" aria-label="Místo ' + n + (f ? ", obsazené" : ", volné") + '">' + n + "</button>"; };
  const row = (a, z) => { let s = ""; for (let n = a; n <= z; n++) s += b(n); return s; };
  let h = "<h2>Stůl " + sel + "</h2><p>" + t.hall + ". " + freeTxt(t) + "</p>";
  if (inSeat() && info) {
    const li = (n, k) => { const w = word(info.v[k]); return "<li><span>" + n + ", asi " + Math.round(info.d[k]) + ' m</span><b class="' + w[0] + '">' + w[1] + "</b></li>"; };
    h += '<ul class="see">' + li("Pódium", "stage") + li("Parket", "floor") + li("Plátno", "screen") + "</ul>" +
      '<div class="rowb"><button class="btn" data-a="prev" aria-label="Předchozí místo">◀</button><button class="btn" style="flex:3" data-a="none" disabled>Místo ' + seat + (t.seats.indexOf(seat) !== -1 ? " (obsazené)" : "") + '</button><button class="btn" data-a="next" aria-label="Další místo">▶</button></div>' +
      '<div class="rowb" style="margin-top:8px"><button class="btn main" data-a="home">Zpět na celý sál</button></div>';
  } else {
    h += '<div class="seats">' + row(1, half) + '<div class="t">stůl</div>' + row(half + 1, t.cap) + '</div><div class="rowb"><button class="btn main" data-a="go">Podívat se odsud</button></div>';
  }
  c.innerHTML = h;
}
let seated = false;
const inSeat = () => seated;
const go = (id, n, quick) => { seated = true; sit(id, n, quick); };
function choose(id) { const t = tables[id]; if (!t || !usable(t)) return; if (seated) { go(id, firstFree(t)); return; } sel = id; card(); }
const firstFree = (t) => { for (let n = 1; n <= t.cap; n++) if (t.seats.indexOf(n) === -1) return n; return 1; };
$("card").addEventListener("click", (e) => {
  const s = e.target.closest("[data-seat]"), a = e.target.closest("[data-a]");
  if (s) return go(sel, +s.dataset.seat);
  if (!a) return;
  const t = tables[sel];
  if (a.dataset.a === "go") go(sel, firstFree(t));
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
$("bPeople").addEventListener("click", () => { folk.visible = !folk.visible; toggle($("bPeople"), folk.visible); renderer.shadowMap.needsUpdate = true; });
curtain.visible = Q.get("zaves") === "1"; toggle($("bCurtain"), curtain.visible);
$("bCurtain").addEventListener("click", () => { curtain.visible = !curtain.visible; toggle($("bCurtain"), curtain.visible); if (seated) { const y = yaw, p = pitch; sit(sel, seat, true); yaw = y; pitch = p; } });

/* ---------- myš, prst, klávesy ---------- */
const ptr = new Map(); let down = null, pinch = 0;
canvas.addEventListener("pointerdown", (e) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); down = ptr.size === 1 ? [e.clientX, e.clientY] : null; if (mode === "seat") canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => {
  const o = ptr.get(e.pointerId); if (!o) return;
  if (mode === "seat" && !flying) {
    if (ptr.size === 1) { const k = fov / innerHeight * Math.PI / 180; yaw += (e.clientX - o[0]) * k; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - o[1]) * k)); }
    else { ptr.set(e.pointerId, [e.clientX, e.clientY]); const a = [...ptr.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch) zoom((pinch - d) * 0.12); pinch = d; }
  }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
const up = (e) => {
  ptr.delete(e.pointerId); pinch = 0;
  if (e.type === "pointerup" && down && mode === "over" && !flying && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) {
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
    const h = ray.intersectObjects([marks, clothMesh], false)[0]; if (h) choose(ids[h.instanceId]);
  }
  down = null;
};
canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
const zoom = (d) => { fov = Math.max(22, Math.min(80, fov + d)); };
canvas.addEventListener("wheel", (e) => { if (mode === "seat") { e.preventDefault(); zoom(e.deltaY * 0.03); } }, { passive: false });
addEventListener("keydown", (e) => { if (!seated || /SELECT|INPUT/.test(e.target.tagName)) return; const c = tables[sel].cap; if (e.key === "ArrowRight") go(sel, seat % c + 1); if (e.key === "ArrowLeft") go(sel, (seat + c - 2) % c + 1); if (e.key === "Escape") { seated = false; home(); } });

/* ---------- vykreslování ---------- */
let composer = null;
if (!MOBILE && Q.get("kvalita") !== "nizka") {
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.28, 0.5, 0.92)); composer.addPass(new OutputPass());
}
function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio(ratio); composer.setSize(w, h); } camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();
const clock = new THREE.Clock(); let frames = 0, tF = 0, slow = 0;
function loop() {
  requestAnimationFrame(loop); if (document.hidden) { tF = 0; return; }
  const t = clock.getElapsedTime(), now = performance.now();
  if (flying) {
    const f = flying, k = Math.min(1, (now - f.t0) / 1500), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(f.p0, f.p, e); camera.quaternion.slerpQuaternions(f.q0, f.q, e); camera.fov = f.f0 + (f.f - f.f0) * e; camera.updateProjectionMatrix();
    if (k === 1) { flying = null; f.done(); }
  } else if (mode === "seat") {
    camera.quaternion.setFromEuler(E.set(pitch, yaw, 0)); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * 0.25; camera.updateProjectionMatrix(); }
  } else orbit.update();
  if (folk.visible) {
    movers.forEach((m) => { m.g.position.set(m.x + Math.sin(t * 0.3 + m.ph) * 0.45, 0.03 + Math.abs(Math.sin(t * 2.4 + m.ph)) * 0.03, m.z + Math.cos(t * 0.27 + m.ph) * 0.45); m.g.rotation.y = t * m.sp + m.ph; });
    band.forEach((b, i) => { b.rotation.z = Math.sin(t * 2.2 + i) * 0.035; });
  }
  danceL.forEach((l, i) => l.target.position.set(X(50.5) + Math.sin(t * 0.5 + i * 2.1) * 4, 0, Z(24) + Math.cos(t * 0.42 + i * 2.1) * 3.6));
  beams.children.forEach((b, i) => { b.rotation.z = 1.22 + Math.sin(t * 0.6 + i) * 0.1; });
  if (composer) composer.render(); else renderer.render(scene, camera);
  // když to zařízení nestíhá, uber kvalitu
  frames++; if (!tF) { tF = now; frames = 0; } else if (now - tF > 2500) { const fps = frames * 1000 / (now - tF); tF = now; frames = 0; if (fps < 26 && slow < 2) { slow++; if (composer) composer = null; else ratio = Math.max(0.8, ratio * 0.7); resize(); } }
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
  marks.instanceColor.needsUpdate = true; fillPick();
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

buildSeats(); setMode("over"); orbit.enabled = true; paint(); card();
renderer.shadowMap.needsUpdate = true;
loop(); $("load").hidden = true;
if (Q.get("stul") && tables[Q.get("stul")]) go(Q.get("stul"), +Q.get("misto") || 1, true);
load(true); setInterval(() => { if (!document.hidden) load(false); }, 60000);
