// v29: galerie podle skutečnosti (stoly u skla, průchod u zdi), víc místa, klouzání podél překážek, lidé uhýbají, zakolísání, živější tělo
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), m = fs.readFileSync("lide.mjs", "utf8"), h = fs.readFileSync("lide-test.html", "utf8"), bad = 0;
if (s.includes("/* POHYB v29 */")) { console.log("real12: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL12 NENALEZENO/VICKRAT:", n, a.slice(0, 110)); return; } set(t.replace(a, () => b)); };
const P = mk(() => s, (v) => { s = v; }), L = mk(() => m, (v) => { m = v; }), H = mk(() => h, (v) => { h = v; });
const cut = (from, to, b) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) { bad++; console.log("REAL12 usek", from.slice(0, 60)); return; } s = s.slice(0, i) + b + s.slice(j); };

/* --- rozmístění --- */
P("v, base = 0, tuck = 0) =>", "v, base = 0, tuck = 0.1) =>");
P("[[10, 357], [14, 371.5], [18, 386.5], [22, 401.5], [26, 416]]", "[[10, 354], [14, 370], [18, 386], [22, 402], [26, 418]]");
P('put("G", seq(1, 1, 8), [512]', 'put("G", seq(1, 1, 8), [525]');
P("seq(545, 11.33, 7), [434.5]", "seq(545, 11.33, 7), [424.5]"); P("seq(649, 11.33, 7), [434.5]", "seq(649, 11.33, 7), [424.5]");
P("29, 28, 27, 26, 25, 24, 23], [747]", "29, 28, 27, 26, 25, 24, 23], [736]");
P("p.x + a * 0.41", "p.x + a * (0.41 - (t.tuck || 0))"); P("p.z + b * 0.41", "p.z + b * (0.41 - (t.tuck || 0))");
P("p.x + a * 0.53", "p.x + a * (0.53 - (t.tuck || 0))"); P("p.z + b * 0.53", "p.z + b * (0.53 - (t.tuck || 0))");
P("[533, 320.5, 3.5], [526, 328, 3.5], [526, 346, 3.5]]), [625, 392, 1.2])", "[533, 320.5, 3.5], [516, 320.5, 3.5], [508, 328, 3.5], [508, 346, 3.5]]), [625, 392, 1.2])");
P("[526, 350, FG, 600, 386], [620, 422, FG, 590, 386], [733, 375, FG, 600, 386]]", "[508, 350, FG, 600, 386], [631, 421, FG, 590, 386], [752, 375, FG, 600, 386]]");
P('["Najdi nejlepší výhled na galerii", 620, 422, 3.5, 12]', '["Najdi nejlepší výhled na galerii", 631, 421, 3.5, 12]');

/* --- překážky: židle se počítají, ale tělo se po nich sklouzne --- */
P("a = 1.2 / S, b = 0.6 / S;", "a = 1.24 / S, b = 0.78 / S;");
P("CHATS.forEach((c) => BLOCK.push([c[0] - 4, c[1] - 4, c[0] + 4, c[1] + 4, 0, 1.8]));", "CHATS.forEach((c) => BLOCK.push(Object.assign([c[0] - 4, c[1] - 4, c[0] + 4, c[1] + 4, 0, 1.8], { chat: 1 })));");
cut("function canStand(x, y, h) {", "/*WALK-B*/", `/* POHYB v29 */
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
`);

