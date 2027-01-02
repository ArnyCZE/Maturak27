// v35: přirozenější délka kroku ve spěchu, šerpy až po šerpování, stín pod tanečníky i v předtančení
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), m = fs.readFileSync("lide.mjs", "utf8"), bad = 0;
if (m.includes("/* v35 */")) { console.log("real18: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL18 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } set(t.replace(a, () => b)); };
const P = mk(() => s, (v) => { s = v; }), L = mk(() => m, (v) => { m = v; });
L("f.gn = 1 + 0.7 * Math.pow(", "/* v35 */ f.gn = 1 + (f.lady ? 0.22 : 0.55) * Math.pow(");
P("p.children[p.children.length - 1].visible = !SHOW.on || SHOW.sash;", "const q = p.children.find((c) => c.geometry === sashG); if (q) q.visible = !SHOW.on || SHOW.sash;");
P("./lide.mjs?v=34", "./lide.mjs?v=35");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s); fs.writeFileSync("lide.mjs", m);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=35")));
console.log("REAL18 v35 OK");
