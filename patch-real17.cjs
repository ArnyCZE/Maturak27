// v34: chůze s vahou (prolínání podle skutečné rychlosti), zpožděný trup, matné a tmavší postavy, stín pod nohama
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), m = fs.readFileSync("lide.mjs", "utf8"), h = fs.readFileSync("lide-test.html", "utf8"), bad = 0;
if (s.includes("/* CHŮZE v34 */")) { console.log("real17: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL17 NENALEZENO/VICKRAT:", n, a.slice(0, 120)); return; } set(t.replace(a, () => b)); };
const P = mk(() => s, (v) => { s = v; }), L = mk(() => m, (v) => { m = v; }), H = mk(() => h, (v) => { h = v; });
const cut = (from, to, b) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) { bad++; console.log("REAL17 usek", from.slice(0, 60)); return; } s = s.slice(0, i) + b + s.slice(j); };

/* --- hráč: rychlost se setrvačností ve světových souřadnicích --- */
cut("  if (!still && !FR.pulse) { const k = 1 - Math.exp", "  if (FR.pulse) { FR.pulse = 0;", `  /* CHŮZE v34 */
  {
    const n = Math.hypot(f, r), go = n > 0.08; if (n > 1) { f /= n; r /= n; }
    const joy = Math.hypot(FR.jx, FR.jy), vm = keys.run ? 3.8 : 1.75 + 0.85 * Math.max(0, Math.min(1, (joy - 0.6) / 0.4)), tx = go ? (-Math.sin(yaw) * f + Math.cos(yaw) * r) * vm : 0, ty = go ? (-Math.cos(yaw) * f - Math.sin(yaw) * r) * vm : 0;
    const k = still ? 1 : 1 - Math.exp(-dt * (go ? 6.5 : 5.5)); FR.wx = (FR.wx || 0) + (tx - (FR.wx || 0)) * k; FR.wy = (FR.wy || 0) + (ty - (FR.wy || 0)) * k;
    FR.v = Math.hypot(FR.wx, FR.wy); if (!go && FR.v < 0.04) FR.wx = FR.wy = FR.v = 0; if (go) FR.dir = Math.atan2(tx, ty); FR.rest = FR.v > 0.12 ? 0 : (FR.rest || 0) + dt;
    if (FR.v > 0) {
      fillPeople(); const d = Math.max(dt, FR.pulse) / S, dx = FR.wx * d, dy = FR.wy * d, q = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.8));
      for (let i = 0; i < q; i++) if (!tryMove(dx / q, dy / q)) { tryMove(dx / q, 0); tryMove(0, dy / q); }
      FR.ph += dt * Math.PI * 1.667 * (FR.cad || 1); if (Math.floor(FR.ph / Math.PI) !== FR.st) { FR.st = Math.floor(FR.ph / Math.PI); if (FR.v > 0.4) sfx("step"); } dirty = Math.max(dirty, 3);
    }
  }
`);
P("freeCam(dt, n > 0.08);", "freeCam(dt, FR.v > 0.12);");
P("  if (SHOW.on && showStep(now)) return;\n", "  if (SHOW.on && showStep(now)) return; if (HYB && Q.get(\"jdi\")) keys.f = 1;\n");
P("FR.pulse = 0.12; keys[k + \"Up\"] = 0;", "FR.pulse = still || HYB ? 0.12 : 0; keys[k + \"Up\"] = 0;");
P("FR.vf = (FR.vf || 0) * 0.45; FR.vr = (FR.vr || 0) * 0.45;", "FR.wx *= 0.4; FR.wy *= 0.4;");
P("const run = !!keys.run;\n", "const run = !!keys.run && FR.v > 2.2;\n");
P("jx: 0, jy: 0, snap: true, dir: yaw + Math.PI", "jx: 0, jy: 0, wx: 0, wy: 0, v: 0, rest: 9, dk: 0, snap: true, dir: yaw + Math.PI");
P("FR.face += a * (snap ? 1 : 1 - Math.exp(-dt * 11));", "FR.face += a * (snap ? 1 : 1 - Math.exp(-dt * 7));");
P("dance = !SHOW.on && !moving && FR.h", "dance = !SHOW.on && !moving && (still || FR.rest > 1.4) && FR.h");
P("  av.g.position.set(hx, FR.cy + (LIDE", "  FR.dn = dance; FR.dk = still ? +dance : (FR.dk || 0) + (dance - (FR.dk || 0)) * (1 - Math.exp(-dt * 4)); av.g.position.set(hx, FR.cy + (LIDE");
P("(dance ? Math.abs(Math.sin(t * 5)) * 0.04 : 0)", "Math.abs(Math.sin(t * 5)) * 0.04 * FR.dk");
P("(dance ? Math.sin(t * 2.5) * 0.5 : 0)", "Math.sin(t * 2.5) * 0.5 * FR.dk");
P("dance ? Math.sin(t * 5) * 0.05 : 0)", "Math.sin(t * 5) * 0.05 * FR.dk)");
P("av.g.rotation.set(moving && keys.run ? 0.1 : 0,", "av.g.rotation.set(!LIDE && moving && keys.run ? 0.1 : 0,");
P("(moving && !CALM ? Math.sin(FR.ph) * 0.018 : 0)", "(CALM ? 0 : Math.sin(FR.ph) * 0.018 * Math.min(1, FR.v / 1.5))");

