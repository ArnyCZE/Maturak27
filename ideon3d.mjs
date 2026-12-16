/* 3D Ideon (ovládací centrum i hlavní stránka): přízemí + galerie se schody, stoly podle obsazenosti,
   klik na stůl = okénko s místy (v ovládacím centru i kdo si je zarezervoval), hosté u stolů, učitelé s čepicemi,
   pan ředitel, zvukaři u mixpultu, kamera na galerii → kabel → projektor mezi sály → plátno nad zvukařem,
   tančící maturanti se šerpami, lidé u baru a ve fotokoutcích, výzdoba.
   Ovládání: táhnout = otočit, kolečko / dva prsty = přiblížit, pravé tlačítko = posunout.
   Data: ovládací centrum posílá window.__ideon + událost „ideon-data“; hlavní stránka (data-public="1") si je načte sama. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const P = window.IDEON_PLAN;
const CFG = window.PLES_CONFIG || {};
const host = document.getElementById("stage3");
const PUBLIC = !!(host && host.dataset.public === "1");
const TOUCH = window.matchMedia("(pointer: coarse)").matches;
const MOBILE = TOUCH || window.innerWidth < 760;

function start() {
  try { init(); } catch (e) { host.innerHTML = '<p class="s3-err">3D se v tomhle prohlížeči nepodařilo spustit.</p>'; console.error(e); }
}
if (P && host) {
  if (PUBLIC && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: "400px" });
    io.observe(host);
  } else start();
}

function jsonp(params) {
  return new Promise((resolve) => {
    const cb = "__i3" + Date.now() + Math.floor(Math.random() * 1e5), s = document.createElement("script");
    const t = setTimeout(() => fin(null), 30000);
    function fin(d) { clearTimeout(t); s.remove(); delete window[cb]; resolve(d); }
    window[cb] = fin;
    s.onerror = () => fin(null);
    s.src = CFG.api + "?" + new URLSearchParams(params).toString() + "&callback=" + cb;
    document.head.appendChild(s);
  });
}

function init() {
  const G = P.floors.ground, GA = P.floors.gallery;
  const OX = G.w / 2, OZ = G.h / 2, GY = 7;
  const GOLD = 0xd4af37;
  const px = (x) => x - OX, pz = (y) => y - OZ;
  const g2p = (x, y) => [20.5 + (x - 17) * 1.37, 3 + (y - 1) * 0.725];
  const teach = CFG.teacherTables || [];
  const SOUND = "VS 5";

  /* ---------- scéna ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: !MOBILE, alpha: true });
  renderer.setPixelRatio(Math.min(MOBILE ? 1.5 : 2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0c0d0d, 170, 320);
  const camera = new THREE.PerspectiveCamera(MOBILE ? 50 : 40, 1, 0.5, 800);
  const HOME = { pos: new THREE.Vector3(-58, 78, 92), target: new THREE.Vector3(4, 0, 2) };
  if (MOBILE) HOME.pos.set(-62, 105, 118);
  camera.position.copy(HOME.pos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 12;
  controls.maxDistance = 260;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.45;

  scene.add(new THREE.HemisphereLight(0xfff3d6, 0x15130f, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-40, 90, 60);
  scene.add(sun);

  const mats = {};
  function mat(color, o = {}) {
    const k = color + JSON.stringify(o);
    if (!mats[k]) mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.05 }, o));
    return mats[k];
  }
  function box(w, h, d, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    return m;
  }
  function edges(w, h, d, x, y, z, color = GOLD, opacity = 0.4) {
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    l.position.set(x, y, z);
    return l;
  }
  function textTex(text, w, h, size) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.font = "600 " + size + "px Cinzel, Georgia, serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#b8860b"); gr.addColorStop(0.5, "#fff1b8"); gr.addColorStop(1, "#d4af37");
    g.fillStyle = gr;
    g.fillText(text, w / 2, h / 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function label(text, x, y, z, scale = 1, parent = scene) {
    /* jen názvy sálů */ if (!/sál/i.test(text)) { const d = new THREE.Sprite(); d.visible = false; return d; }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(text, 512, 128, 54), transparent: true, depthWrite: false }));
    s.scale.set(13 * scale, 3.25 * scale, 1);
    s.position.set(x, y, z);
    parent.add(s);
    return s;
  }
  const hall = (G.rooms || [])[0];
  /* bar pod galerií */
  const zones = (G.zones || []).map((z) => Object.assign({}, z));
  (function () {
    const gx = 20.5 + (98 - 17) * 1.37;                       // osa pravého křídla galerie v plánku
    const y0 = 3 + (12 - 1) * 0.725 - 1.5;                    // hned za podestou se schody
    zones.forEach((z) => {
      const c = (z.cls || "").split(" ")[0];
      if (c === "bar") Object.assign(z, { x: gx - 3.9, y: y0, w: 3.4, h: 19 });
      if (c === "cloak") Object.assign(z, { x: gx - 0.2, y: y0, w: 4.1, h: 19 });
      if (c === "photo" && z.x > 100) Object.assign(z, { x: 122.5, y: 44.5, w: 9, h: 8 });   /* fotokoutek do rohu */
      if (/vdoor/.test(z.cls || "") && z.x > 119) z.cls = "door nowall";   // původní vstup do šatny
    });
  })();
  const zonesOf = (c) => zones.filter((z) => (z.cls || "").split(" ")[0] === c);

  /* ---------- přízemí ---------- */
  scene.add(box(G.w + 6, 1, G.h + 6, mat(0x111312), 0, -0.5, 0));
  (G.rooms || []).forEach((r) => {
    const cx = px(r.x + r.w / 2), cz = pz(r.y + r.h / 2);
    scene.add(box(r.w, 0.12, r.h, mat(0x1c1f1d), cx, 0.06, cz));
    scene.add(edges(r.w, 3, r.h, cx, 1.5, cz, GOLD, 0.28));
  });
  let danceMat = null, danceRect = null;
  zones.forEach((z) => {
    const cls = (z.cls || "").split(" ");
    if (/door|nowall/.test(z.cls || "")) return;
    const cx = px(z.x + z.w / 2), cz = pz(z.y + z.h / 2);
    if (cls[0] === "solid") {
      scene.add(box(z.w, 1.4, z.h, mat(0x2a2416, { metalness: 0.3, roughness: 0.5 }), cx, 0.7, cz));
      scene.add(edges(z.w, 1.4, z.h, cx, 0.7, cz, GOLD, 0.9));
    } else if (cls[0] === "floor-dance") {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const g = c.getContext("2d");
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#2a2214" : "#b8913a"; g.fillRect(i * 32, j * 32, 32, 32); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      danceMat = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.4 });
      scene.add(box(z.w, 0.15, z.h, danceMat, cx, 0.1, cz));
      danceRect = { x0: px(z.x) + 1.5, x1: px(z.x + z.w) - 1.5, z0: pz(z.y) + 1.5, z1: pz(z.y + z.h) - 1.5 };
    } else if (cls[0] === "bar") {
      scene.add(box(z.w, 2.2, z.h, mat(0x23201a, { metalness: 0.5, roughness: 0.35 }), cx, 1.1, cz));
      scene.add(edges(z.w, 2.2, z.h, cx, 1.1, cz, GOLD, 0.8));
      // lahve na baru
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 8), mat([0x2e7d32, 0x8c1c3a, GOLD, 0xeeeeee][i % 4], { metalness: 0.3, roughness: 0.2 }));
        b.position.set(px(z.x + z.w * 0.7), 2.6, pz(z.y + 1 + i * (z.h - 2) / 9));
        scene.add(b);
      }
      label("Bar", cx, 5.5, cz, 0.6);
    } else if (cls[0] === "stairs" && false) {
      // schody nahoru na galerii – stoupají podél delší strany zóny
      const N = 10, alongX = z.w >= z.h, len = alongX ? z.w : z.h, wide = alongX ? z.h : z.w;
      const upToRight = alongX ? cx < 0 : true;     // levé schody stoupají doprava (k sálu), pravé doleva
      for (let s = 0; s < N; s++) {
        const h = (s + 1) / N * GY, k = upToRight ? s : N - 1 - s, pos = (k + 0.5) / N * len;
        const sx = alongX ? px(z.x) + pos : cx, sz = alongX ? cz : pz(z.y) + pos;
        scene.add(box(alongX ? len / N : wide, h, alongX ? wide : len / N, mat(0x2c302d), sx, h / 2, sz));
      }
      scene.add(edges(z.w, GY, z.h, cx, GY / 2, cz, GOLD, 0.35));
      label("Schody na galerii", cx, GY + 2.5, cz, 0.55);
    } else if (cls[0] === "photo") {
      // fotokoutek se zlatým rámem
      scene.add(box(z.w, 0.2, z.h, mat(0x2b2617), cx, 0.1, cz));
      const wall = box(z.w - 0.6, 5, 0.3, mat(0x16120a, { metalness: 0.2 }), cx, 2.5, pz(z.y) + 0.3);
      scene.add(wall, edges(z.w - 0.6, 5, 0.3, cx, 2.5, pz(z.y) + 0.3, GOLD, 1));
      label("Fotokoutek", cx, 6.3, pz(z.y) + 0.3, 0.5);
    } else if (cls[0] === "cloak") {
      scene.add(box(z.w, 0.2, z.h, mat(0x2b2617), cx, 0.1, cz));
      scene.add(box(0.5, 1.3, z.h - 2, mat(0x23201a, { metalness: 0.4 }), px(z.x) + 0.4, 0.65, cz), edges(0.5, 1.3, z.h - 2, px(z.x) + 0.4, 0.65, cz, GOLD, 0.7));
      for (let r = 0; r < 3; r++) {
        const rx = px(z.x + 1.6 + r * 0.9), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, z.h - 3, 6), mat(0x888888, { metalness: 0.8 }));
        rod.rotation.x = Math.PI / 2; rod.position.set(rx, 4.2, cz);
        scene.add(rod);
        for (let k = 0; k < 9; k++) scene.add(box(0.25, 2.1, 0.7, mat([0x111111, 0x2b2b3a, 0x3a2418, 0x5a5a5a][(k + r) % 4]), rx, 3.05, pz(z.y + 2 + k * (z.h - 4) / 8)));
      }
    } else {
      scene.add(box(z.w, 0.2, z.h, mat(0x222523), cx, 0.1, cz));
    }
  });

  /* ---------- stoly ---------- */
  const tableMeshes = [], tableInfo = {};
  function addTable(id, x, z, tw, th, base, parent, floor) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.9, th), mat(0x3a403c));
    m.position.set(x, base + 0.45, z);
    m.userData.id = id;
    parent.add(m);
    tableMeshes.push(m);
    tableInfo[id] = { x, z, tw, th, base, mesh: m, floor };
  }
  const groundGroup = new THREE.Group();
  scene.add(groundGroup);
  G.tables.forEach((t) => {
    const o = t[3];
    const tw = o === "v" ? G.vw : o === "h" ? G.hw : G.d * 1.15;
    const th = o === "v" ? G.vh : o === "h" ? G.hh : G.d * 0.7;
    addTable(t[0], px(t[1]), pz(t[2]), tw, th, 0, groundGroup, "Přízemí");
  });

  /* ---------- galerie ---------- */
  const galleryGroup = new THREE.Group();
  scene.add(galleryGroup);
  const gPts = GA.tables.map((t) => { const p = g2p(t[1], t[2]); return { id: t[0], x: px(p[0]), z: pz(p[1]) }; });
  const groups = { left: [], right: [], bottom: [] };
  gPts.forEach((p) => { if (p.z > pz(44)) groups.bottom.push(p); else if (p.x < 0) groups.left.push(p); else groups.right.push(p); });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1b, transparent: true, opacity: 0.72, roughness: 0.6 });
  const bounds = {};
  Object.keys(groups).forEach((k) => {
    const g = groups[k]; if (!g.length) return;
    const xs = g.map((p) => p.x), zs = g.map((p) => p.z);
    bounds[k] = { x0: Math.min.apply(null, xs) - 4, x1: Math.max.apply(null, xs) + 4, z0: Math.min.apply(null, zs) - 3.5, z1: Math.max.apply(null, zs) + 3.5 };
  });
  if (bounds.bottom && bounds.left) bounds.bottom.x0 = Math.min(bounds.bottom.x0, bounds.left.x0);
  if (bounds.bottom && bounds.right) bounds.bottom.x1 = Math.max(bounds.bottom.x1, bounds.right.x1);
  if (bounds.left && bounds.bottom) bounds.left.z1 = bounds.bottom.z0;
  if (bounds.right && bounds.bottom) bounds.right.z1 = bounds.bottom.z0;
  Object.keys(bounds).forEach((k) => {
    const b = bounds[k], w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    galleryGroup.add(box(w, 0.5, d, slabMat, cx, GY - 0.25, cz));
    galleryGroup.add(edges(w, 1.6, d, cx, GY + 0.8, cz, GOLD, 0.55));
    [[b.x0 + 1, b.z0 + 1], [b.x1 - 1, b.z0 + 1], [b.x0 + 1, b.z1 - 1], [b.x1 - 1, b.z1 - 1]].forEach((q) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, GY - 0.5, 10), mat(0x2c2a24, { metalness: 0.4 }));
      col.position.set(q[0], (GY - 0.5) / 2, q[1]);
      galleryGroup.add(col);
    });
  });
  gPts.forEach((p) => addTable(p.id, p.x, p.z, 4.2, 2.4, GY, galleryGroup, "Galerie"));


  /* podle virtuální prohlídky */
  (function () {
    const hx0 = hall ? px(hall.x) : -OX, hx1 = hall ? px(hall.x + hall.w) : OX, hz0 = hall ? pz(hall.y) : -OZ;
    const L = bounds.left, R = bounds.right, B = bounds.bottom;
    const x0 = Math.min(hx0, L ? L.x0 : hx0), x1 = Math.max(hx1, R ? R.x1 : hx1);
    let wz = hz0;
    [L, R].forEach((b) => { if (b) wz = Math.min(wz, b.z0 - 4.2); });
    wz -= 0.3;
    const W = x1 - x0, H = 13, cxw = (x0 + x1) / 2;
    function plane(w, h, m, x, y, z, ry) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.position.set(x, y, z); if (ry) p.rotation.y = ry;
      scene.add(p); return p;
    }
    const cc = document.createElement("canvas"); cc.width = 256; cc.height = 4;
    const cg = cc.getContext("2d");
    for (let i = 0; i < 256; i++) {
      const v = 12 + Math.round(16 * (0.5 + 0.5 * Math.sin(i / 256 * Math.PI * 2 * 8)));
      cg.fillStyle = "rgb(" + v + "," + v + "," + (v + 5) + ")"; cg.fillRect(i, 0, 1, 4);
    }
    function curtain(w) {
      const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 6), 1);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
    }
    // okenní (severní) zeď – viditelná jen zevnitř sálu, zvenku průhledná
    plane(W, H, mat(0xe3ded2, { roughness: 0.95 }), cxw, H / 2, wz);
    const bays = Math.max(4, Math.round(W / 8.5)), bw = W / bays;
    for (let i = 0; i < bays; i++) plane(bw - 1.3, 5.6, curtain(bw - 1.3), x0 + (i + 0.5) * bw, 2.8, wz + 0.06);
    for (let i = 0; i <= bays; i++) plane(1.1, H, mat(0xf7f3ea, { roughness: 0.9 }), x0 + i * bw, H / 2, wz + 0.1);
    // černý závěs za podiem
    const pod = zonesOf("solid")[0];
    if (pod) {
      const sx = px(pod.x) - 0.5, sw = pod.h + 8, scz = pz(pod.y + pod.h / 2);
      plane(sw, 9.5, curtain(sw), sx, 4.75, scz, Math.PI / 2);
      scene.add(box(0.3, 0.5, sw, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), sx + 0.1, 9.6, scz));
    }
    // galerie: bílé zábradlí s modrým LED pásem
    const fasM = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    const ledM = new THREE.MeshBasicMaterial({ color: 0x55b8ff });
    function fascia(x, z, len, alongX) {
      if (len <= 0) return;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.6), fasM);
      f.position.set(x, GY - 0.35, z); if (!alongX) f.rotation.y = Math.PI / 2;
      galleryGroup.add(f);
      galleryGroup.add(box(alongX ? len : 0.14, 0.18, alongX ? 0.14 : len, ledM, x, GY - 0.95, z));
    }
    if (L) fascia(L.x1, (L.z0 + L.z1) / 2, L.z1 - L.z0, false);
    if (R) fascia(R.x0, (R.z0 + R.z1) / 2, R.z1 - R.z0, false);
    if (B) { const a = L ? L.x1 : B.x0, b2 = R ? R.x0 : B.x1; fascia((a + b2) / 2, B.z0, b2 - a, true); }
    // bar: červený pult jako ve skutečnosti
    zonesOf("bar").forEach((z) => {
      scene.add(box(0.14, 2.0, z.h - 0.4, mat(0xa32a1c, { roughness: 0.45, emissive: 0x2a0602 }), px(z.x) - 0.09, 1.0, pz(z.y + z.h / 2)));
    });
  })();

  /* ---------- lidé ---------- */
  const BODY = new THREE.CylinderGeometry(0.42, 0.62, 2.2, 10);
  const HEAD = new THREE.SphereGeometry(0.42, 12, 10);
  const SASH = new THREE.TorusGeometry(0.58, 0.08, 6, 18);
  const CAPB = new THREE.CylinderGeometry(0.4, 0.4, 0.22, 12);
  const CAPT = new THREE.BoxGeometry(1.15, 0.08, 1.15);
  const BALL = new THREE.SphereGeometry(0.12, 6, 6);
  const CHAIN = new THREE.TorusGeometry(0.5, 0.07, 6, 20);
  const PHONES = new THREE.TorusGeometry(0.48, 0.07, 6, 16, Math.PI);
  const DRESS = [0x1b1b2f, 0x7a1f2b, 0xd4af37, 0x0f3d3e, 0xe8e2d0, 0x4b2a6b, 0x8c1c3a, 0x1d4e89];
  const SUIT = [0x15161a, 0x1f2330, 0x2a2a2a];
  const SKIN = [0xf1c9a5, 0xe0ac86, 0xc68b62, 0xf7d9bf];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  /* postavy v2 */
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
  }
  const crowd = new THREE.Group();
  scene.add(crowd);
  const anim = [];                                 // vše, co se hýbe
  const cloakZ = zonesOf("cloak")[0];
  if (cloakZ) {
    const att = person(false, true, { body: 0xf4f1ea });
    att.scale.setScalar(0.8); att.position.set(px(cloakZ.x) + 1.1, 0.1, pz(cloakZ.y + cloakZ.h / 2)); att.rotation.y = -Math.PI / 2;
    crowd.add(att);
  }
  /* schody s podestou */
  ["left", "right"].forEach((k) => {
    const b = bounds[k]; if (!b) return;
    const pod = zonesOf("solid")[0], podX = pod ? px(pod.x + pod.w / 2) : 0;
    const N = 12, len = 10, w = 3.6, wx = (b.x0 + b.x1) / 2, dir = k === "left" ? 1 : -1;   /* podle prohlídky: oboje schody klesají do sálu */
    const sz = b.z0 - w / 2 - 0.3;                         // osa schodů podél zadní zdi
    const lx0 = Math.min(b.x0, b.x1), lx1 = Math.max(b.x0, b.x1);
    const xs = dir > 0 ? lx1 : lx0;                         // schody začínají u kraje podesty a jdou k podiu
    // podesta: navazuje přímo na konec galerie, žádná mezera
    const lw = lx1 - lx0, ld = b.z0 - (sz - w / 2), lz = (b.z0 + sz - w / 2) / 2;
    galleryGroup.add(box(lw, 0.5, ld + 0.2, slabMat, wx, GY - 0.25, lz + 0.1));
    galleryGroup.add(edges(lw, 1.6, ld + 0.2, wx, GY + 0.8, lz + 0.1, GOLD, 0.55));
    for (let i = 0; i < N; i++) {
      const h = GY * (N - i) / N, x = xs + dir * (i + 0.5) * len / N;
      scene.add(box(len / N + 0.02, h, w, mat(0x34302a, { roughness: 0.6 }), x, h / 2, sz));
      scene.add(box(0.12, 0.06, w, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), x - dir * (len / N / 2 - 0.06), h + 0.03, sz));
    }
    [-1, 1].forEach((sd) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, Math.hypot(len, GY), 6), mat(GOLD, { metalness: 0.8, roughness: 0.25 }));
      rail.position.set(xs + dir * len / 2, GY / 2 + 1.2, sz + sd * (w / 2));
      rail.rotation.z = dir * Math.atan2(len, GY);
      scene.add(rail);
    });
    label("Schody na galerii", xs + dir * len / 2, GY + 3, sz, 0.5);
    for (let j = 0; j < 2; j++) {
      const p = person(Math.random() < 0.6, j === 1);
      p.scale.setScalar(0.75);
      crowd.add(p);
      anim.push({ type: "stairs3", p, gx: wx, gz: b.z0 + 4, lz: sz, xs, dir, z: sz + (j ? 0.8 : -0.8), len, ph: j * 3.1 + (k === "right" ? 1.5 : 0) });
    }
  });

  // tanec na parketu
  if (danceRect) {
    for (let i = 0; i < (MOBILE ? 9 : 16); i++) {
      const a = person(Math.random() < 0.6, false), b = person(Math.random() < 0.6, true);
      crowd.add(a, b);
      anim.push({ type: "pair", a, b, cx: rnd(danceRect.x0 + 1, danceRect.x1 - 1), cz: rnd(danceRect.z0 + 1, danceRect.z1 - 1), ph: Math.random() * 6.3, sp: rnd(1.2, 2) });
    }
    for (let i = 0; i < (MOBILE ? 8 : 18); i++) {
      const p = person(Math.random() < 0.7, Math.random() < 0.5);
      crowd.add(p);
      anim.push({ type: "solo", p, x: rnd(danceRect.x0, danceRect.x1), z: rnd(danceRect.z0, danceRect.z1), ph: Math.random() * 6.3, sp: rnd(3, 5) });
    }
  }
  // kapela, reproduktory a nápis u podia
  const podium = zonesOf("solid")[0];
  if (podium) {
    for (let i = 0; i < 4; i++) {
      const p = person(false, false);
      p.position.set(px(podium.x + podium.w * 0.4), 1.4, pz(podium.y + podium.h * (0.2 + i * 0.2)));
      const inst = box(0.3, 0.3, 1.6, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), 0.5, 1.4, 0);
      inst.rotation.x = 0.6;
      p.add(inst);
      crowd.add(p);
      anim.push({ type: "band", p, ph: i });
    }
    [podium.y + 0.8, podium.y + podium.h - 0.8].forEach((y) => {
      const sx = px(podium.x + podium.w - 0.9), sz = pz(y);
      scene.add(box(1.4, 4.5, 1.4, mat(0x111111), sx, 3.6, sz), edges(1.4, 4.5, 1.4, sx, 3.6, sz, GOLD, 0.6));
    });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.6),
      new THREE.MeshBasicMaterial({ map: textTex("MATURITNÍ PLES 4.F & 4.H", 1400, 230, 120), transparent: true, side: THREE.DoubleSide, visible: false }));
    banner.position.set(px(podium.x + 1), 10, pz(podium.y + podium.h / 2));
    banner.rotation.y = Math.PI / 2;
    scene.add(banner);
  }
  // lidé u baru – stojí, popíjí, chodí sem a tam
  const bar = zonesOf("bar")[0];
  if (bar) {
    const fx = px(bar.x) - 1.3;
    for (let i = 0; i < (MOBILE ? 5 : 8); i++) {
      const p = person(Math.random() < 0.5, Math.random() < 0.5);
      p.scale.setScalar(0.85);
      p.position.set(fx - (i % 2) * 0.9, 0.1, pz(bar.y + 1.5 + i * (bar.h - 3) / 7));
      p.rotation.y = Math.PI / 2;
      crowd.add(p);
      anim.push({ type: "sway", p, ph: i });
    }
    for (let i = 0; i < (MOBILE ? 3 : 6); i++) {
      const p = person(Math.random() < 0.6, Math.random() < 0.5);
      p.scale.setScalar(0.85);
      crowd.add(p);
      anim.push({ type: "walk", p, ax: fx - 2, az: pz(bar.y + rnd(2, bar.h - 2)), bx: px(bar.x - rnd(14, 26)), bz: pz(bar.y + rnd(0, bar.h)), ph: Math.random() * 6.3, sp: rnd(0.12, 0.2) });
    }
  }
  /* víc akce u baru */
  if (bar) {
    const fx2 = px(bar.x) - 1.3, back = px(bar.x + bar.w) + 0.15;
    for (let i = 0; i < 2; i++) {
      const p = person(false, false, { body: 0xf4f1ea });
      p.scale.setScalar(0.85);
      crowd.add(p);
      anim.push({ type: "walk", p, ax: back, az: pz(bar.y + 2), bx: back, bz: pz(bar.y + bar.h - 2), ph: i * 3, sp: 0.35 });
    }
    for (let i = 0; i < (MOBILE ? 4 : 8); i++) {
      const p = person(Math.random() < 0.6, Math.random() < 0.5);
      p.scale.setScalar(0.85);
      const grp = Math.floor(i / 4), ang = (i % 4) / 4 * Math.PI * 2;
      const gx = fx2 - 5 - grp * 4, gz = pz(bar.y + bar.h * (0.3 + grp * 0.4));
      p.position.set(gx + Math.cos(ang) * 1.1, 0.1, gz + Math.sin(ang) * 1.1);
      p.lookAt(gx, 0.1, gz);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xf3d77a, transparent: true, opacity: 0.85, metalness: 0.3, roughness: 0.1 }));
      glass.position.set(0, 2.0, 0.55);
      p.add(glass);
      crowd.add(p);
      anim.push({ type: "cheer", p, glass, ph: grp * 1.7 });
    }
  }
  // fotokoutky – lidé pózují, blesk
  const flashes = [];
  zonesOf("photo").forEach((z) => {
    const cx = px(z.x + z.w / 2), back = pz(z.y) + 1.6, n = 3;
    for (let i = 0; i < n; i++) {
      const p = person(Math.random() < 0.6, i !== 1);
      p.scale.setScalar(0.85);
      p.position.set(cx + (i - 1) * 1.3 * Math.min(1, z.w / 9), 0.2, back + 0.3);
      crowd.add(p);
      anim.push({ type: "pose", p, ph: i });
    }
    const camX = cx, camZ = pz(z.y + z.h) - 0.8;
    [-0.6, 0.6, 0].forEach((dx, i) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 5), mat(0x333333));
      leg.position.set(camX + (i < 2 ? dx * 0.6 : 0), 1.3, camZ + (i === 2 ? 0.4 : -0.2));
      scene.add(leg);
    });
    scene.add(box(0.9, 0.6, 0.6, mat(0x111111), camX, 2.8, camZ));
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
    fl.position.set(camX, 3.2, camZ - 0.3);
    scene.add(fl);
    const pl = new THREE.PointLight(0xffffff, 0, 10);
    pl.position.copy(fl.position);
    scene.add(pl);
    flashes.push({ fl, pl, ph: Math.random() * 5 });
  });

  // hosté u stolů (podle obsazených míst)
  const MAXG = 1100;
  const gBodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.36, 0.5, 4, sg(12)), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1 }), MAXG);
  const gHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, sg(14), sg(10)), new THREE.MeshStandardMaterial({ roughness: 0.55 }), MAXG);
  const gHair = new THREE.InstancedMesh(new THREE.SphereGeometry(0.33, sg(12), 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ roughness: 0.85 }), MAXG);
  const tmpC = new THREE.Color(), M4 = new THREE.Matrix4();
  for (let i = 0; i < MAXG; i++) { gBodies.setColorAt(i, tmpC.setHex(pick(DRESS))); gHeads.setColorAt(i, tmpC.setHex(pick(SKIN))); gHair.setColorAt(i, tmpC.setHex(pick(HAIRC))); }
  gBodies.count = 0; gHeads.count = 0; gHair.count = 0;
  crowd.add(gBodies, gHeads, gHair);
  const teachers = new THREE.Group();                  // učitelé s čepicemi – přestaví se podle dat
  crowd.add(teachers);
  const director = person(false, false, { body: 0x0f0f12, cap: GOLD, chain: true });
  director.scale.setScalar(0.78);
  const dirLabel = label("Pan ředitel", 0, 5.2, 0, 0.55, director);
  dirLabel.visible = false;
  const dirLight = new THREE.PointLight(0xf3d77a, 6, 9);
  dirLight.position.set(0, 5, 0);
  director.add(dirLight);
  crowd.add(director);
  /* obličej ředitele */ /* obličej v2 */ /* obličej 3d */
  (function () {
    if (PUBLIC) return;   /* v14 */
    const img = new Image();
    img.onload = () => {
      // textura kolem celé hlavy: holá hlava v barvě kůže, obličej vpředu (u = 0.25 míří ke stolu)
      const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d");
      g.fillStyle = "#e6c2a6"; g.fillRect(0, 0, W, H);
      const cw = img.width * 0.74, sx = img.width * 0.12, sy = img.height * 0.07;   // výřez hlavy z fotky
      const fx = W * 0.25, fy = H * 0.52, fw = W * 0.34, fh = H * 0.78;
      g.save(); g.beginPath(); g.ellipse(fx, fy, fw / 2, fh / 2, 0, 0, Math.PI * 2); g.clip();
      g.drawImage(img, sx, sy, cw, cw * (fh / fw), fx - fw / 2, fy - fh / 2, fw, fh);
      g.restore();
      // měkký přechod okraje obličeje do kůže
      const gr = g.createRadialGradient(fx, fy, fw * 0.36, fx, fy, fw * 0.52);
      gr.addColorStop(0, "rgba(230,194,166,0)"); gr.addColorStop(1, "rgba(230,194,166,1)");
      g.save(); g.scale(1, fh / fw); g.fillStyle = gr; g.beginPath(); g.arc(fx, fy * fw / fh, fw * 0.52, 0, Math.PI * 2); g.fill(); g.restore();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
      head.position.y = 2.57;
      head.scale.set(0.7, 0.8, 0.7);
      director.add(head);
      director.children[1].visible = false;           // původní kulatá hlava
    };
    img.src = "reditel.jpg?v=1";
    // na stole před ním: mlíko, máslo, sůl
    const y = 1.22, z = 1.15;
    const milk = box(0.32, 0.6, 0.32, mat(0xf7f7f2), -0.45, y + 0.3, z);
    const milkTop = box(0.32, 0.12, 0.32, mat(0x1d5fbf), -0.45, y + 0.66, z);
    const butter = box(0.42, 0.16, 0.26, mat(0xf3d66b, { roughness: 0.4 }), 0.1, y + 0.08, z + 0.1);
    const butterPack = box(0.44, 0.04, 0.28, mat(0xc9a227, { metalness: 0.5 }), 0.1, y + 0.17, z + 0.1);
    const salt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.32, 12), mat(0xffffff, { roughness: 0.3 }));
    salt.position.set(0.55, y + 0.16, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc0c0c0, { metalness: 0.9, roughness: 0.2 }));
    cap.position.set(0.55, y + 0.32, z);
    director.add(milk, milkTop, butter, butterPack, salt, cap);
  })();

  /* ---------- zvukaři u mixpultu (VS 5) ---------- */
  const sInfo = tableInfo[SOUND];
  if (sInfo) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#151515"; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = "#333"; g.fillRect(8 + i * 15, 20, 4, 90);
      g.fillStyle = "#ddd"; g.fillRect(5 + i * 15, 30 + (i * 37) % 70, 10, 8);
      g.fillStyle = ["#4caf50", "#ffc107", "#f44336"][i % 3]; g.fillRect(8 + i * 15, 8, 5, 5);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const desk = new THREE.Mesh(new THREE.BoxGeometry(sInfo.tw * 0.9, 0.35, sInfo.th * 0.8),
      [mat(0x151515), mat(0x151515), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 }), mat(0x151515), mat(0x151515), mat(0x151515)]);
    desk.position.set(sInfo.x, 1.1, sInfo.z);
    scene.add(desk);
    const along = sInfo.tw >= sInfo.th;
    [-0.7, 0.7].forEach((d, i) => {
      const p = person(false, false, { body: 0x111111, phones: true });
      p.scale.setScalar(0.78);
      p.position.set(sInfo.x + (along ? d * sInfo.tw * 0.3 : sInfo.tw / 2 + 0.9), 0.1, sInfo.z + (along ? sInfo.th / 2 + 0.9 : d * sInfo.th * 0.3));
      p.rotation.y = along ? Math.PI : -Math.PI / 2;
      crowd.add(p);
      anim.push({ type: "sway", p, ph: i * 2 });
    });
  }

  /* ---------- projekce: kamera na galerii → kabel → projektor mezi sály → plátno nad zvukařem ---------- */
  function bttfTex() {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 400;
    const g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 1024, 400); gr.addColorStop(0, "#1a1306"); gr.addColorStop(1, "#3a2a0a");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 400);
    g.fillStyle = "#f3d77a"; g.font = "700 84px Cinzel, Georgia, serif"; g.textAlign = "center";
    g.fillText("BACK TO THE FUTURE", 512, 180);
    g.font = "500 40px Georgia, serif"; g.fillText("Maturitní ples 4.F & 4.H · 2027", 512, 270);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const sTab = G.tables.filter((t) => t[0] === SOUND)[0] || [SOUND, 58.8, 7.1];
  const SW = 26, SH = 10;
  const scrPos = new THREE.Vector3(px(sTab[1]), 10.5, pz(hall ? hall.y : 3) + 0.2);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: bttfTex() }));
  screen.position.copy(scrPos);
  scene.add(screen, edges(SW + 0.6, SH + 0.6, 0.2, scrPos.x, scrPos.y, scrPos.z - 0.1, GOLD, 0.9));
  label("Projekce", scrPos.x, scrPos.y + SH / 2 + 1.6, scrPos.z + 0.5, 0.55);

  /* projektor pod galerií */
  const projBase = new THREE.Vector3(px(66.9), 0, bounds.bottom ? bounds.bottom.z0 + 1.3 : pz(44.3) - 2.5);
  const projector = new THREE.Group();
  projector.position.set(projBase.x, GY - 1.35, projBase.z);
  projector.scale.setScalar(0.75);
  const pBody = box(2.4, 1.1, 2.6, mat(0x1b1b1b, { metalness: 0.4, roughness: 0.4 }), 0, 0, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.6, 14), mat(0x0a0a0a, { metalness: 0.8, roughness: 0.2 }));
  lens.rotation.x = Math.PI / 2; lens.position.set(0, 0, 1.55);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.36, 14), new THREE.MeshBasicMaterial({ color: 0xfff6d6 }));
  glass.position.set(0, 0, 1.86);
  projector.add(pBody, edges(2.4, 1.1, 2.6, 0, 0, 0, GOLD, 0.8), lens, glass);
  scene.add(projector);
  projector.lookAt(scrPos);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), mat(0x2a2a2a, { metalness: 0.5 }));
  stand.position.set(projBase.x, GY - 0.8, projBase.z);
  scene.add(stand);
  label("Projektor", projBase.x, GY - 3, projBase.z - 1, 0.45);
  projector.updateMatrixWorld();
  const apex = glass.getWorldPosition(new THREE.Vector3());
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => new THREE.Vector3(scrPos.x + q[0] * SW / 2, scrPos.y + q[1] * SH / 2, scrPos.z + 0.05));
  const bPos = [];
  for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4]; bPos.push(apex.x, apex.y, apex.z, a.x, a.y, a.z, b.x, b.y, b.z); }
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute("position", new THREE.Float32BufferAttribute(bPos, 3));
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Mesh(beamGeo, beamMat));

  // kamera na galerii (místo bývalé projekce) míří na parket
  const projZone = (GA.zones || []).filter((z) => /Projekce/.test(z.t))[0];
  let rec = null;
  if (projZone) {
    const cp = g2p(projZone.x + projZone.w / 2, projZone.y + projZone.h / 2);
    const cx = px(cp[0]) - 2.5, cz = pz(cp[1]);
    [0, 2.1, 4.2].forEach((a) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 5), mat(0x333333));
      leg.position.set(cx + Math.cos(a) * 0.55, GY + 1.5, cz + Math.sin(a) * 0.55);
      leg.rotation.z = Math.cos(a) * 0.22; leg.rotation.x = -Math.sin(a) * 0.22;
      galleryGroup.add(leg);
    });
    const head = new THREE.Group();
    head.position.set(cx, GY + 3.3, cz);
    head.add(box(1.0, 0.9, 1.8, mat(0x141414, { metalness: 0.5, roughness: 0.4 }), 0, 0, 0));
    const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.8, 12), mat(0x050505, { metalness: 0.8 }));
    cl.rotation.x = Math.PI / 2; cl.position.z = 1.25;
    rec = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    rec.position.set(0.35, 0.5, 0.6);
    head.add(cl, rec);
    galleryGroup.add(head);
    if (danceRect) head.lookAt((danceRect.x0 + danceRect.x1) / 2, 2, (danceRect.z0 + danceRect.z1) / 2);
    label("Kamera", cx, GY + 5.6, cz, 0.45, galleryGroup);
    const dirv = new THREE.Vector3(0, 0, 1).applyQuaternion(head.quaternion); dirv.y = 0; dirv.normalize();
    const op = person(false, false, { body: 0x111111, phones: true });
    op.scale.setScalar(0.78);
    op.position.set(cx - dirv.x * 1.5, GY + 0.05, cz - dirv.z * 1.5);
    op.lookAt(op.position.x + dirv.x, op.position.y, op.position.z + dirv.z);
    galleryGroup.add(op);
    // kabel z kamery do projektoru (po galerii)
    const y = GY + 0.12, path = new THREE.CurvePath(), edgeZ = bounds.bottom ? bounds.bottom.z0 + 0.3 : projBase.z;
    const pts = [new THREE.Vector3(cx, GY + 3, cz), new THREE.Vector3(cx, y, cz), new THREE.Vector3(cx, y, edgeZ), new THREE.Vector3(projBase.x, y, edgeZ), new THREE.Vector3(projBase.x, GY - 0.6, projBase.z)];
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    galleryGroup.add(new THREE.Mesh(new THREE.TubeGeometry(path, 80, 0.09, 6, false), mat(0x8a6a1f, { metalness: 0.6, roughness: 0.4 })));
  }

  /* fotograf a kameraman na parketu, konfety na zemi */
  if (danceRect) {
    const cx = (danceRect.x0 + danceRect.x1) / 2, cz = (danceRect.z0 + danceRect.z1) / 2;
    const rx = (danceRect.x1 - danceRect.x0) / 2 + 1.2, rz = (danceRect.z1 - danceRect.z0) / 2 + 1.2;
    [["photo", 0], ["video", Math.PI]].forEach(([kind, ph]) => {
      const p = person(false, false, { body: 0x111111 });
      p.scale.setScalar(0.85);
      p.add(kind === "photo" ? box(0.45, 0.32, 0.3, mat(0x0a0a0a), 0, 2.55, 0.45) : box(0.4, 0.5, 0.9, mat(0x0a0a0a), 0.35, 2.75, 0.2));
      let fl = null;
      if (kind === "photo") { fl = new THREE.PointLight(0xffffff, 0, 12); fl.position.set(0, 2.8, 0.7); p.add(fl); }
      else { const r = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: 0xff2020 })); r.position.set(0.35, 3.05, 0.5); p.add(r); }
      crowd.add(p);
      anim.push({ type: "photog", p, fl, cx, cz, rx, rz, ph, sp: kind === "photo" ? 0.12 : 0.08 });
    });
    const N = MOBILE ? 150 : 450;
    const fc = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.02, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 }), N);
    const cols = [0xf3d77a, 0xffffff, 0x8c1c3a, 0xd4af37], q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      e.set(0, Math.random() * 6.3, 0); q.setFromEuler(e);
      v.set(rnd(danceRect.x0 - 1, danceRect.x1 + 1), 0.2, rnd(danceRect.z0 - 1, danceRect.z1 + 1));
      fc.setMatrixAt(i, new THREE.Matrix4().compose(v, q, one));
      fc.setColorAt(i, new THREE.Color(cols[i % 4]));
    }
    scene.add(fc);
  }
  /* ---------- výzdoba ---------- */
  const lightsGold = [], lightsWhite = [];
  if (hall) {
    const x0 = px(hall.x + 1), x1 = px(hall.x + hall.w - 1), zA = pz(hall.y + 1), zB = pz(hall.y + hall.h - 1);
    for (let s = 0; s < 7; s++) {
      const x = x0 + (x1 - x0) * (s + 0.5) / 7;
      for (let i = 0; i <= 26; i++) {
        const t = i / 26, z = zA + (zB - zA) * t, y = 16 - 3 * 4 * t * (1 - t);
        (i % 2 ? lightsWhite : lightsGold).push([x, y, z]);
      }
    }
  }
  function bulbs(list, color) {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 8, 6),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 }), Math.max(1, list.length));
    list.forEach((p, i) => m.setMatrixAt(i, M4.makeTranslation(p[0], p[1], p[2])));
    m.count = list.length;
    scene.add(m);
    return m;
  }
  const bGold = bulbs(lightsGold, 0xf3c75a), bWhite = bulbs(lightsWhite, 0xfff6dd);
  let disco = null;
  const spots = [];
  if (danceRect) {
    const cx = (danceRect.x0 + danceRect.x1) / 2, cz = (danceRect.z0 + danceRect.z1) / 2;
    disco = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 1, roughness: 0.15, flatShading: true }));
    disco.position.set(cx, 13, cz);
    scene.add(disco);
    disco.visible = false;
    [0xd4af37, 0xff4f9a, 0x45c6ff].forEach((c, i) => {
      const sl = new THREE.SpotLight(c, 6, 60, 0.32, 0.6, 0);
      sl.position.set(cx, 14, cz);
      scene.add(sl, sl.target);
      spots.push({ sl, ph: i * 2.1, cx, cz });
    });
  }
  function balloons(x, z) {
    [GOLD, 0x111111, 0xf4f1ea].forEach((c, i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 12), mat(c, { metalness: c === GOLD ? 0.6 : 0.1, roughness: 0.25 }));
      b.scale.y = 1.18;
      b.position.set(x + (i - 1) * 1.1, 6.5 + (i % 2) * 0.9, z + (i % 2 ? 0.6 : -0.4));
      scene.add(b);
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([b.position.clone(), new THREE.Vector3(x, 1.4, z)]),
        new THREE.LineBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.6 })));
    });
  }
  if (podium) { balloons(px(podium.x + 1.5), pz(podium.y + 1.5)); balloons(px(podium.x + 1.5), pz(podium.y + podium.h - 1.5)); }
  let confetti = null;
  if (hall) {
    const N = MOBILE ? 220 : 600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), cols = [new THREE.Color(0xf3d77a), new THREE.Color(0xffffff), new THREE.Color(0x8c1c3a)];
    for (let i = 0; i < N; i++) {
      pos[i * 3] = px(hall.x + Math.random() * hall.w); pos[i * 3 + 1] = Math.random() * 15; pos[i * 3 + 2] = pz(hall.y + Math.random() * hall.h);
      const c = cols[i % 3]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    confetti = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0.9 }));
    scene.add(confetti);
  }
  label("Velký sál", px(70), 19, pz(2), 1.1);
  label("Levý sál", px(30), 5, pz(57), 0.9);
  label("Pravý sál", px(96), 5, pz(57), 0.9);
  if (bounds.left) label("Galerie", (bounds.left.x0 + bounds.left.x1) / 2, GY + 5, (bounds.left.z0 + bounds.left.z1) / 2, 0.9);

  /* ---------- data: barvy stolů, hosté, učitelé, kdo si co zarezervoval ---------- */
  const LV = { l0: 0x3a403c, l1: 0xe3a33b, l2: GOLD, lt: 0x6aa6e8, lx: 0x1d201e };
  let buyers = {};                                     // stůl → [{ buyer, seats, status }]
  function seatPos(info, cap, seat) {
    const long = info.tw >= info.th, half = Math.max(1, Math.ceil(cap / 2)), i = seat - 1;
    const side = i < half ? -1 : 1, k = i % half, along = ((k + 0.5) / half - 0.5) * (long ? info.tw : info.th);
    const off = (long ? info.th : info.tw) / 2 + 0.7;
    return long ? [info.x + along, info.z + side * off] : [info.x + side * off, info.z + along];
  }
  function applyData() {
    const d = window.__ideon; if (!d) return;
    const resv = CFG.reservedNotes || {}, free = {};
    buyers = {};
    let dirSeat = { table: "VS 10", seat: 1 };
    (d.orders || []).forEach((o) => {
      if (!/^(zaplaceno|rezervace|drženo|zdarma)$/.test(o.status)) return;
      if (o.status === "zdarma") (o.items || []).forEach((i) => { free[i.table] = 1; });
      (o.items || []).forEach((i) => {
        (buyers[i.table] = buyers[i.table] || []).push({ buyer: o.buyer, seats: i.seats || [], status: o.status });
        if (o.buyer === "Burian" && i.seats && i.seats.length) dirSeat = { table: i.table, seat: i.seats[0] };
      });
    });
    while (teachers.children.length) teachers.remove(teachers.children[0]);
    let n = 0;
    Object.keys(tableInfo).forEach((id) => {
      const info = tableInfo[id], s = d.tables[id] || { cap: 8, seats: [] }, used = Math.min(s.cap, s.seats.length);
      const isTeach = teach.indexOf(id) !== -1;
      const lvl = !s.cap ? "lx" : (free[id] || isTeach || resv[id]) && used ? "lt" : used >= s.cap ? "l2" : used ? "l1" : "l0";
      info.mesh.material = mat(LV[lvl], lvl === "l2" ? { metalness: 0.6, roughness: 0.3, emissive: 0x4a3a0c } : {});
      info.used = used; info.cap = s.cap; info.seats = s.seats.slice(); info.teach = isTeach;
      if (id === SOUND) return;                        // u zvukařů sedí jen ti dva u mixpultu
      s.seats.forEach((seat) => {
        if (seat > s.cap) return;
        const p = seatPos(info, s.cap, seat);
        if (isTeach) {
          if (id === dirSeat.table && seat === dirSeat.seat) {
            director.position.set(p[0], info.base + 0.05, p[1]);
            director.lookAt(info.x, info.base + 0.05, info.z);
            return;
          }
          const t = person(false, false, { body: pick([0x1f2330, 0x2b1d3a, 0x15161a]), cap: true });
          t.scale.setScalar(0.6);
          t.position.set(p[0], info.base + 0.05, p[1]);
          t.lookAt(info.x, info.base + 0.05, info.z);
          teachers.add(t);
          return;
        }
        if (n >= MAXG) return;
        gBodies.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 0.65, p[1]));
        gHeads.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 1.62, p[1]));
        gHair.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 1.68, p[1]));
        n++;
      });
    });
    gBodies.count = gHeads.count = gHair.count = n;
    gBodies.instanceMatrix.needsUpdate = gHeads.instanceMatrix.needsUpdate = gHair.instanceMatrix.needsUpdate = true;
    if (panelId) showPanel(panelId);
  }
  window.addEventListener("ideon-data", applyData);
  applyData();
  let visible = true;
  if (PUBLIC) {
    const load = () => jsonp({ action: "state" }).then((r) => {
      if (r && r.ok && r.tables) { window.__ideon = { tables: r.tables, orders: [] }; applyData(); }
    });
    load();
    setInterval(() => { if (!document.hidden && visible) load(); }, 60000);
  }

  /* ---------- ovládání ---------- */
  const ui = document.createElement("div");
  ui.className = "s3-ui";
  ui.innerHTML = '<button data-v="all" class="on">Vše</button><button data-v="ground">Přízemí</button><button data-v="gallery">Galerie</button>' +
    '<button data-a="people" class="on">Lidé</button><button data-a="spin" class="on">Otáčení</button><button data-a="home">Výchozí pohled</button><button data-a="full">⛶</button>';
  host.appendChild(ui);
  const hint = document.createElement("div");
  hint.className = "s3-hint";
  hint.textContent = TOUCH ? "Klepni na stůl = detail · táhni = otočit · dva prsty = přiblížit"
    : "Klikni na stůl = detail · táhni = otočit · kolečko = přiblížit · pravé tlačítko = posunout";
  host.appendChild(hint);
  const tip = document.createElement("div");
  tip.className = "s3-tip"; tip.hidden = true;
  host.appendChild(tip);
  const panel = document.createElement("div");
  panel.className = "s3-panel"; panel.hidden = true;
  host.appendChild(panel);
  let panelId = null;

  // na mobilu na hlavní stránce nesmí 3D „ukrást“ posouvání stránky – ovládání se zapíná tlačítkem
  if (PUBLIC && TOUCH) {
    controls.enabled = false;
    renderer.domElement.style.touchAction = "pan-y";
    const tb = document.createElement("button");
    tb.className = "s3-touch";
    tb.textContent = "👆 Ovládat 3D";
    host.appendChild(tb);
    tb.addEventListener("click", () => {
      controls.enabled = !controls.enabled;
      renderer.domElement.style.touchAction = controls.enabled ? "none" : "pan-y";
      tb.textContent = controls.enabled ? "✓ Hotovo" : "👆 Ovládat 3D";
      tb.classList.toggle("on", controls.enabled);
      if (controls.enabled) { controls.autoRotate = false; syncBtns(); }
    });
  }

  function syncBtns() {
    ui.querySelector('[data-a="spin"]').classList.toggle("on", controls.autoRotate);
    ui.querySelector('[data-a="people"]').classList.toggle("on", crowd.visible);
  }
  controls.addEventListener("start", () => { controls.autoRotate = false; syncBtns(); });
  function fly(pos, target) {
    const p0 = camera.position.clone(), t0 = controls.target.clone(), st = performance.now();
    (function step() {
      const k = Math.min(1, (performance.now() - st) / 700), e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(p0, pos, e);
      controls.target.lerpVectors(t0, target, e);
      if (k < 1) requestAnimationFrame(step);
    })();
  }
  ui.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.v) {
      ui.querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("on", x === b));
      const v = b.dataset.v;
      galleryGroup.visible = v !== "ground";
      if (v === "gallery") fly(new THREE.Vector3(-20, 62, 80), new THREE.Vector3(10, GY, 8));
      else if (v === "ground") fly(new THREE.Vector3(-40, 55, 70), new THREE.Vector3(0, 0, 4));
      else fly(HOME.pos.clone(), HOME.target.clone());
    }
    if (b.dataset.a === "people") { crowd.visible = !crowd.visible; syncBtns(); }
    if (b.dataset.a === "spin") { controls.autoRotate = !controls.autoRotate; syncBtns(); }
    if (b.dataset.a === "home") fly(HOME.pos.clone(), HOME.target.clone());
    if (b.dataset.a === "full") {
      if (document.fullscreenElement) document.exitFullscreen(); else if (host.requestFullscreen) host.requestFullscreen();
    }
  });

  /* ---------- klik na stůl: okénko s místy ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const HALLN = { VS: "Velký sál", LS: "Levý sál", PS: "Pravý sál", G: "Galerie" };
  function showPanel(id) {
    const info = tableInfo[id]; if (!info) return;
    panelId = id;
    const cap = info.cap || 8, seats = info.seats || [], list = buyers[id] || [], who = {};
    list.forEach((b) => b.seats.forEach((s) => { who[s] = b; }));
    const kind = id === SOUND ? "zvukaři" : info.teach ? "stůl učitelů" : (CFG.reservedNotes || {})[id] ? "rezervováno" : "";
    let html = '<button class="s3-x" aria-label="Zavřít">×</button><b>Stůl ' + esc(id) + "</b><small>" + esc(HALLN[id.split(" ")[0]] || "") + (kind ? " · " + kind : "") + "</small>" +
      '<div class="s3-occ">obsazeno <b>' + seats.length + "</b> z " + cap + " · volno " + Math.max(0, cap - seats.length) + "</div>" +
      '<div class="s3-seats">' + Array.from({ length: cap }, (_, i) => {
        const s = i + 1, taken = seats.indexOf(s) !== -1, b = who[s];
        const cls = !taken ? "free" : b && b.status === "zdarma" ? "zd" : b && b.status === "zaplaceno" ? "paid" : "res";
        return '<span class="' + cls + '" title="' + (b && !PUBLIC ? esc(b.buyer) : taken ? "obsazeno" : "volné") + '">' + s + "</span>";
      }).join("") + "</div>";
    if (!PUBLIC) {
      html += list.length ? '<div class="s3-who">' + list.map((b) => "<div><b>" + esc(b.buyer) + "</b><small>místa " + esc(b.seats.slice().sort((a, c) => a - c).join(", ")) +
        " · " + esc(b.status) + "</small></div>").join("") + "</div>" : '<div class="s3-who"><small>Zatím nikdo.</small></div>';
    } else {
      html += '<div class="s3-leg"><span class="free">volné</span><span class="res">obsazené</span></div>';
    }
    panel.innerHTML = html;
    panel.hidden = false;
  }
  panel.addEventListener("click", (e) => { if (e.target.closest(".s3-x")) { panel.hidden = true; panelId = null; } });

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function hitTable(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(tableMeshes.filter((m) => m.parent.visible), false)[0];
    return hit ? hit.object.userData.id : null;
  }
  let lastMove = 0, down = null;
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (TOUCH) return;
    const now = performance.now(); if (now - lastMove < 40) return; lastMove = now;
    const id = hitTable(e), r = renderer.domElement.getBoundingClientRect();
    if (!id) { tip.hidden = true; renderer.domElement.style.cursor = "grab"; return; }
    const info = tableInfo[id];
    tip.hidden = false;
    tip.innerHTML = "<b>" + esc(id) + "</b> · obsazeno " + (info.used || 0) + " z " + (info.cap || 8) + "<br><small>klikni pro detail</small>";
    tip.style.left = (e.clientX - r.left + 14) + "px";
    tip.style.top = (e.clientY - r.top + 10) + "px";
    renderer.domElement.style.cursor = "pointer";
  });
  renderer.domElement.addEventListener("pointerleave", () => { tip.hidden = true; });
  renderer.domElement.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return; }
    down = null;
    const id = hitTable(e);
    if (id) { showPanel(id); tip.hidden = true; controls.autoRotate = false; syncBtns(); }
  });

  /* ---------- velikost a animace ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px";
    renderer.domElement.style.height = h + "px";
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(host);

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const t = clock.getElapsedTime();
    controls.update();
    if (crowd.visible) {
      anim.forEach((d) => {
        if (d.type === "pair") {
          const ang = t * d.sp + d.ph;
          const cx = d.cx + Math.sin(t * 0.25 + d.ph) * 1.5, cz = d.cz + Math.cos(t * 0.2 + d.ph) * 1.5;
          const ox = Math.cos(ang) * 0.55, oz = Math.sin(ang) * 0.55, bob = Math.abs(Math.sin(t * 3 + d.ph)) * 0.15;
          d.a.position.set(cx + ox, 0.2 + bob, cz + oz);
          d.b.position.set(cx - ox, 0.2 + bob, cz - oz);
          d.a.rotation.y = -ang; d.b.rotation.y = -ang + Math.PI;
          [d.a, d.b].forEach((q) => { if (q.userData.arms) { q.userData.arms[0].rotation.x = -1.1; q.userData.arms[1].rotation.x = -0.6; q.userData.arms[1].rotation.z = 0.9; } });
        } else if (d.type === "solo") {
          d.p.position.set(d.x + Math.sin(t * 0.5 + d.ph) * 0.8, 0.2 + Math.abs(Math.sin(t * d.sp + d.ph)) * 0.7, d.z + Math.cos(t * 0.4 + d.ph) * 0.8);
          d.p.rotation.y = t * 1.5 + d.ph;
          if (d.p.userData.arms) { const k = Math.abs(Math.sin(t * d.sp + d.ph)); d.p.userData.arms[0].rotation.z = -(0.15 + k * 2.3); d.p.userData.arms[1].rotation.z = 0.15 + k * 2.3; }
        } else if (d.type === "band") {
          d.p.position.y = 1.4 + Math.abs(Math.sin(t * 4 + d.ph)) * 0.2;
        } else if (d.type === "sway") {
          d.p.rotation.z = Math.sin(t * 1.6 + d.ph) * 0.06;
        } else if (d.type === "pose") {
          d.p.position.y = 0.2 + Math.abs(Math.sin(t * 1.2 + d.ph)) * 0.12;
          d.p.rotation.y = Math.sin(t * 0.8 + d.ph) * 0.4;
        } else if (d.type === "stairs3") {
          // cesta: galerie → podesta → schody dolů (a zase zpět)
          const u = (Math.sin(t * 0.2 + d.ph) + 1) / 2, back = Math.cos(t * 0.2 + d.ph) < 0;
          let x, y, z, ry;
          if (u < 0.25) { const q = u / 0.25; x = d.gx; z = d.gz + (d.z - d.gz) * q; y = GY + 0.1; ry = 0; }
          else if (u < 0.4) { const q = (u - 0.25) / 0.15; x = d.gx + (d.xs - d.gx) * q; z = d.z; y = GY + 0.1; ry = d.dir * Math.PI / 2; }
          else { const q = (u - 0.4) / 0.6; x = d.xs + d.dir * q * d.len; z = d.z; y = GY * (1 - q) + 0.1; ry = d.dir * Math.PI / 2; }
          d.p.position.set(x, y, z);
          d.p.rotation.y = back ? ry + Math.PI : ry;
        } else if (d.type === "stairs2") {
          const k = (Math.sin(t * 0.25 + d.ph) + 1) / 2, up = Math.cos(t * 0.25 + d.ph) > 0;
          d.p.position.set(d.x0 + d.dir * k * d.len, GY * (1 - k) + 0.1, d.z);
          d.p.rotation.y = (up ? -1 : 1) * d.dir * Math.PI / 2;
        } else if (d.type === "stairs") {
          const k = (Math.sin(t * 0.25 + d.ph) + 1) / 2, up = Math.cos(t * 0.25 + d.ph) > 0;
          d.p.position.set(d.cx, GY * (1 - k) + 0.1, d.zTop - k * d.len);
          d.p.rotation.y = up ? 0 : Math.PI;
        } else if (d.type === "cheer") {
          const k = Math.max(0, Math.sin(t * 1.2 + d.ph));
          d.glass.position.y = 2.0 + k * 0.9; d.glass.position.z = 0.55 + k * 0.35;
        } else if (d.type === "photog") {
          const a = t * d.sp + d.ph;
          d.p.position.set(d.cx + Math.cos(a) * d.rx, 0.1, d.cz + Math.sin(a) * d.rz);
          d.p.lookAt(d.cx, 0.1, d.cz);
          if (d.fl) d.fl.intensity = ((t + d.ph) % 2.5) < 0.1 ? 60 : 0;
        } else if (d.type === "walk") {
          const k = (Math.sin(t * d.sp + d.ph) + 1) / 2;
          d.p.position.set(d.ax + (d.bx - d.ax) * k, 0.1 + Math.abs(Math.sin(t * 6 + d.ph)) * 0.08, d.az + (d.bz - d.az) * k);
          d.p.rotation.y = Math.atan2(d.bx - d.ax, d.bz - d.az) + (Math.cos(t * d.sp + d.ph) > 0 ? 0 : Math.PI);
        }
      });
      director.children[director.children.length - 1].intensity = 5 + Math.sin(t * 2) * 1.5;
      dirLabel.position.y = 5.2 + Math.sin(t * 2) * 0.25;
    }
    flashes.forEach((f) => {
      const k = (t + f.ph) % 4;
      const on = k < 0.12 ? 1 : 0;
      f.fl.material.opacity = on; f.pl.intensity = on * 40;
    });
    if (rec) rec.visible = Math.floor(t * 1.5) % 2 === 0;
    beamMat.opacity = 0.05 + Math.sin(t * 7) * 0.008;
    if (danceMat) danceMat.emissiveIntensity = 0.2 + Math.abs(Math.sin(t * 2.2)) * 0.35;
    bGold.material.emissiveIntensity = 0.7 + Math.sin(t * 3) * 0.5;
    bWhite.material.emissiveIntensity = 0.7 + Math.cos(t * 3) * 0.5;
    if (disco) disco.rotation.y = t * 0.6;
    spots.forEach((s) => s.sl.target.position.set(s.cx + Math.sin(t * 0.9 + s.ph) * 9, 0, s.cz + Math.cos(t * 1.1 + s.ph) * 9));
    if (confetti) {
      const a = confetti.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) {
        a[i + 1] -= 0.03 + (i % 7) * 0.004;
        a[i] += Math.sin(t + i) * 0.01;
        if (a[i + 1] < 0.2) a[i + 1] = 15;
      }
      confetti.geometry.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  })();
}
