// v22: skutečné postavy (lide.mjs), odlesky a materiály i na mobilu
const fs = require("fs");
{ let m = fs.readFileSync("lide.mjs", "utf8"); const a = m.indexOf("      (q) => { const t = sm(hip.y + 0.03, hip.y - 0.3, q[1]), c ="), b = m.indexOf("\n", a); if (a > 0) { m = m.slice(0, a) + "      () => [[0, 0, 0, 0], [1, 0, 0, 0]]);" + m.slice(b); fs.writeFileSync("lide.mjs", m); } }
let s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("/* LIDÉ v22 */")) { console.log("real4: uz hotovo"); return; }
function rep(a, b) { const n = s.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL4 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } s = s.replace(a, () => b); }
// mobil dostane stejné druhy materiálů jako počítač, jen s menším počtem věcí
rep('  if (!LO) return new THREE.MeshStandardMaterial(o);', '  if (!LOWQ) return new THREE.MeshStandardMaterial(o);');
rep("const envTex = LO ? null", "const envTex = LOWQ ? null");
rep('  if (!LO) l.push(["parquetN"', '  if (MOBILE && !LOWQ) l.push(["parquetN", "herringbone_parquet", "nor_gl"], ["parquetR", "herringbone_parquet", "rough"], ["fabricN", "book_pattern", "nor_gl"]);\n  else if (!LO) l.push(["parquetN"');
rep("  if (LO) return; const m0 = marks.visible;", "  if (LOWQ) return; const m0 = marks.visible;");
rep("new THREE.WebGLCubeRenderTarget(256,", "new THREE.WebGLCubeRenderTarget(MOBILE ? 128 : 256,");
rep("if (SHOWY && HI && T.parquetN) {", "if (SHOWY && !LOWQ && T.parquetN) {");
rep("{ textureWidth: 1024, textureHeight: 640,", "{ textureWidth: MOBILE ? 512 : 1024, textureHeight: MOBILE ? 320 : 640,");
rep("last = frameId; const d = dots.visible; ob.call(mirror, r, sc, cam); dots.visible = d; };", "last = frameId; const d = dots.visible, h = MOBILE ? seatedMeshes.concat(chairMesh) : []; h.forEach((m) => { m.visible = false; }); ob.call(mirror, r, sc, cam); h.forEach((m) => { m.visible = true; }); dots.visible = d; };");
rep('SHOWY && Q.get("ao") !== "0"', 'SHOWY && Q.get("ao") === "1"');
// sedící hosté
rep("seatIndex[id + \"#\" + n] = [body.length, h, h.length, q];", "seatIndex[id + \"#\" + n] = [body.length, h, h.length, q]; q.lady = lady; q.v = seatIndex[id + \"#\" + n];");
rep("  chairMesh = inst(chairG, chairM, chairs, { cast: true });", "  chairMesh = inst(chairG, chairM, chairs, { cast: true });\n  if (LIDE) { seatedMeshes = LIDE.seats(Object.values(seatIndex).map((v) => v[3]), inst, folk, !LO); renderer.shadowMap.needsUpdate = true; return; }");
rep("let seatedMeshes = [], chairMesh = null, seatIndex = {};", "let LIDE = null, seatedMeshes = [], chairMesh = null, seatIndex = {};");
rep("  flashes.forEach((q) => { const on = !still", "  if (LIDE) stepPeople(still ? 0 : Math.min(0.1, clockP.getDelta()), t);\n  flashes.forEach((q) => { const on = !still");
rep("buildSeats(); captureEnv(); setMode(\"over\");", `/* LIDÉ v22 */
const clockP = new THREE.Clock(), figs = [];
async function peopleIn() {
  const M = await import("./lide.mjs?v=22");
  const L = await M.nacti({ LO, LOWQ, MOBILE, envTex, sashM2: LOWQ ? new THREE.MeshLambertMaterial({ color: 0xd9b65c, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xd9b65c, roughness: 0.32, metalness: 0.45, envMap: envTex, envMapIntensity: 0.9, side: THREE.DoubleSide }) });
  const cnt = [0, 0], nx = (lady) => { const a = lady ? L.women : L.men; return a[cnt[lady ? 1 : 0]++ % a.length]; }, gown = (() => { let i = 0; return () => L.gowns[i++ % L.gowns.length]; })();
  // starého panáčka schovat (zůstává jako neviditelné vodítko pohybu), novou postavu připojit na stejné místo
  const on = (g, lady, li, drive) => {
    const pers = g.children[1] && (g.children[1].geometry === armUp || g.children[1].geometry === armDn), old = g.children.find((c) => c.geometry === sashG && c !== gift);
    g.children.slice().forEach((c, i) => { if (c.geometry === blobG || c === gift || (pers && i > 4 && c.geometry !== sashG)) return; c.traverse((q) => q.layers.set(5)); });
    const f = L.spawn(li); f.root.scale.setScalar((0.98 + Math.random() * 0.05) / g.scale.x); f.g = g; f.old = old; f.drive = drive; f.px = null; f.sp = 0; g.add(f.root); drive(f, 0); figs.push(f);
    if (DYN.on) f.root.traverse((o) => { if (o.isMesh) { DYN.m.push(o); o.castShadow = DYN.cast; } }); return f;
  };
  const calm = ["talk", "listen", "idle", "idle_breathe"], loopOf = (n) => (f) => f.play(n);
  const is = (g) => g.children[0].geometry === gownG;
  movers.forEach((m) => { on(m.g.children[0], false, nx(0), (f) => { f.play("valcik", 0.62 + m.sp * 0.25); f.root.position.y = -m.g.position.y + 0.03; }); on(m.g.children[1], true, gown(), (f) => { f.play("valcik", 0.62 + m.sp * 0.25); f.root.position.y = -m.g.position.y + 0.03; }); });
  band.forEach((g, i) => on(g, is(g), is(g) ? gown() : L.men[(i + 2) % L.men.length], loopOf(i === 1 ? "mikrofon" : "kytara")));
  walkers.forEach((w, i) => on(w.g, w.lady, nx(w.lady), (f) => { if (w.v > 0) f.play("walk", w.v / f.speed.walk); else f.play(calm[i % 4]); }));
  avatars.forEach((a, i) => on(a.g, !!a.lady, [L.men[0], L.gowns[0], L.men[1], L.gowns[1]][i], (f) => {
    if (SHOW.on && (SHOW.i === 0 || SHOW.i === 2)) return f.play("valcik", 1); if (SHOW.on && SHOW.i === 3) return f.play("disko", 1.25);
    if (a.arms[0].rotation.x < -1.9) return f.play(SHOW.on ? "sleva" : "disko", 1.2); if (f.sp > 0.3) f.play("walk", Math.min(2.2, f.sp / f.speed.walk)); else f.play("idle");
  }));
  talkers.forEach((g, i) => on(g, is(g), nx(is(g)), loopOf(g.children[1].geometry === armUp ? "wave" : calm[i % 3])));
  folk.children.filter((g) => g.isGroup && g.children[1] && (g.children[1].geometry === armUp || g.children[1].geometry === armDn) && !figs.some((f) => f.g === g)).forEach((g, i) => on(g, is(g), nx(is(g)), loopOf(g.children[1].geometry === armUp ? "fotak" : calm[i % 3])));
  grads.forEach((g, i) => on(g, is(g), is(g) ? gown() : nx(0), (f) => f.play(SHOW.i === 3 ? "disko" : "idle", SHOW.i === 3 ? 1.25 : 1)));
  on(teacher, true, L.women[L.women.length - 1], loopOf("podava")); parents.forEach((g) => on(g, is(g), is(g) ? L.gowns[2 % L.gowns.length] : L.men[2], (f) => f.play("valcik", 1)));
  LIDE = L;
}
const seenF = new THREE.Vector3();
function stepPeople(dt, t) {
  for (const f of figs) {
    let p = f.g, vis = true; while (p) { if (!p.visible) { vis = false; break; } p = p.parent; } if (!vis) { f.px = null; continue; }
    f.g.getWorldPosition(seenF); if (f.px) { if (dt > 0) f.sp += (Math.hypot(seenF.x - f.px.x, seenF.z - f.px.z) / dt - f.sp) * Math.min(1, dt * 10); f.px.copy(seenF); } else { f.px = seenF.clone(); f.sp = 0; }
    f.serpa.visible = !!f.old && f.old.visible; f.drive(f, t); f.wait += dt;
    const d = seenF.distanceTo(camera.position), n = d < 7 ? 1 : d < 14 ? 2 : d < 25 ? 4 : 8; if (still || !f.ok || (frameId + f.n) % n === 0) { f.mx.update(f.ok ? f.wait : 0.001); f.wait = 0; f.ok = 1; }
  }
}
if (!SEL && Q.get("lide") !== "0") try { await Promise.race([peopleIn(), new Promise((a, b) => setTimeout(() => b(new Error("pomalé připojení")), 45000))]); } catch (e) { console.warn("postavy se nenačetly", e); window.LIDE_ERR = String(e && e.stack || e); if (Q.get("lide") === "test") document.title = "LIDE " + e; }
buildSeats(); captureEnv(); setMode("over");`);
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=22")));
console.log("REAL4 v22 OK");