/* --- postavy: krok podle rychlosti --- */
P("if (w.v > 0.24) f.play(\"walk\", Math.max(0.6, w.v / f.speed.walk)); else f.play(calm[i % 4]);", "f.loco(calm[i % 4], w.v);");
P("if (a.arms[0].rotation.x < -1.9) return f.play(SHOW.on ? \"sleva\" : \"disko\", 1.2); if (f.sp > 0.3) f.play(\"walk\", Math.min(2.2, f.sp / f.speed.walk)); else f.play(\"idle\");", "if (SHOW.on ? a.arms[0].rotation.x < -1.9 : FR.dn) return f.play(SHOW.on ? \"sleva\" : \"disko\", 1.2); f.loco(\"idle\", f.sp); FR.cad = f.lts;");
P("f.drive(f, t); f.wait += dt;", `f.lt = 0; f.drive(f, t); f.blend(dt); f.wait += dt;
    if (f.par === undefined) { f.par = movers.some((q) => q.g === f.g.parent); f.bl = f.g.children.find((c) => c.geometry === blobG); }
    if (!f.par) { const cx = seenF.x / S + 631, cy = seenF.z / S + 422, up = cx > 556 && cx < 624 && cy > 351 && cy < 421 && seenF.y > -0.1 && seenF.y < 0.1; f.root.position.y = (up ? Math.max(0, 0.032 - seenF.y) : 0) - (f.drop || 0); if (f.bl) f.bl.position.y = up ? Math.max(0.014, 0.043 - seenF.y) : 0.014; }`);
P("/ dt - f.sp) * Math.min(1, dt * 10);", "/ dt - f.sp) * Math.min(1, dt * 14);");
P("WW.walk = f.cur === \"walk\" ? Math.min(1, f.sp / 0.9) : 0; WW.run = me && f.cur === \"walk\" ? Math.max(0, Math.min(1, (f.sp - 2.5) / 1.3)) : 0; WW.idle = /talk|listen|idle/.test(f.cur);", "WW.walk = Math.min(1, (f.wk || 0) * 1.5); WW.run = me && f.wk > 0.5 ? Math.max(0, Math.min(1, (f.sp - 2.4) / 1.2)) : 0; WW.idle = /talk|listen|idle/.test(f.cur) && !(f.wk > 0.4);");
P("w.filter((f) => f.cur === \"walk\").length", "w.filter((f) => f.wk > 0.5).length");
P("\" | NaN \"", "\" | v \" + (FR.v || 0).toFixed(2) + \" krok \" + figs.filter((f) => f.g === avatars[avaI].g).map((f) => (f.wk || 0).toFixed(2) + \"x\" + (f.lts || 0).toFixed(2)).join() + \" | NaN \"");