/* --- hráč: klouzání, odstrčení, náraz --- */
cut("let bumpT = 0;\nfunction bump(g) {", "function stepFree(now) {", `
function fillPeople() {
  PPL.length = 0; if (!folk.visible || SHOW.on) return;
  movers.forEach((q) => PPL.push({ x: q.g.position.x / S + 631, y: q.g.position.z / S + 422, h: 0, r: 0.47 / S, m: q }));
  walkers.forEach((w) => PPL.push({ x: w.x, y: w.y, h: w.h, r: 0.19 / S, w }));
}
// strčení: jemné otření, nebo v běhu pořádný náraz, po kterém člověk zavrávorá
function bump(p, nx, ny, run) {
  const k = p.w || p.m || p.f, n = performance.now(); if (!LIDE || n - (k.bt || 0) < (run ? 800 : 500)) return; k.bt = n;
  figs.forEach((f) => { if (p.w ? f.g === p.w.g : p.m ? f.g.parent === p.m.g : f === p.f) f.push(nx, ny, run ? 3.6 + Math.random() * 1.2 : 0.7); else if (run && f.g === avatars[avaI].g) f.push(-nx, -ny, 1.7); });
  if (!run) return; if (p.w) { p.w.kx = nx * 2.1; p.w.ky = ny * 2.1; } if (p.m) { p.m.ovx = (p.m.ovx || 0) + nx * 1.5; p.m.ovz = (p.m.ovz || 0) + ny * 1.5; }
  FR.vf = (FR.vf || 0) * 0.45; FR.vr = (FR.vr || 0) * 0.45; if (!CALM) CAM.shake = 0.9;
}
function tryMove(dx, dy) {
  let x = FR.x + dx, y = FR.y + dy; const run = !!keys.run;
  const one = (p) => {
    if (Math.abs(p.h - FR.h) > 1) return; const a = x - p.x, b = y - p.y, d = Math.hypot(a, b), q = p.r + PR; if (d >= q || d < 1e-4) return;
    const nx = a / d, ny = b / d, soft = p.w ? 0.55 : p.m ? 0.85 : 1; x += nx * (q - d) * soft; y += ny * (q - d) * soft; if (dx * nx + dy * ny < 0) bump(p, -nx, -ny, run);
    if (p.w && !run) { p.w.kx = -nx * 0.7; p.w.ky = -ny * 0.7; }
  };
  PPL.forEach(one); if (folk.visible && !SHOW.on) { STAND.forEach(one); if (FR.h < 1) CHATS.forEach((c) => { const a = x - c[0], b = y - c[1], d = Math.hypot(a, b), q = 4.4 + PR; if (d < q && d > 1e-4) { x += a / d * (q - d); y += b / d * (q - d); } }); }
  pushOut(x, y, FR.h, PR, true); const f = canStand(OUT[0], OUT[1], FR.h, PR * 0.94, true); if (f === null) return false;
  FR.x = OUT[0]; FR.y = OUT[1]; FR.h = f; return true;
}
`);
P("  if (n > 0.08) {\n    if (n > 1) { f /= n; r /= n; }", "  if (n > 0.08) {\n    fillPeople(); if (n > 1) { f /= n; r /= n; }");
P("(x === undefined)", "(x === undefined)");

/* --- hosté: osobní prostor a plynulé obcházení --- */
cut("function stepWalker(w, dt, me) {", "/*CROWD-B*/", `const clamp1 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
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
`);
P("function stepCrowd(dt) { const me = mode === \"free\" ? [FR.x, FR.y, FR.h] : null;", `function stepCrowd(dt) { const me = mode === "free" && !SHOW.on ? [FR.x, FR.y, FR.h] : null; fillPeople();
  movers.forEach((q) => { if (q.ox === undefined) { q.ox = q.oz = 0; q.ovx = q.ovz = q.ovx || 0; } let ax = -q.ox * 13 - q.ovx * 4.6, az = -q.oz * 13 - q.ovz * 4.6; if (me && me[2] < 1) { const a = q.g.position.x - X(me[0]), b = q.g.position.z - Z(me[1]), l = Math.hypot(a, b) || 1e-4; if (l < 1.25) { ax += a / l * (1.25 - l) * 13; az += b / l * (1.25 - l) * 13; } } q.ovx += ax * dt; q.ovz += az * dt; q.ox += q.ovx * dt; q.oz += q.ovz * dt; });`);
P("i++) walkers.forEach((w) => stepWalker(w, 0.1, null));", "i++) { if (i % 2 === 0) { PPL.length = 0; walkers.forEach((w) => PPL.push({ x: w.x, y: w.y, h: w.h, r: 0.19 / S, w })); } walkers.forEach((w) => stepWalker(w, 0.1, null)); }");
P("m.g.position.set(m.x + Math.sin(t * 0.3", "m.g.position.set(m.x + (m.ox || 0) + Math.sin(t * 0.3"); P("m.z + Math.cos(t * 0.27", "m.z + (m.oz || 0) + Math.cos(t * 0.27");
P("w.g.position.set(X(w.x), w.h + Math.abs(k) * 0.02, Z(w.y)); w.g.rotation.set(0, w.ry, w.lady ? k * 0.03 : 0);", "w.hh = w.hh === undefined || dt <= 0 ? w.h : w.hh + (w.h - w.hh) * (1 - Math.exp(-dt * 11)); w.g.position.set(X(w.x), w.hh + (LIDE ? 0 : Math.abs(k) * 0.02), Z(w.y)); w.g.rotation.set(0, w.ry, w.lady && !LIDE ? k * 0.03 : 0);");
P("p.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.022;", "p.rotation.z = LIDE ? 0 : Math.sin(t * 1.1 + i * 1.7) * 0.022;");
P("FR.cy + Math.abs(k) * 0.025 +", "FR.cy + (LIDE ? 0 : Math.abs(k) * 0.025) +");
P("let still = LOWQ || SOFT;", 'let still = (LOWQ || SOFT) && Q.get("hybat") !== "1";');

