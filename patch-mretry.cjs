const fs = require("fs");
let j = fs.readFileSync("maturanti.js", "utf8");
const a = 'if (!res.ok || !res.tables) { set("seat-msg", res.error || OFFLINE); return; }';
const b = 'if (!res.ok || !res.tables) { failCount++; set("seat-msg", failCount < 3 ? "Načítám aktuální obsazenost…" : (res.error || OFFLINE)); clearTimeout(retryTimer); retryTimer = setTimeout(refresh, failCount < 3 ? 3000 : 10000); return; }\n      failCount = 0;';
if (j.indexOf(a) !== -1) {
  j = j.replace(a, b);
  j = j.replace('var lastState = "";', 'var lastState = "", failCount = 0, retryTimer = null;');
  j = j.replace("}, 20000);\n      function done", "}, 30000);\n      function done");
  fs.writeFileSync("maturanti.js", j);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace("maturanti.js?v=1", "maturanti.js?v=2");
fs.writeFileSync("maturanti.html", h);
console.log("mretry:", j.indexOf("failCount = 0;") !== -1, h.indexOf("maturanti.js?v=2") !== -1);
