/* 3D Ideon pro ovládací centrum: přízemí + galerie, stoly podle obsazenosti, hosté u stolů,
   tancující maturanti se šerpami, kapela, výzdoba. Ovládání: táhnout = otočit, kolečko/štípnutí = přiblížit,
   pravé tlačítko / dva prsty = posunout. Data přichází z konzole.html (window.__ideon + událost „ideon-data“). */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const P = window.IDEON_PLAN;
const host = document.getElementById("stage3");
if (P && host) {
  try { init(); } catch (e) { host.innerHTML = '<p class="s3-err">3D se v tomhle prohlížeči nepodařilo spustit.</p>'; console.error(e); }
}

function init() {
  const G = P.floors.ground, GA = P.floors.gallery;
  const OX = G.w / 2, OZ = G.h / 2, GY = 7;
  const GOLD = 0xd4af37;
  const px = (x) => x - OX, pz = (y) => y - OZ;
  // galerie: souřadnice jejího plánku → nad velký sál přízemí
  const g2p = (x, y) => [20.5 + (x - 17) * 1.37, 3 + (y - 1) * 0.725];

  /* ---------- scéna ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0c0d0d, 170, 320);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 800);
  const HOME = { pos: new THREE.Vector3(-58, 78, 92), target: new THREE.Vector3(4, 0, 2) };
  camera.position.copy(HOME.pos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 20;
  controls.maxDistance = 240;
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
  function textTex(text, w, h, size, plain) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.font = "600 " + size + "px Cinzel, Georgia, serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    if (plain) { g.fillStyle = plain; }
    else {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, "#b8860b"); gr.addColorStop(0.5, "#fff1b8"); gr.addColorStop(1, "#d4af37");
      g.fillStyle = gr;
    }
    g.fillText(text, w / 2, h / 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function label(text, x, y, z, scale = 1) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(text, 512, 128, 54), transparent: true, depthWrite: false }));
    s.scale.set(13 * scale, 3.25 * scale, 1);
    s.position.set(x, y, z);
    scene.add(s);
    return s;
  }

  /* ---------- přízemí ---------- */
  scene.add(box(G.w + 6, 1, G.h + 6, mat(0x111312), 0, -0.5, 0));
  (G.rooms || []).forEach((r) => {
    const cx = px(r.x + r.w / 2), cz = pz(r.y + r.h / 2);
    scene.add(box(r.w, 0.12, r.h, mat(0x1c1f1d), cx, 0.06, cz));
    scene.add(edges(r.w, 3, r.h, cx, 1.5, cz, GOLD, 0.28));
  });
  let danceMat = null, danceRect = null;
  (G.zones || []).forEach((z) => {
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
    } else if (cls[0] === "stairs") {
      for (let s = 0; s < 4; s++) scene.add(box(z.w, 0.4, z.h / 4, mat(0x2a2d2b), cx, 0.2 + s * 0.4, pz(z.y + (s + 0.5) * z.h / 4)));
    } else {
      scene.add(box(z.w, 0.2, z.h, mat(cls[0] === "cloak" || cls[0] === "photo" ? 0x2b2617 : 0x222523), cx, 0.1, cz));
    }
  });

  /* ---------- stoly ---------- */
  const tableMeshes = [], tableInfo = {};
  function addTable(id, x, z, tw, th, base, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.9, th), mat(0x3a403c));
    m.position.set(x, base + 0.45, z);
    m.userData.id = id;
    parent.add(m);
    tableMeshes.push(m);
    tableInfo[id] = { x, z, tw, th, base, mesh: m };
  }
  const groundGroup = new THREE.Group();
  scene.add(groundGroup);
  G.tables.forEach((t) => {
    const o = t[3];
    const tw = o === "v" ? G.vw : o === "h" ? G.hw : G.d * 1.15;
    const th = o === "v" ? G.vh : o === "h" ? G.hh : G.d * 0.7;
    addTable(t[0], px(t[1]), pz(t[2]), tw, th, 0, groundGroup);
  });

  /* ---------- galerie (patro) ---------- */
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
  gPts.forEach((p) => addTable(p.id, p.x, p.z, 4.2, 2.4, GY, galleryGroup));
  // projekce na galerii
  const projZone = (GA.zones || []).filter((z) => /Projekce/.test(z.t))[0];
  if (projZone) {
    const pp = g2p(projZone.x + projZone.w / 2, projZone.y + projZone.h / 2);
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
    const g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 1024, 512); gr.addColorStop(0, "#1a1306"); gr.addColorStop(1, "#3a2a0a");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#f3d77a"; g.font = "700 92px Cinzel, Georgia, serif"; g.textAlign = "center";
    g.fillText("BACK TO THE", 512, 210); g.fillText("FUTURE", 512, 320);
    g.font = "500 40px Georgia, serif"; g.fillText("Maturitní ples 4.F & 4.H · 2027", 512, 420);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: t }));
    scr.position.set(px(pp[0]) - 2, GY + 4.5, pz(pp[1]));
    scr.rotation.y = -Math.PI / 2;
    galleryGroup.add(scr);
  }

  /* ---------- lidé ---------- */
  const BODY = new THREE.CylinderGeometry(0.42, 0.62, 2.2, 10);
  const HEAD = new THREE.SphereGeometry(0.42, 12, 10);
  const SASH = new THREE.TorusGeometry(0.58, 0.08, 6, 18);
  const DRESS = [0x1b1b2f, 0x7a1f2b, 0xd4af37, 0x0f3d3e, 0xe8e2d0, 0x4b2a6b, 0x8c1c3a, 0x1d4e89];
  const SUIT = [0x15161a, 0x1f2330, 0x2a2a2a];
  const SKIN = [0xf1c9a5, 0xe0ac86, 0xc68b62, 0xf7d9bf];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function person(sash, dress) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(BODY, mat(dress ? pick(DRESS) : pick(SUIT), { roughness: 0.6 }));
    body.position.y = 1.1;
    const head = new THREE.Mesh(HEAD, mat(pick(SKIN)));
    head.position.y = 2.6;
    g.add(body, head);
    if (sash) {
      const s = new THREE.Mesh(SASH, mat(Math.random() < 0.6 ? GOLD : 0xf4f1ea, { metalness: 0.6, roughness: 0.3 }));
      s.position.y = 1.55; s.rotation.x = Math.PI / 2; s.rotation.y = 0.65;
      g.add(s);
    }
    return g;
  }
  const crowd = new THREE.Group();
  scene.add(crowd);
  const dancers = [];
  if (danceRect) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 16; i++) {          // páry tančí valčík
      const a = person(Math.random() < 0.6, false), b = person(Math.random() < 0.6, true);
      crowd.add(a, b);
      dancers.push({ type: "pair", a, b, cx: rnd(danceRect.x0 + 1, danceRect.x1 - 1), cz: rnd(danceRect.z0 + 1, danceRect.z1 - 1), ph: Math.random() * 6.3, sp: rnd(1.2, 2) });
    }
    for (let i = 0; i < 18; i++) {          // a ostatní skáčou
      const p = person(Math.random() < 0.7, Math.random() < 0.5);
      crowd.add(p);
      dancers.push({ type: "solo", p, x: rnd(danceRect.x0, danceRect.x1), z: rnd(danceRect.z0, danceRect.z1), ph: Math.random() * 6.3, sp: rnd(3, 5) });
    }
  }
  // kapela na podiu
  const podium = (G.zones || []).filter((z) => (z.cls || "").indexOf("solid") === 0)[0];
  const band = [];
  if (podium) {
    for (let i = 0; i < 4; i++) {
      const p = person(false, false);
      p.position.set(px(podium.x + podium.w * 0.4), 1.4, pz(podium.y + podium.h * (0.2 + i * 0.2)));
      const inst = box(0.3, 0.3, 1.6, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), 0.5, 1.4, 0);
      inst.rotation.x = 0.6;
      p.add(inst);
      crowd.add(p);
      band.push({ p, ph: i });
    }
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.6),
      new THREE.MeshBasicMaterial({ map: textTex("MATURITNÍ PLES 4.F & 4.H", 1400, 230, 120), transparent: true, side: THREE.DoubleSide }));
    banner.position.set(px(podium.x + 1), 10, pz(podium.y + podium.h / 2));
    banner.rotation.y = Math.PI / 2;
    scene.add(banner);
  }

  // hosté u stolů (podle obsazených míst)
  const MAXG = 1100;
  const gBodies = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.45, 1.3, 8), new THREE.MeshStandardMaterial({ roughness: 0.6 }), MAXG);
  const gHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.8 }), MAXG);
  const tmpC = new THREE.Color(), M4 = new THREE.Matrix4();
  for (let i = 0; i < MAXG; i++) { gBodies.setColorAt(i, tmpC.setHex(pick(DRESS))); gHeads.setColorAt(i, tmpC.setHex(pick(SKIN))); }
  gBodies.count = 0; gHeads.count = 0;
  crowd.add(gBodies, gHeads);

  /* ---------- výzdoba ---------- */
  const hall = (G.rooms || [])[0];
  const lightsGold = [], lightsWhite = [];
  if (hall) {
    const x0 = px(hall.x + 1), x1 = px(hall.x + hall.w - 1), zA = pz(hall.y + 1), zB = pz(hall.y + hall.h - 1);
    for (let s = 0; s < 7; s++) {
      const x = x0 + (x1 - x0) * (s + 0.5) / 7;
      for (let i = 0; i <= 26; i++) {
        const t = i / 26, z = zA + (zB - zA) * t, y = 12.5 - 3 * 4 * t * (1 - t);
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
  // disco koule a reflektory nad parketem
  let disco = null;
  const spots = [];
  if (danceRect) {
    const cx = (danceRect.x0 + danceRect.x1) / 2, cz = (danceRect.z0 + danceRect.z1) / 2;
    disco = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 2), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 1, roughness: 0.15, flatShading: true }));
    disco.position.set(cx, 13, cz);
    scene.add(disco);
    [0xd4af37, 0xff4f9a, 0x45c6ff].forEach((c, i) => {
      const sl = new THREE.SpotLight(c, 6, 60, 0.32, 0.6, 0);
      sl.position.set(cx, 14, cz);
      scene.add(sl, sl.target);
      spots.push({ sl, ph: i * 2.1, cx, cz });
    });
  }
  // balónky u podia a baru
  function balloons(x, z) {
    [GOLD, 0x111111, 0xf4f1ea].forEach((c, i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 12), mat(c, { metalness: c === GOLD ? 0.6 : 0.1, roughness: 0.25 }));
      b.scale.y = 1.18;
      b.position.set(x + (i - 1) * 1.1, 6.5 + (i % 2) * 0.9, z + (i % 2 ? 0.6 : -0.4));
      scene.add(b);
      const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([b.position.clone(), new THREE.Vector3(x, 1.4, z)]),
        new THREE.LineBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.6 }));
      scene.add(str);
    });
  }
  if (podium) { balloons(px(podium.x + 1.5), pz(podium.y + 1.5)); balloons(px(podium.x + 1.5), pz(podium.y + podium.h - 1.5)); }
  // konfety
  let confetti = null;
  if (hall) {
    const N = 600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), cols = [new THREE.Color(0xf3d77a), new THREE.Color(0xffffff), new THREE.Color(0x8c1c3a)];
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
  // popisky
  label("Velký sál", px(70), 16, pz(2), 1.1);
  label("Levý sál", px(30), 5, pz(57), 0.9);
  label("Pravý sál", px(96), 5, pz(57), 0.9);
  if (bounds.left) label("Galerie", (bounds.left.x0 + bounds.left.x1) / 2, GY + 5, (bounds.left.z0 + bounds.left.z1) / 2, 0.9);

  /* ---------- data: barvy stolů + hosté ---------- */
  const LV = { l0: 0x3a403c, l1: 0xe3a33b, l2: GOLD, lt: 0x6aa6e8, lx: 0x1d201e };
  let lastData = null;
  function seatPos(info, cap, seat) {
    const long = info.tw >= info.th, half = Math.max(1, Math.ceil(cap / 2)), i = seat - 1;
    const side = i < half ? -1 : 1, k = i % half, along = ((k + 0.5) / half - 0.5) * (long ? info.tw : info.th);
    const off = (long ? info.th : info.tw) / 2 + 0.7;
    return long ? [info.x + along, info.z + side * off] : [info.x + side * off, info.z + along];
  }
  function applyData() {
    const d = window.__ideon; if (!d) return;
    lastData = d;
    const cfg = window.PLES_CONFIG || {}, teach = cfg.teacherTables || [], resv = cfg.reservedNotes || {}, free = {};
    (d.orders || []).forEach((o) => { if (o.status === "zdarma") (o.items || []).forEach((i) => { free[i.table] = 1; }); });
    let n = 0;
    Object.keys(tableInfo).forEach((id) => {
      const info = tableInfo[id], s = d.tables[id] || { cap: 8, seats: [] }, used = Math.min(s.cap, s.seats.length);
      const lvl = !s.cap ? "lx" : (free[id] || teach.indexOf(id) !== -1 || resv[id]) && used ? "lt" : used >= s.cap ? "l2" : used ? "l1" : "l0";
      info.mesh.material = mat(LV[lvl], lvl === "l2" ? { metalness: 0.6, roughness: 0.3, emissive: 0x4a3a0c } : {});
      info.used = used; info.cap = s.cap;
      s.seats.forEach((seat) => {
        if (n >= MAXG || seat > s.cap) return;
        const p = seatPos(info, s.cap, seat);
        gBodies.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 0.65, p[1]));
        gHeads.setMatrixAt(n, M4.makeTranslation(p[0], info.base + 1.6, p[1]));
        n++;
      });
    });
    gBodies.count = gHeads.count = n;
    gBodies.instanceMatrix.needsUpdate = gHeads.instanceMatrix.needsUpdate = true;
  }
  window.addEventListener("ideon-data", applyData);
  applyData();

  /* ---------- ovládání ---------- */
  const ui = document.createElement("div");
  ui.className = "s3-ui";
  ui.innerHTML = '<button data-v="all" class="on">Vše</button><button data-v="ground">Přízemí</button><button data-v="gallery">Galerie</button>' +
    '<button data-a="people" class="on">Lidé</button><button data-a="spin" class="on">Otáčení</button><button data-a="home">Výchozí pohled</button><button data-a="full">⛶</button>';
  host.appendChild(ui);
  const hint = document.createElement("div");
  hint.className = "s3-hint";
  hint.textContent = "Táhni = otočit · kolečko / dva prsty = přiblížit · pravé tlačítko = posunout · najeď na stůl";
  host.appendChild(hint);
  const tip = document.createElement("div");
  tip.className = "s3-tip"; tip.hidden = true;
  host.appendChild(tip);
  function syncBtns() {
    ui.querySelector('[data-a="spin"]').classList.toggle("on", controls.autoRotate);
    ui.querySelector('[data-a="people"]').classList.toggle("on", crowd.visible);
  }
  controls.addEventListener("start", () => { controls.autoRotate = false; syncBtns(); });
  function fly(pos, target) {
    const p0 = camera.position.clone(), t0 = controls.target.clone(), start = performance.now();
    (function step() {
      const k = Math.min(1, (performance.now() - start) / 700), e = 1 - Math.pow(1 - k, 3);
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
      groundGroup.visible = true;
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
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let lastMove = 0;
  renderer.domElement.addEventListener("pointermove", (e) => {
    const now = performance.now(); if (now - lastMove < 40) return; lastMove = now;
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(tableMeshes.filter((m) => m.parent.visible), false)[0];
    if (!hit) { tip.hidden = true; renderer.domElement.style.cursor = "grab"; return; }
    const id = hit.object.userData.id, info = tableInfo[id];
    tip.hidden = false;
    tip.innerHTML = "<b>" + id + "</b><br>obsazeno " + (info.used || 0) + " z " + (info.cap || 8);
    tip.style.left = (e.clientX - r.left + 14) + "px";
    tip.style.top = (e.clientY - r.top + 10) + "px";
    renderer.domElement.style.cursor = "pointer";
  });
  renderer.domElement.addEventListener("pointerleave", () => { tip.hidden = true; });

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
  let visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(host);

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const t = clock.getElapsedTime();
    controls.update();
    if (crowd.visible) {
      dancers.forEach((d) => {
        if (d.type === "pair") {
          const ang = t * d.sp + d.ph;
          const cx = d.cx + Math.sin(t * 0.25 + d.ph) * 1.5, cz = d.cz + Math.cos(t * 0.2 + d.ph) * 1.5;
          const ox = Math.cos(ang) * 0.55, oz = Math.sin(ang) * 0.55, bob = Math.abs(Math.sin(t * 3 + d.ph)) * 0.15;
          d.a.position.set(cx + ox, 0.2 + bob, cz + oz);
          d.b.position.set(cx - ox, 0.2 + bob, cz - oz);
          d.a.rotation.y = d.b.rotation.y = -ang;
        } else {
          d.p.position.set(d.x + Math.sin(t * 0.5 + d.ph) * 0.8, 0.2 + Math.abs(Math.sin(t * d.sp + d.ph)) * 0.7, d.z + Math.cos(t * 0.4 + d.ph) * 0.8);
          d.p.rotation.y = t * 1.5 + d.ph;
        }
      });
      band.forEach((b) => { b.p.position.y = 1.4 + Math.abs(Math.sin(t * 4 + b.ph)) * 0.2; });
    }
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