/* --- která postava co dělá --- */
P("if (w.v > 0) f.play(\"walk\", w.v / f.speed.walk);", "if (w.v > 0.24) f.play(\"walk\", Math.max(0.6, w.v / f.speed.walk));");
P("figs.slice(-walkers.length).forEach((f) => { f.lean = true; });", 'figs.slice(-walkers.length).forEach((f) => { f.lean = true; f.kind = "walk"; });');
P("figs.slice(-avatars.length).forEach((f) => { f.lean = true; });", 'figs.slice(-avatars.length).forEach((f) => { f.lean = true; f.kind = "me"; });');
P('loopOf(g.children[1].geometry === armUp ? "wave" : calm[i % 3])));\n  folk', `g.children[1].geometry === armUp ? loopOf("wave") : (f, t) => { const k = (Math.floor(((t || 0) + i * 3.7) / 9) + i) % 3; f.play(k === 0 ? "talk" : k === 1 ? "listen" : "idle"); }));
  figs.slice(-talkers.length).forEach((f) => { f.kind = "talk"; }); const before = figs.length;
  folk`);
P("  grads.forEach((g, i) => on(g,", '  figs.slice(before).forEach((f) => { f.kind = "stoji"; STAND.push({ x: f.g.position.x / S + 631, y: f.g.position.z / S + 422, h: 0, r: 0.2 / S, f }); });\n  grads.forEach((g, i) => on(g,');
P("const seenF = new THREE.Vector3(); let nearT = 0;", `const seenF = new THREE.Vector3(), lookP = new THREE.Vector3(), WW = { l: 0, r: 0, look: null, walk: 0, run: 0, idle: false }; let nearT = 0;
// co má tělo vnímat: překážky po stranách, kam se dívat, jestli jde nebo běží
function sense(f, d) {
  const me = f.kind === "me", ry = Math.atan2(f.g.matrixWorld.elements[8], f.g.matrixWorld.elements[10]), c = Math.cos(ry), q = Math.sin(ry), cx = seenF.x / S + 631, cy = seenF.z / S + 422, fy = seenF.y;
  WW.l = WW.r = 0; WW.look = null; WW.walk = f.cur === "walk" ? Math.min(1, f.sp / 0.9) : 0; WW.run = me && f.cur === "walk" ? Math.max(0, Math.min(1, (f.sp - 2.5) / 1.3)) : 0; WW.idle = /talk|listen|idle/.test(f.cur);
  const side = (a, b) => { const l = Math.hypot(a, b); if (l > 0.66) return; const lat = a * c - b * q, fw = a * q + b * c; if (Math.abs(lat) < Math.abs(fw) * 0.6) return; const k = Math.min(1, (0.66 - l) / 0.34); if (lat > 0) WW.l = Math.max(WW.l, k); else WW.r = Math.max(WW.r, k); };
  let bd = 2.6, bp = null;
  if (me || f.kind === "walk") {
    for (const b of BLOCK) { if (fy > b[5] - 0.1 || fy + 1.7 < b[4] || b.chat) continue; const a = Math.max(b[0], Math.min(b[2], cx)) - cx, e = Math.max(b[1], Math.min(b[3], cy)) - cy; if (Math.abs(a) < 4.4 && Math.abs(e) < 4.4) side(a * S, e * S); }
    const pp = (p) => { if (Math.abs(p.h - fy) > 1) return; const a = (p.x - cx) * S, b = (p.y - cy) * S, l = Math.hypot(a, b); if (l < 0.12 || l > 2.6) return; const k = Math.max(0, l - p.r * S) / l; side(a * k, b * k); if (l < bd && a * q + b * c > l * 0.2) { bd = l; bp = p; } }; PPL.forEach(pp); if (me) STAND.forEach(pp); else if (mode === "free") pp({ x: FR.x, y: FR.y, h: FR.h, r: PR });
  }
  if (me) { if (!SHOW.on && f.cur !== "disko") { if (bp && bd < 1.9) WW.look = lookP.set(X(bp.x), 0, Z(bp.y)); else WW.look = lookP.set(seenF.x - Math.sin(yaw) * 4, 0, seenF.z - Math.cos(yaw) * 4); } }
  else if (mode === "free" && !SHOW.on) { const l = Math.hypot(X(FR.x) - seenF.x, Z(FR.y) - seenF.z); if (l < (f.kind === "walk" ? 2.4 : 3.4) && (WW.idle || WW.walk)) WW.look = lookP.set(X(FR.x), 0, Z(FR.y)); }
  else if (mode === "seat" && WW.idle && d < 4.2) WW.look = lookP.copy(camera.position);
  return WW;
}`);
P("{ f.mx.update(f.ok ? f.wait : 0.001); f.wait = 0; f.ok = 1; if (!still && d < 7 && f.g !== avatars[avaI].g) f.gaze(camera.position, d < 4.2 && /talk|listen|idle/.test(f.cur), dt); }", "{ const ww = f.ok ? f.wait : 0.001; f.relax(); f.mx.update(ww); f.wait = 0; f.ok = 1; if (!still && d < 12 && mode !== \"over\") f.layer(Math.min(0.1, ww), sense(f, d)); }");
P("./lide.mjs?v=27", "./lide.mjs?v=29");