L("f.relax = () => relax(f);", `// prolnutí stoje a chůze: délka kroku roste s rychlostí, rytmus drží krok s podlahou
    f.wk = 0; f.lt = 0; f.lts = 0.8; f.gn = 1;
    f.loco = (idle, sp) => { f.play(idle); const v0 = f.speed.walk; f.lt = Math.min(1, sp / (0.8 * v0)); f.gn = 1 + 0.7 * Math.pow(Math.max(0, Math.min(1, (sp - 0.9) / 2.7)), 0.7); f.lts = Math.max(0.7, Math.min(2.1, sp / (v0 * Math.max(0.05, f.lt) * f.gn))); };
    f.blend = (dt) => {
      f.wk += (f.lt - f.wk) * (dt > 0 ? 1 - Math.exp(-dt * 12) : 1); if (f.wk < 0.004 && !f.lt) f.wk = 0; if (!ac.walk) { if (!f.wk) return; ac.walk = mx.clipAction(T.clips.walk); ac.walk.time = Math.random() * T.clips.walk.duration; ac.walk.play(); }
      for (const n in ac) if (n !== "walk") ac[n].weight = 1 - f.wk; ac.walk.enabled = true; ac.walk.weight = f.wk; ac.walk.timeScale = f.lts;
    };
    f.relax = () => relax(f);`);
/* --- tělo: delší krok, zpožděný trup, plynulé přechody do klidu --- */
L('"R_UpperArm", "R_Forearm"].map((n) => "Bip01_" + n), AX', '"R_UpperArm", "R_Forearm", "L_Thigh", "R_Thigh"].map((n) => "Bip01_" + n), AX');
L("function relax(f) { if (!f.lon) return;", "function relax(f) { f.drop = 0; if (!f.lon) return;");
L("[s1, s2, hd, la, lf, ra, rf] = f.lb;", "[s1, s2, hd, la, lf, ra, rf, lt, rt] = f.lb;");
L("const g = f.sg; let tx = 0,", `const ex = (f.gn - 1) * 0.39 * s.walk; if (ex > 0.003) { turn(lt, AX, -st * ex); turn(rt, AX, st * ex); f.drop = 0.8 * (Math.cos(0.39) - Math.cos(0.39 + ex)) * Math.abs(st); }
    // boky se otočí první, hrudník a hlava je dohánějí
    const ry = Math.atan2(e[8], e[10]), calm = w.idle || w.walk > 0 ? 1 : 0; if (s.yb === undefined) { s.yb = s.yh = ry; s.ib = 0; s.gt = 0; } s.gt += (calm - s.gt) * k(5); s.ib += ((w.idle ? 1 : 0) - s.ib) * k(3);
    s.yb += angle(ry - s.yb) * k(7.5); s.yh += angle(s.yb - s.yh) * k(11); const lagB = lim(angle(s.yb - ry), 0.55) * s.gt, lagH = lim(angle(s.yh - s.yb), 0.3) * s.gt * (w.look ? 0.3 : 1);
    const g = f.sg; let tx = 0,`);
L("turn(s1, YY, tw * 0.45); turn(s2, YY, tw * 0.55);", "turn(s1, YY, tw * 0.45 + lagB * 0.45); turn(s2, YY, tw * 0.55 + lagB * 0.55);");
L("turn(s1, AX, 0.1 * s.run + (w.idle ? Math.sin(s.t * 1.5) * 0.012 : 0)); if (w.idle) { const sh = Math.sin(s.t * 0.47); turn(s1, AZ, sh * 0.03); turn(hd, AZ, -sh * 0.024); }", "turn(s1, AX, 0.15 * s.run + Math.sin(s.t * 1.5) * 0.016 * s.ib); if (s.ib > 0.01) { const sh = Math.sin(s.t * 0.47) * s.ib; turn(s1, AZ, sh * 0.034); turn(hd, AZ, -sh * 0.027); }");
L("turn(hd, YY, s.look - tw * 0.8);", "turn(hd, YY, s.look - tw * 0.8 + lagH);");

