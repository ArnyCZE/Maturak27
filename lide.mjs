/* LIDÉ VE HŘE v22: skutečné 3D postavy s oblečením, vlasy a pohybem.
   Postavy a pohyby: Microsoft Rocketbox (MIT), převod github.com/ch-bas/rocketbox-threejs. Plesové sukně, šerpy a taneční držení jsou doplněné tady. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as klon } from "three/addons/utils/SkeletonUtils.js";

const V3 = THREE.Vector3, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fial = (h, s) => h > 280 && h < 335 && s > 0.3, zel = (h, s) => h > 85 && h < 175 && s > 0.2, bila = (h, s, v) => v > 0.42 && (s < 0.17 || (h > 150 && h < 215));
// [postava, žena, barva šatů, podle čeho se přebarví vršek, světlost originálu]
const LOOKS = [
  ["Business_Male_02", 0], ["Female_Adult_03", 1, 0x7d1430, fial, 0.62], ["Business_Male_01", 0], ["Female_Adult_17", 1, 0x0d5a44, zel, 0.66],
  ["Business_Male_03", 0], ["Female_Party_01", 1, 0xb98d3e, bila, 0.86], ["Female_Party_02", 1, 0x16131a], ["Business_Female_03", 1],
  ["Business_Male_05", 0], ["Business_Male_06", 0], ["Female_Adult_03", 1, 0x1d2f6e, fial, 0.62], ["Female_Adult_17", 1, 0x8fa3bd, zel, 0.66], ["Business_Male_04", 0], ["Female_Adult_15", 1, 0x1b2140], ["Female_Party_01", 1, 0x5b2a63, bila, 0.86], ["Business_Female_01", 1]
];

export async function nacti(o) {
  const base = new URL("./lide/", import.meta.url).href, ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  const looks = LOOKS.slice(0, o.LO ? 8 : 16), names = [...new Set(looks.map((l) => l[0]))], F = {};
  const get = async (n) => { F[n] = await ld.loadAsync(base + n + ".glb?v=2"); };
  await Promise.all([...names.flatMap((n) => [n, n + "-dav"]), "pohyb-muz", "pohyb-zena"].map(get));
  const PELV = [0.8952, 0.9194], mats = new Map();

  function recolor(tex, c, test, ref) {
    const im = tex.image, w = im.width, h = im.height, cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d"); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, w, h), p = d.data, t = [c >> 16, c >> 8 & 255, c & 255];
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], G = p[i + 1], b = p[i + 2], mx = Math.max(r, G, b), mn = Math.min(r, G, b), s = mx ? (mx - mn) / mx : 0; let H = 0;
      if (mx !== mn) { H = mx === r ? (G - b) / (mx - mn) : mx === G ? 2 + (b - r) / (mx - mn) : 4 + (r - G) / (mx - mn); H = (H * 60 + 360) % 360; }
      if (!test(H, s, mx / 255)) continue;
      const k = mx / 255 / ref; for (let q = 0; q < 3; q++) p[i + q] = Math.min(255, t[q] * k + Math.max(0, k - 1) * 60);
    }
    g.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(cv); n.flipY = tex.flipY; n.colorSpace = tex.colorSpace; n.wrapS = tex.wrapS; n.wrapT = tex.wrapT; n.channel = tex.channel; n.anisotropy = 4; return n;
  }
  function material(m, look, id) {
    const body = /_body/.test(m.name), key = m.uuid + (body ? id : ""); if (mats.has(key)) return mats.get(key);
    const hair = /_opacity/.test(m.name), map = body && look[3] ? recolor(m.map, look[2], look[3], look[4]) : m.map; if (map) map.anisotropy = 4;
    let n; if (o.LOWQ) n = new THREE.MeshLambertMaterial({ map }); else { n = m.clone(); n.map = map; n.envMap = o.envTex; n.envMapIntensity = body ? 0.2 : 0.18; n.metalness = 0; n.metalnessMap = null; n.roughnessMap = null; n.roughness = body ? 0.86 : hair ? 0.74 : 0.62; n.fog = true; if (n.normalMap) n.normalScale.multiplyScalar(body ? 1.7 : 1.2); rim(n, hair ? "0.3" : "0.2"); }
    n.color.setScalar(body ? 0.7 : hair ? 0.66 : 0.72);
    n.name = m.name; n.transparent = false; n.depthWrite = true; n.alphaTest = hair ? 0.38 : 0; n.side = hair ? THREE.DoubleSide : THREE.FrontSide; mats.set(key, n); return n;
  }
  // tenké světlo na hranách těla, jako když svítí reflektory zezadu
  const rim = (n, k) => { n.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n float rimK = pow( 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ), 3.0 ) * " + k + "; totalEmissiveRadiance += vec3( 1.0, 0.74, 0.46 ) * rimK * ( diffuseColor.rgb * 0.9 + 0.012 );").replace("#include <map_fragment>", "#include <map_fragment>\n { float lumP = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); diffuseColor.rgb = mix( vec3( lumP ), diffuseColor.rgb, 0.85 ) * ( 1.0 - 0.28 * smoothstep( 0.32, 0.7, lumP ) ); }"); }; n.customProgramCacheKey = () => "rim" + k; };
  const silk = (c0) => { const k = "s" + c0, c = new THREE.Color(c0); { const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.lerp(new THREE.Color().setRGB(l, l, l), 0.15).multiplyScalar(0.7); } if (!mats.has(k)) mats.set(k, o.LOWQ ? new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.76, metalness: 0, envMap: o.envTex, envMapIntensity: 0.22, side: THREE.DoubleSide })); return mats.get(k); };

  // tělo v základním postoji: body pro střih sukně a šerpy
  function measure(root) {
    const out = [], v = new V3();
    root.traverse((m) => { if (!m.isSkinnedMesh) return; const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
      for (let i = 0; i < si.count; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = sw.getComponent(i, k); if (q > w) { w = q; b = si.getComponent(i, k); } } const n = m.skeleton.bones[b].name; if (/Pelvis|Spine|Thigh|Calf|Foot|Toe/.test(n)) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); out.push([v.x, v.y, v.z]); } } });
    return out;
  }
  const support = (pts, y, h, a) => { const c = Math.cos(a), s = Math.sin(a); let r = 0; for (const p of pts) if (Math.abs(p[1] - y) < h) { const q = p[0] * c + p[2] * s; if (q > r) r = q; } return r; };
  // nohavice a nohy pod dlouhou sukní se nekreslí
  function noLegs(root) {
    root.traverse((m) => { if (!m.isSkinnedMesh || !/_body/.test(m.material.name)) return; const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, leg = [];
      for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (/Thigh|Calf/.test(m.skeleton.bones[si.getComponent(i, k)].name)) w += sw.getComponent(i, k); leg.push(w > 0.75); }
      const a = g.index.array, n = []; for (let i = 0; i < a.length; i += 3) if (!(leg[a[i]] && leg[a[i + 1]] && leg[a[i + 2]])) n.push(a[i], a[i + 1], a[i + 2]);
      m.geometry = g.clone(); m.geometry.setIndex(n); });
  }
  function skinned(root, geo, mat, bones) {
    const m = new THREE.SkinnedMesh(geo, mat); root.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones), m.matrixWorld.clone()); return m;
  }
  function grid(n, rows, pos, wgt, closed) {
    const p = [], si = [], sw = [], ix = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const q = pos(i, j), w = wgt(q); p.push(...q); si.push(...w[0]); sw.push(...w[1]); }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function skirt(root, B, pts, color, dav) {
    const hip = new V3(), knee = new V3(); B.Bip01_L_Thigh.getWorldPosition(hip); B.Bip01_L_Calf.getWorldPosition(knee);
    const top = hip.y + 0.17, n = dav ? 20 : 54, rows = dav ? 8 : 18, ys = Array.from({ length: rows }, (_, j) => top + (0.025 - top) * Math.pow(j / (rows - 1), 0.85)), R = [];
    for (let j = 0; j < rows; j++) { R.push([]); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, y = ys[j]; let r = support(pts, y, 0.045, a) + (j ? 0.014 : 0.007); if (j) r = Math.max(r, R[j - 1][i] + (ys[j - 1] - y) * (y > hip.y ? 0.02 : 0.2)); R[j].push(Math.max(0.07, r)); } }
    const g = grid(n, rows, (i, j) => { const a = i / n * Math.PI * 2, k = 1 + (dav ? 0.06 : 0.1) * sm(top - 0.08, 0.1, ys[j]) * Math.cos(a * (dav ? 5 : 9) + Math.sin(a * 2) * 0.8); return [Math.cos(a) * R[j][i] * k, ys[j], Math.sin(a) * R[j][i] * k]; },
      () => [[0, 0, 0, 0], [1, 0, 0, 0]]);
    // druhá sada kostí (lýtka) se vejde do čtyř vah: nejslabší se vypustí
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    for (let i = 0; i < si.count; i++) { const y = g.attributes.position.getY(i), x = g.attributes.position.getX(i), t = sm(hip.y + 0.03, hip.y - 0.3, y), c = sm(knee.y + 0.1, knee.y - 0.12, y) * (dav ? 1 : 0.55), l = sm(-0.13, 0.13, x);
      const w = [[0, 1 - t], [1, t * l * (1 - c)], [2, t * (1 - l) * (1 - c)], [3, t * l * c], [4, t * (1 - l) * c]].sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, b) => a + b[1], 0); si.setXYZW(i, ...w.map((q) => q[0])); sw.setXYZW(i, ...w.map((q) => q[1] / s)); }
    const k = skinned(root, g, silk(color), [B.Bip01_Pelvis, B.Bip01_L_Thigh, B.Bip01_R_Thigh, B.Bip01_L_Calf, B.Bip01_R_Calf]); k.name = "sukne"; return k;
  }
  function sash(root, B, pts) {
    const a0 = new V3(), a1 = new V3(); B.Bip01_L_UpperArm.getWorldPosition(a0); B.Bip01_Pelvis.getWorldPosition(a1); const hi = a0.y + 0.035, lo = a1.y + 0.04, n = 40, yc = (hi + lo) / 2, yh = (hi - lo) / 2;
    const up = pts.filter((p) => p[1] > lo - 0.1), R = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a); return Math.min(0.2, support(up, yc + yh * c * 0.94, 0.05, a) + 0.012); });
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) R[i] = Math.max(R[i], (R[(i + 1) % n] + R[(i + n - 1) % n]) / 2);
    const g = grid(n, 2, (i, j) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), d = (j - 0.5) * 0.085; return [c * R[i] - (c > 0.8 ? 0.03 : 0) - d * 0.35 * Math.abs(s), yc + yh * c + (j ? -0.04 : 0.04) * (0.45 + 0.55 * Math.abs(s)), s * R[i]]; },
      (q) => { const t = sm(lo + 0.05, hi - 0.1, q[1]); return [[0, 1, 0, 0], [1 - t, t, 0, 0]]; });
    const m = skinned(root, g, o.sashM2, [B.Bip01_Spine, B.Bip01_Spine2]); m.name = "serpa"; return m;
  }

  /* FYZIKA v25 */
  // každá sukně má vlastní pružinu: dolní lem dobíhá za tělem, při otočce se stáčí a rozšiřuje odstředivou silou
  function cloth(f) {
    const k = f.root.getObjectByName("sukne"); if (!k) return; const u = { sway: { value: new THREE.Vector2() }, twist: { value: 0 }, flare: { value: 0 }, wave: { value: 0 }, tm: { value: Math.random() * 9 } }, mt = k.material.clone(); k.material = mt; f.u = u;
    mt.onBeforeCompile = (q) => { Object.assign(q.uniforms, { uSway: u.sway, uTwist: u.twist, uFlare: u.flare, uWave: u.wave, uTm: u.tm });
      q.vertexShader = "uniform vec2 uSway; uniform float uTwist, uFlare, uWave, uTm;\n" + q.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\n float cw = pow( clamp( ( 1.0 - position.y ) / 0.95, 0.0, 1.0 ), 1.5 ); float ca = atan( position.z, position.x ); float tw = uTwist * cw; transformed.xz = mat2( cos( tw ), sin( tw ), -sin( tw ), cos( tw ) ) * transformed.xz; transformed.xz *= 1.0 + cw * ( uFlare + uWave * ( sin( ca * 5.0 - uTm * 5.0 + position.y * 5.0 ) + 0.6 * sin( ca * 3.0 + uTm * 3.4 ) ) ); transformed.xz += uSway * cw; transformed.y += cw * ( uFlare * 0.16 + dot( uSway, uSway ) * 0.5 );"); };
    mt.customProgramCacheKey = () => "sukne";
  }
  // konečky vlasů dobíhají za hlavou a lehce se hýbou
  function hair(f) {
    const hd = f.root.getObjectByName("Bip01_Head"); f.head = hd; if (!hd || !f.lady) return; const hy = new V3(); f.root.updateMatrixWorld(true); hd.getWorldPosition(hy); f.root.worldToLocal(hy);
    f.uh = { sway: { value: new THREE.Vector2() }, tm: { value: Math.random() * 9 } };
    f.root.traverse((k) => { if (!k.isMesh || !/_opacity/.test(k.material.name)) return; const old = k.material.onBeforeCompile, mt = k.material.clone(); mt.name = k.material.name; k.material = mt;
      mt.onBeforeCompile = (q) => { old(q); Object.assign(q.uniforms, { uHs: f.uh.sway, uHt: f.uh.tm }); q.vertexShader = "uniform vec2 uHs; uniform float uHt;\n" + q.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\n float hw = smoothstep( " + (hy.y + 0.1).toFixed(3) + ", " + (hy.y - 0.13).toFixed(3) + ", transformed.y ) * ( 1.0 - smoothstep( 0.07, 0.1, transformed.z ) ); transformed.xz += hw * ( uHs + 0.0035 * vec2( sin( uHt * 2.1 + transformed.y * 21.0 ), cos( uHt * 1.7 + transformed.x * 25.0 ) ) );"); };
      mt.customProgramCacheKey = () => "vlasy" + hy.y.toFixed(3); });
  }
  const hb = new THREE.Quaternion(), hr = new THREE.Quaternion(), YY = new V3(0, 1, 0);
  const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function physics(f, dt, x, z, ry) {
    const p = f.ph; if (!p || Math.hypot(x - p.x, z - p.z) > 1.2) { f.ph = { x, z, hx: x, hz: z, vx: 0, vz: 0, ry, a: ry, w: 0, sx: 0, sz: 0, om: 0 }; return; }
    if (dt <= 0) return; const n = Math.ceil(dt / 0.017), h = dt / n, vx = (x - p.x) / dt, vz = (z - p.z) / dt, om = angle(ry - p.ry) / dt, x0 = p.x, z0 = p.z, r0 = p.ry;
    for (let i = 1; i <= n; i++) { const tx = x0 + (x - x0) * i / n, tz = z0 + (z - z0) * i / n, ta = r0 + angle(ry - r0) * i / n;      // pružina s tlumením, pevný krok
      p.vx += ((tx - p.hx) * 62 - p.vx * 7.5 + vx * 3.2) * h; p.vz += ((tz - p.hz) * 62 - p.vz * 7.5 + vz * 3.2) * h; p.hx += p.vx * h; p.hz += p.vz * h; p.w += (angle(ta - p.a) * 46 - p.w * 6 + om * 2.6) * h; p.a += p.w * h; }
    const sp = Math.hypot(vx, vz), ax = vx - p.sx, az = vz - p.sz; p.sx += ax * Math.min(1, dt * 7); p.sz += az * Math.min(1, dt * 7); p.om += (om - p.om) * Math.min(1, dt * 6); p.x = x; p.z = z; p.ry = ry;
    const c = Math.cos(ry), q = Math.sin(ry), loc = (a, b) => [a * c - b * q, a * q + b * c], e = loc(p.hx - x, p.hz - z), l = Math.hypot(...e), k = l > 0.24 ? 0.24 / l : 1;
    if (f.u) { f.u.sway.value.set(e[0] * k, e[1] * k); f.u.twist.value = -Math.max(-0.7, Math.min(0.7, angle(p.a - ry))); f.u.flare.value = Math.min(0.34, p.om * p.om * 0.045 + sp * 0.03); f.u.wave.value = Math.min(0.05, 0.006 + sp * 0.014 + Math.abs(p.om) * 0.012); f.u.tm.value += dt; }
    if (f.uh) { f.uh.sway.value.set(Math.max(-0.045, Math.min(0.045, e[0] * 0.3)), Math.max(-0.045, Math.min(0.03, e[1] * 0.3))); f.uh.tm.value += dt; }
    if (f.lean) { const g = loc(ax, az); f.root.rotation.x = Math.max(-0.16, Math.min(0.16, g[1] * 0.095)); f.root.rotation.z = Math.max(-0.13, Math.min(0.13, -p.om * sp * 0.032)); }
  }
  /* TĚLO v29: kroucení trupu, švih paží, uhnutí ramenem, vrávorání, dech a pohled */
  const NB = ["Spine1", "Spine2", "Head", "L_UpperArm", "L_Forearm", "R_UpperArm", "R_Forearm", "L_Thigh", "R_Thigh"].map((n) => "Bip01_" + n), AX = new V3(), AZ = new V3(), TA = new V3(), lim = (v, a) => Math.max(-a, Math.min(a, v));
  function turn(b, axis, a) { if (Math.abs(a) < 0.0015) return; b.parent.getWorldQuaternion(hb); hr.setFromAxisAngle(axis, a).multiply(hb); b.quaternion.premultiply(hb.invert().multiply(hr)); }
  function relax(f) { f.drop = 0; if (!f.lon) return; f.lon = false; f.lb.forEach((b, i) => b.quaternion.copy(f.base[i])); }
  function layer(f, dt, w) {
    if (!f.lb) { f.lb = NB.map((n) => f.root.getObjectByName(n)); f.ft = [f.root.getObjectByName("Bip01_L_Foot"), f.root.getObjectByName("Bip01_R_Foot")]; f.bad = f.lb.concat(f.ft).some((b) => !b); f.base = NB.map(() => new THREE.Quaternion()); f.ls = { l: 0, r: 0, look: 0, run: 0, walk: 0, t: f.n * 1.7 }; }
    if (f.bad) return; const s = f.ls, k = (v) => 1 - Math.exp(-dt * v), [s1, s2, hd, la, lf, ra, rf, lt, rt] = f.lb; f.lb.forEach((b, i) => f.base[i].copy(b.quaternion)); f.lon = true; s.t += dt;
    s.l += (w.l - s.l) * k(8); s.r += (w.r - s.r) * k(8); s.run += (w.run - s.run) * k(6); s.walk += (w.walk - s.walk) * k(8);
    f.root.updateWorldMatrix(true, false); const e = f.root.matrixWorld.elements; AX.set(e[0], 0, e[2]).normalize(); AZ.set(e[8], 0, e[10]).normalize();
    f.ft[0].getWorldPosition(pa); f.ft[1].getWorldPosition(pb); const raw = pa.sub(pb).dot(AZ), st = lim(raw / 0.55, 1) * s.walk, dr = raw - (s.rw || 0); s.rw = raw;
    if (f.onstep && s.walk > 0.2 && dr * (s.rd || 0) < 0 && raw * s.rd > 0 && Math.abs(raw) > 0.09 && s.t - (s.tc || 0) > 0.2) { s.tc = s.t; f.onstep(f); } if (Math.abs(dr) > 0.0015) s.rd = dr;     // noha právě došlápla      // +1 = levá noha vpředu
    const ex = (f.gn - 1) * 0.39 * s.walk; if (ex > 0.003) { turn(lt, AX, -st * ex); turn(rt, AX, st * ex); f.drop = 0.8 * (Math.cos(0.39) - Math.cos(0.39 + ex)) * Math.abs(st); }
    // boky se otočí první, hrudník a hlava je dohánějí
    const ry = Math.atan2(e[8], e[10]), calm = w.idle || w.walk > 0 ? 1 : 0; if (s.yb === undefined) { s.yb = s.yh = ry; s.ib = 0; s.gt = 0; } s.gt += (calm - s.gt) * k(5); s.ib += ((w.idle ? 1 : 0) - s.ib) * k(3);
    s.yb += angle(ry - s.yb) * k(7.5); s.yh += angle(s.yb - s.yh) * k(11); const lagB = lim(angle(s.yb - ry), 0.55) * s.gt, lagH = lim(angle(s.yh - s.yb), 0.3) * s.gt * (w.look ? 0.3 : 1);
    const g = f.sg; let tx = 0, tz = 0, mag = 0;
    if (g) { const n = Math.ceil(dt / 0.016), q = dt / n; for (let i = 0; i < n; i++) { g.vx += (-g.x * 58 - g.vx * 6.2) * q; g.vz += (-g.z * 58 - g.vz * 6.2) * q; g.x += g.vx * q; g.z += g.vz * q; } tx = lim(g.x, 0.5); tz = lim(g.z, 0.5); mag = Math.hypot(tx, tz); if (mag < 0.002 && Math.hypot(g.vx, g.vz) < 0.01) f.sg = null; }
    const squeeze = s.l - s.r, tw = st * (0.09 + 0.1 * s.run) + squeeze * 0.34; turn(s1, YY, tw * 0.45 + lagB * 0.45); turn(s2, YY, tw * 0.55 + lagB * 0.55);
    turn(s2, AZ, st * 0.028); turn(s1, AX, 0.15 * s.run + Math.sin(s.t * 1.5) * 0.016 * s.ib); if (s.ib > 0.01) { const sh = Math.sin(s.t * 0.47) * s.ib; turn(s1, AZ, sh * 0.034); turn(hd, AZ, -sh * 0.027); }
    if (mag > 0.002) { TA.set(tz, 0, -tx).normalize(); turn(s1, TA, mag * 0.6); turn(s2, TA, mag * 0.5); turn(hd, TA, -mag * 0.45); }
    if (w.walk || w.idle || s.l > 0.02 || s.r > 0.02) {
      const free = (v) => 1 - v, sw = 0.1 + 0.42 * s.run;
      turn(la, AX, st * sw * free(s.l) - s.l * 0.38); turn(ra, AX, -st * sw * free(s.r) - s.r * 0.38); turn(lf, AX, -0.95 * s.run * free(s.l) - s.l * 1.15); turn(rf, AX, -0.95 * s.run * free(s.r) - s.r * 1.15); turn(lf, YY, -s.l * 0.75); turn(rf, YY, s.r * 0.75);
    }
    if (mag > 0.01) { const a = Math.min(1, mag * 2.6), wv = Math.sin(s.t * 13) * 0.16 * a; turn(la, AZ, a * 0.95 + wv); turn(ra, AZ, -a * 0.95 + wv); turn(la, AX, -a * 0.25); turn(ra, AX, -a * 0.25); turn(lf, AX, -a * 0.5); turn(rf, AX, -a * 0.5); }
    // hlava: nejdřív oči, potom tělo
    let to = 0; if (w.look) { f.root.getWorldPosition(pa); const a = angle(Math.atan2(w.look.x - pa.x, w.look.z - pa.z) - Math.atan2(e[8], e[10])); if (Math.abs(a) < 2.1) to = lim(a * 0.75, 0.9); } s.look += (to - s.look) * k(4.5); turn(hd, YY, s.look - tw * 0.8 + lagH + (w.shake ? Math.sin(s.t * 12.5) * 0.17 * w.shake : 0)); s.dn = (s.dn || 0) + ((w.down || 0) - (s.dn || 0)) * k(4); turn(hd, AX, s.dn * 0.42); prop(f, dt, w);
  }
  // sklenička nebo telefon v pravé ruce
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
  const shove = (f, x, z, v) => { if (!f.sg) f.sg = { x: 0, z: 0, vx: 0, vz: 0 }; f.sg.vx += x * v; f.sg.vz += z * v; };
  // převod pohybů na konkrétní postavu: výška boků, chůze na místě
  function retarget(clip, root, B, lady) {
    const rest = new V3(); B.Bip01_Pelvis.getWorldPosition(rest); const k = rest.y / PELV[lady], v = new V3();
    const tracks = clip.tracks.filter((t) => root.getObjectByName(t.name.split(".")[0])).map((t) => {
      if (!/\.position$/.test(t.name)) return t; const c = t.clone(), P = root.getObjectByName(t.name.split(".")[0]).parent, inv = P.matrixWorld.clone().invert();
      c.values = Float32Array.from(c.values); for (let i = 0; i < c.values.length; i += 3) { v.fromArray(c.values, i).applyMatrix4(P.matrixWorld); v.set(rest.x, v.y * k, rest.z).applyMatrix4(inv).toArray(c.values, i); } return c;
    });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  }
  const d3 = (x, y, z) => new V3(x, y, z).normalize(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), pa = new V3(), pb = new V3();
  function point(root, bone, child, dir) { root.updateMatrixWorld(true); bone.getWorldPosition(pa); child.getWorldPosition(pb); qa.setFromUnitVectors(pb.sub(pa).normalize(), dir); bone.getWorldQuaternion(qb); qa.multiply(qb); bone.parent.getWorldQuaternion(qb).invert(); bone.quaternion.copy(qb.multiply(qa)); }
  // klíče: [čas 0..1, pravá paže, pravé předloktí, levá paže, levé předloktí]
  function pose(name, from, keys, root, B) {
    const mx = new THREE.AnimationMixer(root), ac = mx.clipAction(from); ac.play(); const arms = ["R_UpperArm", "R_Forearm", "L_UpperArm", "L_Forearm"].map((n) => "Bip01_" + n), val = arms.map(() => []), times = keys.map((k) => k[0] * from.duration);
    keys.forEach((k) => { mx.setTime(Math.min(k[0] * from.duration, from.duration - 0.001)); [["R", 1], ["L", 3]].forEach(([s, q]) => { point(root, B["Bip01_" + s + "_UpperArm"], B["Bip01_" + s + "_Forearm"], d3(...k[q])); point(root, B["Bip01_" + s + "_Forearm"], B["Bip01_" + s + "_Hand"], d3(...k[q + 1])); }); arms.forEach((n, i) => val[i].push(...B[n].quaternion.toArray())); });
    ac.stop(); mx.uncacheRoot(root);
    return new THREE.AnimationClip(name, from.duration, from.tracks.filter((t) => !arms.includes(t.name.split(".")[0])).concat(arms.map((n, i) => new THREE.QuaternionKeyframeTrack(n + ".quaternion", times, val[i]))));
  }
  const upA = [[-0.35, 0.85, 0.35], [0.1, 0.95, 0.3]], upB = [[-0.6, 0.15, 0.75], [-0.1, 0.9, 0.4]], mir = (v) => [-v[0], v[1], v[2]];
  const POSES = (lady) => ({
    valcik: ["stroll", [lady ? [0, [-0.8, -0.3, 0.55], [-0.45, 0.35, 0.8], [0.45, -0.25, 0.85], [-0.15, 0.3, 0.95]] : [0, [-0.55, -0.55, 0.62], [0.5, 0, 0.87], [0.8, -0.3, 0.55], [0.45, 0.35, 0.8]]]],
    disko: ["stroll", [[0, ...upA, ...upB.map(mir)], [0.25, ...upB, ...upA.map(mir)], [0.5, ...upA, ...upB.map(mir)], [0.75, ...upB, ...upA.map(mir)], [1, ...upA, ...upB.map(mir)]]],
    sleva: ["idle", [[0, [-0.3, 0.95, 0.1], [0.05, 1, 0.1], [0.3, 0.95, 0.1], [-0.05, 1, 0.1]]]],
    kytara: ["idle", [[0, [-0.45, -0.85, 0], [0.7, 0.05, 0.7], [0.55, -0.7, 0.35], [0.45, 0.35, 0.8]], [0.5, [-0.45, -0.85, 0.02], [0.72, -0.12, 0.68], [0.55, -0.7, 0.35], [0.5, 0.3, 0.8]], [1, [-0.45, -0.85, 0], [0.7, 0.05, 0.7], [0.55, -0.7, 0.35], [0.45, 0.35, 0.8]]]],
    mikrofon: ["talk", [[0, [-0.35, -0.75, 0.5], [0.4, 0.75, 0.45], [0.5, -0.8, 0.25], [0.3, -0.25, 0.9]], [0.5, [-0.35, -0.72, 0.52], [0.4, 0.75, 0.45], [0.75, -0.45, 0.45], [0.5, 0.3, 0.8]], [1, [-0.35, -0.75, 0.5], [0.4, 0.75, 0.45], [0.5, -0.8, 0.25], [0.3, -0.25, 0.9]]]],
    fotak: ["idle", [[0, [-0.35, -0.45, 0.8], [0.45, 0.75, 0.5], [0.35, -0.45, 0.8], [-0.45, 0.75, 0.5]]]],
    telefon: ["idle", [[0, [-0.2, -0.92, 0.32], [0.3, 0.42, 0.85], [0.28, -0.94, 0.12], [-0.25, 0.05, 0.95]]]],
    podava: ["idle", [[0, [-0.25, -0.85, 0.4], [0.1, 0.1, 1], [0.25, -0.85, 0.4], [-0.1, 0.1, 1]]]]
  });

  const CACHE = {};
  function template(li) {
    if (CACHE[li]) return CACHE[li]; const L = looks[li], lady = L[1], root = new THREE.Group(); root.add(klon(F[L[0]].scene)); root.updateMatrixWorld(true);
    const B = {}, rest = []; root.traverse((n) => { if (n.isBone || /^Bip01/.test(n.name)) { B[n.name] = n; rest.push([n, n.position.clone(), n.quaternion.clone()]); } });
    const back = () => { rest.forEach(([n, p, q]) => { n.position.copy(p); n.quaternion.copy(q); }); root.updateMatrixWorld(true); };
    const pts = measure(root); root.traverse((m) => { if (m.isMesh) m.material = material(m.material, L, li); });
    if (lady && L[2] !== undefined) { noLegs(root); skirt(root, B, pts, L[2], false); } sash(root, B, pts);
    root.traverse((m) => { if (m.isSkinnedMesh) { m.boundingSphere = new THREE.Sphere(new V3(0, 0.95, 0), 1.25).applyMatrix4(m.matrixWorld.clone().invert()); m.castShadow = false; m.receiveShadow = !o.LOWQ; } });
    const src = F[lady ? "pohyb-zena" : "pohyb-muz"].animations, clips = {}; src.forEach((c) => { clips[c.name] = retarget(c, root, B, lady); });
    Object.entries(POSES(lady)).forEach(([n, p]) => { clips[n] = pose(n, clips[p[0]], p[1], root, B); back(); });
    return CACHE[li] = { root, clips, lady };
  }
  const SPEED = [{ walk: 1.012, stroll: 0.693 }, { walk: 1.214, stroll: 0.926 }], all = [];
  function spawn(li) {
    const T = template(li), root = klon(T.root), mx = new THREE.AnimationMixer(root), ac = {}, f = { root, mx, lady: T.lady, cur: null, wait: 0, n: all.length, serpa: root.getObjectByName("serpa") };
    f.play = (name, ts = 1, now) => { const c = T.clips[name] ? name : "idle"; if (!ac[c]) { ac[c] = mx.clipAction(T.clips[c]); ac[c].time = Math.random() * T.clips[c].duration; } ac[c].timeScale = ts; if (f.cur === c) return; if (c === "drink") ac[c].time = 0; const p = f.cur && ac[f.cur]; ac[c].enabled = true; ac[c].setEffectiveWeight(1); ac[c].play(); if (p && !now && !f.hned) { p.fadeOut(0.28); ac[c].fadeIn(0.28); } else if (p) p.stop(); f.cur = c; };
    f.speed = SPEED[T.lady]; if (!o.LOWQ || o.fyzika) { cloth(f); hair(f); } // prolnutí stoje a chůze: délka kroku roste s rychlostí, rytmus drží krok s podlahou
    f.wk = 0; f.lt = 0; f.lts = 0.8; f.gn = 1;
    f.loco = (idle, sp) => { f.play(idle); const v0 = f.speed.walk; f.lt = Math.min(1, sp / (0.8 * v0)); /* v35 */ f.gn = 1 + (f.lady ? 0.22 : 0.55) * Math.pow(Math.max(0, Math.min(1, (sp - 0.9) / 2.7)), 0.7); f.lts = Math.max(0.7, Math.min(2.1, sp / (v0 * Math.max(0.05, f.lt) * f.gn))); };
    f.blend = (dt) => {
      f.wk += (f.lt - f.wk) * (dt > 0 ? 1 - Math.exp(-dt * 12) : 1); if (f.wk < 0.004 && !f.lt) f.wk = 0; if (!ac.walk) { if (!f.wk) return; ac.walk = mx.clipAction(T.clips.walk); ac.walk.time = Math.random() * T.clips.walk.duration; ac.walk.play(); }
      for (const n in ac) if (n !== "walk") ac[n].weight = 1 - f.wk; ac.walk.enabled = true; ac.walk.weight = f.wk; ac.walk.timeScale = f.lts;
    };
    f.relax = () => relax(f); f.layer = (dt, w) => layer(f, dt, w); f.push = (x, z, v) => shove(f, x, z, v); f.step = (dt, x, z, ry) => physics(f, dt, x, z, ry); all.push(f); return f;
  }
  const men = looks.map((l, i) => i).filter((i) => !looks[i][1]), women = looks.map((l, i) => i).filter((i) => looks[i][1]), gowns = women.filter((i) => looks[i][2] !== undefined);

  // sedící hosté: jedna zmrazená póza na postavu, kreslí se hromadně
  const bake = (L, li, full) => {
    const lady = L[1], root = new THREE.Group(); root.add(klon(F[L[0] + (full ? "" : "-dav")].scene)); root.updateMatrixWorld(true); const B = {}; root.traverse((n) => { if (/^Bip01/.test(n.name)) B[n.name] = n; });
    const pts = measure(root); root.traverse((m) => { if (m.isMesh) m.material = material(m.material, L, full ? li : "d" + li); }); if (lady && L[2] !== undefined) { noLegs(root); skirt(root, B, pts, L[2], true); }
    const c = retarget(F[lady ? "pohyb-zena" : "pohyb-muz"].animations.find((a) => a.name === "sit_chair_idle"), root, B, lady), mx = new THREE.AnimationMixer(root); mx.clipAction(c).play(); mx.setTime(c.duration * ((li * 0.37 + 0.1) % 1)); root.updateMatrixWorld(true);
    const parts = []; root.traverse((m) => { if (!m.isSkinnedMesh) return; m.skeleton.update(); const s = m.geometry, n = s.attributes.position.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), v = new V3(), w = new V3(), nn = s.attributes.normal;
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i); w.fromBufferAttribute(nn, i).multiplyScalar(0.01).add(v); m.applyBoneTransform(i, v); m.applyBoneTransform(i, w); v.applyMatrix4(m.matrixWorld); w.applyMatrix4(m.matrixWorld).sub(v).normalize(); v.z -= 0.05; v.toArray(p, i * 3); w.toArray(q, i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(q, 3)); if (s.attributes.uv) g.setAttribute("uv", s.attributes.uv); g.setIndex(s.index); parts.push([g, m.material, m]); });
    // druhá póza s rukou ve vzduchu, mezi kterou a klidem se plynule přechází
    const nk = new V3(); B.Bip01_Neck.getWorldPosition(nk); if (full) {
      point(root, B.Bip01_R_UpperArm, B.Bip01_R_Forearm, d3(-0.42, -0.62, 0.66)); point(root, B.Bip01_R_Forearm, B.Bip01_R_Hand, d3(0.12, 0.72, 0.68)); root.updateMatrixWorld(true);
      parts.forEach(([g, , m]) => { const s = m.geometry.attributes.position, p = new Float32Array(s.count * 3), v = new V3(); for (let i = 0; i < s.count; i++) { v.fromBufferAttribute(s, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); v.z -= 0.05; v.toArray(p, i * 3); } g.setAttribute("position2", new THREE.BufferAttribute(p, 3)); });
    }
    return { lady, parts, nk: [nk.y, nk.z - 0.05] };
  };
  const sit = looks.map((L, li) => bake(L, li, false)), fine = looks.map((L, li) => bake(L, li, true));
  const sitT = { value: 0 }, ziv = new Map();
  function zive(m0, s) {
    const key = m0.uuid + s.nk[0].toFixed(3); if (ziv.has(key)) return ziv.get(key); const old = m0.onBeforeCompile, mt = m0.clone(), nk = { value: new THREE.Vector2(...s.nk) }, ck = m0.customProgramCacheKey();
    mt.onBeforeCompile = (q, r) => { old.call(m0, q, r); q.uniforms.uSt = sitT; q.uniforms.uNk = nk;
      q.vertexShader = "attribute vec3 position2; attribute vec4 aL; uniform float uSt; uniform vec2 uNk; float gA; vec3 rY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }\n" + q.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n gA = aL.x * (0.8 * smoothstep(uNk.x - 0.04, uNk.x + 0.05, position.y) + 0.2 * smoothstep(0.62, uNk.x, position.y)); objectNormal = rY(objectNormal, gA);").replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed = mix(position, position2, aL.y); { vec3 gP = vec3(0.0, 0.0, uNk.y); transformed = rY(transformed - gP, gA) + gP; float gW = smoothstep(0.55, uNk.x + 0.1, position.y) * aL.w; transformed.x += gW * 0.016 * sin(uSt * 0.43 + aL.z); transformed.z += gW * (0.018 * sin(uSt * 0.31 + aL.z * 2.0) + 0.0035 * sin(uSt * 1.6 + aL.z)); }"); };
    mt.customProgramCacheKey = () => "ziv" + ck; ziv.set(key, mt); return mt;
  }
  /* BLÍZCÍ */
  const NMAX = o.LO ? 14 : 28, DD = new THREE.Object3D(), ZR = new THREE.Matrix4().makeScale(0, 0, 0); let guests = [], close = [], big = null, sigN = "";
  const mtx = (q) => { DD.position.set(q.x, q.y, q.z); DD.rotation.set(0, q.ry, 0); DD.scale.setScalar(q.s); DD.updateMatrix(); return DD.matrix; };
  const far = () => { close.forEach((q) => q.v.meshes.forEach(([m, i]) => { m.setMatrixAt(i, mtx(q)); m.instanceMatrix.needsUpdate = true; })); close = []; sigN = ""; if (big) big.flat().forEach((m) => { m.count = 0; }); };
  const rnd = Math.random;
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
    live, far,
    near(cam, skip) {
      if (!big) return; const l = []; guests.forEach((q, i) => { if (q.v === skip) return; const d = Math.hypot(q.x - cam.x, q.y + 1 - cam.y, q.z - cam.z); if (d < 5.5) l.push([d, i]); });
      l.sort((a, b) => a[0] - b[0]); const pick = l.slice(0, NMAX).map((q) => q[1]).sort((a, b) => a - b), g = pick.join(); if (g === sigN) return;
      far(); sigN = g; close = pick.map((i) => guests[i]); const c = looks.map(() => 0);
      close.forEach((q) => { const k = mtx(q); big[q.li].forEach((m) => { m.setMatrixAt(c[q.li], k); }); q.sl = c[q.li]++; q.v.meshes.forEach(([m, i]) => { m.setMatrixAt(i, ZR); m.instanceMatrix.needsUpdate = true; }); });
      big.forEach((a, li) => a.forEach((m) => { m.count = c[li]; m.instanceMatrix.needsUpdate = true; }));
    },
    spawn, men, women, gowns, all, looks,
    seats(list, inst, to, cast) {
      const by = looks.map(() => []), out = []; list.forEach((q, i) => { const s = q.lady ? women : men, li = s[(i * 7 + (i >> 3) * 3 + (i >> 5)) % s.length]; q.li = li; q.ix = by[li].length; by[li].push(q); });
      const ms = sit.map((s, li) => by[li].length ? s.parts.map(([g, m]) => { const im = inst(g, m, by[li].map((q) => ({ x: q.x, y: q.y, z: q.z, ry: q.ry, s: q.s })), { cast, to }); out.push(im); return im; }) : []);
      list.forEach((q) => { q.v.meshes = ms[q.li].map((m) => [m, q.ix]); }); guests = list; close = []; sigN = "";
      big = fine.map((s) => s.parts.map(([g, m]) => { g.setAttribute("aL", new THREE.InstancedBufferAttribute(new Float32Array(NMAX * 4), 4)); const im = new THREE.InstancedMesh(g, zive(m, s), NMAX); im.count = 0; im.frustumCulled = false; im.receiveShadow = !o.LOWQ; to.add(im); out.push(im); return im; })); return out;
    }
  };
}
