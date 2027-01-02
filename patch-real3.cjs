// v21: koberec na galerii (vidět jen zevnitř, v celkovém pohledu je galerie průhledná)
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("const galC =")) { console.log("real3: uz hotovo"); return; }
function rep(a, b) { const n = s.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL3 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } s = s.replace(a, () => b); }
rep("// měkký stín pod každým stolem", `const galC = new THREE.Group(); scene.add(galC);
if (T.carpet) [[H.x0, H.y0, RAIL_W, RAIL_S], [RAIL_E, H.y0, H.x1, RAIL_S], [H.x0, RAIL_S, H.x1, 457]].forEach((r) => slab(r[0], r[1], r[2], r[3], FG - 0.02, FG + 0.005, carpet, { to: galC }));
// měkký stín pod každým stolem`);
rep("  if (!DYN.on) return;\n  const fr", "  galC.visible = mode !== \"over\";\n  if (!DYN.on) return;\n  const fr");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=21")));
console.log("REAL3 v21 OK");
