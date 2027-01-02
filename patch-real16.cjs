// v33: světla u baru a v bočních sálech níž, ať nepálí strop
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("/* v33 */")) { console.log("real16: uz hotovo"); return; }
const P = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL16 NENALEZENO/VICKRAT:", n, a.slice(0, 90)); return; } s = s.replace(a, () => b); };
P("pl(0xffa869, 13, 14, X(q[0]), 2.6, Z(q[1]))", "pl(0xffa869, 13, 14, X(q[0]), SEL ? 2.6 : 1.9, Z(q[1]))");
P("pl(0xffb870, 12, 12, X(748), 2.6, Z(340));", "pl(0xffb870, SEL ? 12 : 9, 12, X(748), SEL ? 2.6 : 1.8, Z(340)); /* v33 */");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=33")));
console.log("REAL16 v33 OK");