/* --- tělo: vrstva navíc přes nahrané pohyby --- */
L("  // převod pohybů na konkrétní postavu", `  /* TĚLO v29: kroucení trupu, švih paží, uhnutí ramenem, vrávorání, dech a pohled */
  const NB = ["Spine1", "Spine2", "Head", "L_UpperArm", "L_Forearm", "R_UpperArm", "R_Forearm"].map((n) => "Bip01_" + n), AX = new V3(), AZ = new V3(), TA = new V3(), lim = (v, a) => Math.max(-a, Math.min(a, v));
  function turn(b, axis, a) { if (Math.abs(a) < 0.0015) return; b.parent.getWorldQuaternion(hb); hr.setFromAxisAngle(axis, a).multiply(hb); b.quaternion.premultiply(hb.invert().multiply(hr)); }
  function relax(f) { if (!f.lon) return; f.lon = false; f.lb.forEach((b, i) => b.quaternion.copy(f.base[i])); }
  function layer(f, dt, w) {
    if (!f.lb) { f.lb = NB.map((n) => f.root.getObjectByName(n)); f.ft = [f.root.getObjectByName("Bip01_L_Foot"), f.root.getObjectByName("Bip01_R_Foot")]; f.bad = f.lb.concat(f.ft).some((b) => !b); f.base = NB.map(() => new THREE.Quaternion()); f.ls = { l: 0, r: 0, look: 0, run: 0, walk: 0, t: f.n * 1.7 }; }
    if (f.bad) return; const s = f.ls, k = (v) => 1 - Math.exp(-dt * v), [s1, s2, hd, la, lf, ra, rf] = f.lb; f.lb.forEach((b, i) => f.base[i].copy(b.quaternion)); f.lon = true; s.t += dt;
    s.l += (w.l - s.l) * k(8); s.r += (w.r - s.r) * k(8); s.run += (w.run - s.run) * k(6); s.walk += (w.walk - s.walk) * k(8);
    f.root.updateWorldMatrix(true, false); const e = f.root.matrixWorld.elements; AX.set(e[0], 0, e[2]).normalize(); AZ.set(e[8], 0, e[10]).normalize();
    f.ft[0].getWorldPosition(pa); f.ft[1].getWorldPosition(pb); const st = lim(pa.sub(pb).dot(AZ) / 0.55, 1) * s.walk;      // +1 = levá noha vpředu
    const g = f.sg; let tx = 0, tz = 0, mag = 0;
    if (g) { const n = Math.ceil(dt / 0.016), q = dt / n; for (let i = 0; i < n; i++) { g.vx += (-g.x * 58 - g.vx * 6.2) * q; g.vz += (-g.z * 58 - g.vz * 6.2) * q; g.x += g.vx * q; g.z += g.vz * q; } tx = lim(g.x, 0.5); tz = lim(g.z, 0.5); mag = Math.hypot(tx, tz); if (mag < 0.002 && Math.hypot(g.vx, g.vz) < 0.01) f.sg = null; }
    const squeeze = s.l - s.r, tw = st * (0.09 + 0.1 * s.run) + squeeze * 0.34; turn(s1, YY, tw * 0.45); turn(s2, YY, tw * 0.55);
    turn(s2, AZ, st * 0.028); turn(s1, AX, 0.1 * s.run + (w.idle ? Math.sin(s.t * 1.5) * 0.012 : 0)); if (w.idle) { const sh = Math.sin(s.t * 0.47); turn(s1, AZ, sh * 0.03); turn(hd, AZ, -sh * 0.024); }
    if (mag > 0.002) { TA.set(tz, 0, -tx).normalize(); turn(s1, TA, mag * 0.6); turn(s2, TA, mag * 0.5); turn(hd, TA, -mag * 0.45); }
    if (w.walk || w.idle || s.l > 0.02 || s.r > 0.02) {
      const free = (v) => 1 - v, sw = 0.1 + 0.42 * s.run;
      turn(la, AX, st * sw * free(s.l) - s.l * 0.38); turn(ra, AX, -st * sw * free(s.r) - s.r * 0.38); turn(lf, AX, -0.95 * s.run * free(s.l) - s.l * 1.15); turn(rf, AX, -0.95 * s.run * free(s.r) - s.r * 1.15); turn(lf, YY, -s.l * 0.75); turn(rf, YY, s.r * 0.75);
    }
    if (mag > 0.01) { const a = Math.min(1, mag * 2.6), wv = Math.sin(s.t * 13) * 0.16 * a; turn(la, AZ, a * 0.95 + wv); turn(ra, AZ, -a * 0.95 + wv); turn(la, AX, -a * 0.25); turn(ra, AX, -a * 0.25); turn(lf, AX, -a * 0.5); turn(rf, AX, -a * 0.5); }
    // hlava: nejdřív oči, potom tělo
    let to = 0; if (w.look) { f.root.getWorldPosition(pa); const a = angle(Math.atan2(w.look.x - pa.x, w.look.z - pa.z) - Math.atan2(e[8], e[10])); if (Math.abs(a) < 2.1) to = lim(a * 0.75, 0.9); } s.look += (to - s.look) * k(4.5); turn(hd, YY, s.look - tw * 0.8);
  }
  const shove = (f, x, z, v) => { if (!f.sg) f.sg = { x: 0, z: 0, vx: 0, vz: 0 }; f.sg.vx += x * v; f.sg.vz += z * v; };
  // převod pohybů na konkrétní postavu`);
