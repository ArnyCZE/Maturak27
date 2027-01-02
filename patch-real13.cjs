// zkušební režim ?hybat=1: nevypíná pohyb na pomalém stroji a ukáže chybu v názvu stránky
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("/* ZKOUŠKA v30 */")) { console.log("real13: uz hotovo"); return; }
const P = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL13 NENALEZENO/VICKRAT:", n, a.slice(0, 90)); return; } s = s.replace(a, () => b); };
P("const clock = new THREE.Clock(); let frames = 0", `/* ZKOUŠKA v30 */
const HYB = Q.get("hybat") === "1"; if (HYB) { addEventListener("error", (e) => { document.title = "CHYBA " + e.message + " @" + e.lineno; }); setInterval(() => { if (!/^CHYBA/.test(document.title)) { const w = figs.filter((f) => f.kind === "walk"); document.title = "snimek " + frameId + " | hrac " + FR.x.toFixed(1) + "," + FR.y.toFixed(1) + " | jde " + w.filter((f) => f.cur === "walk").length + "/" + w.length + " | vrstva " + figs.filter((f) => f.lon).length + " | vravora " + figs.filter((f) => f.sg).length + " | NaN " + figs.filter((f) => f.lb && f.lb.some && f.lb.some((b) => b && isNaN(b.quaternion.x))).length; } }, 1000); }
const clock = new THREE.Clock(); let frames = 0`);
P("else if (now - tF > 2500) {", "else if (!HYB && now - tF > 2500) {");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=30")));
console.log("REAL13 v30 OK");