/* --- materiály: tmavší, matné, bez umělého lesku (odrazy se po vyfocení sálu násobí 1,7x) --- */
L("n.envMapIntensity = body ? 0.5 : hair ? 0.35 : 0.22; n.metalness = 0;", "n.envMapIntensity = body ? 0.2 : 0.18; n.metalness = 0; n.metalnessMap = null; n.roughnessMap = null; n.roughness = body ? 0.86 : hair ? 0.74 : 0.62; n.fog = true;");
L("    n.name = m.name; n.transparent = false;", "    n.color.setScalar(body ? 0.7 : hair ? 0.66 : 0.72);\n    n.name = m.name; n.transparent = false;");
L('rim(n, hair ? "0.9" : "0.6");', 'rim(n, hair ? "0.3" : "0.2");');
L("( diffuseColor.rgb * 0.9 + 0.035 );\");", "( diffuseColor.rgb * 0.9 + 0.012 );\").replace(\"#include <map_fragment>\", \"#include <map_fragment>\\n { float lumP = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); diffuseColor.rgb = mix( vec3( lumP ), diffuseColor.rgb, 0.85 ) * ( 1.0 - 0.28 * smoothstep( 0.32, 0.7, lumP ) ); }\");");
L("const silk = (c) => { const k = \"s\" + c;", "const silk = (c0) => { const k = \"s\" + c0, c = new THREE.Color(c0); { const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.lerp(new THREE.Color().setRGB(l, l, l), 0.15).multiplyScalar(0.7); }");
L("roughness: 0.43, metalness: 0.05, envMap: o.envTex, envMapIntensity: 0.55", "roughness: 0.76, metalness: 0, envMap: o.envTex, envMapIntensity: 0.22");
L("m.castShadow = false; m.receiveShadow = !o.LO;", "m.castShadow = false; m.receiveShadow = !o.LOWQ;");
L("im.receiveShadow = !o.LO;", "im.receiveShadow = !o.LOWQ;");
P("new THREE.MeshLambertMaterial({ color: 0xd9b65c, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xd9b65c, roughness: 0.32, metalness: 0.45, envMap: envTex, envMapIntensity: 0.9,", "new THREE.MeshLambertMaterial({ color: 0xb0913f, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xb0913f, roughness: 0.68, metalness: 0, envMap: envTex, envMapIntensity: 0.22,");
P("DYN.me.intensity = fr ? 20 : 0;", "DYN.me.intensity = fr ? 12 : 0;");
/* --- stín pod nohama --- */
P("blobM.map = softT; blobM.opacity = 1;", "blobM.map = canvasTex(128, 128, (g) => { const l = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 0.92], [0.28, 0.74], [0.55, 0.36], [0.8, 0.1], [1, 0]].forEach((q) => l.addColorStop(q[0], \"rgba(255,255,255,\" + q[1] + \")\")); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }); blobM.opacity = 0.85;");
P("b.scale.setScalar(f.lady ? 2 : 1.7);", "b.scale.setScalar(f.lady ? 1.75 : 1.4);");

P("./lide.mjs?v=29", "./lide.mjs?v=34");
H("f.play(p); G.add(f.root); }\n", "if (p === \"loco\") { f.loco(\"idle\", i * (+Q.get(\"d\") || 0.35)); f.blend(0); } else f.play(p); G.add(f.root); }\n");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s); fs.writeFileSync("lide.mjs", m); fs.writeFileSync("lide-test.html", h);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=34")));
console.log("REAL17 v34 OK");