L("f.gaze = (to, on, dt) => gaze(f, to, on, dt);", "f.relax = () => relax(f); f.layer = (dt, w) => layer(f, dt, w); f.push = (x, z, v) => shove(f, x, z, v);");
L("Math.max(-0.13, Math.min(0.13, g[1] * 0.07)); f.root.rotation.z = Math.max(-0.1, Math.min(0.1, -p.om * sp * 0.022));", "Math.max(-0.16, Math.min(0.16, g[1] * 0.095)); f.root.rotation.z = Math.max(-0.13, Math.min(0.13, -p.om * sp * 0.032));");
{ const i = m.indexOf("  // hosté zblízka otočí hlavu za hráčem"), j = m.indexOf("  const angle = (a) =>", i); if (i < 0 || j < 0) { bad++; console.log("REAL12 gaze"); } else m = m.slice(0, i) + m.slice(j); }
L("    if (f.hit) { f.hit = Math.max(0, f.hit - dt * 2.2); f.root.rotation.x = -Math.sin(f.hit * 3) * 0.09 * f.hit; }\n", "");
/* --- zkušební stránka --- */
H('const sim = Q.get("sim"); if (sim) {', 'const sim = Q.get("sim"), W = { bok: { l: 1, r: 0, walk: p === "walk" ? 1 : 0, run: 0, idle: p !== "walk" }, beh: { l: 0, r: 0, walk: 1, run: 1 }, naraz: { l: 0, r: 0, walk: 0, run: 0, idle: true }, krok: { l: 0, r: 0, walk: 1, run: 0 } }[sim]; if (W) { const k = sim === "naraz" ? +Q.get("n") || 10 : 60; if (sim === "naraz") f.push(-Math.sin(a), -Math.cos(a), 4.2); for (let i = 0; i < k; i++) { f.relax(); f.layer(1 / 60, W); } } else if (sim) {');
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s); fs.writeFileSync("lide.mjs", m); fs.writeFileSync("lide-test.html", h);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=29")));
console.log("REAL12 v29 OK");
