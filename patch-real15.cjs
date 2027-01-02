// v32: obleky a podlaha nesplývají do černé
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("/* v32 */")) { console.log("real15: uz hotovo"); return; }
const P = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL15 NENALEZENO/VICKRAT:", n, a.slice(0, 90)); return; } s = s.replace(a, () => b); };
P("BRDF_Lambert( material.diffuseColor ); }", "BRDF_Lambert( material.diffuseColor + 0.022 ); } /* v32 */");
P("mix( 0.6, 1.0, smoothstep( 0.05, 0.7, lmH ) )", "mix( 0.95, 1.1, smoothstep( 0.05, 0.7, lmH ) )");
P("0.24 + 0.14 * k) * ev", "0.34 + 0.16 * k) * ev");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=32")));
console.log("REAL15 v32 OK");
