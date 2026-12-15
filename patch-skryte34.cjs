// VS 3 a VS 4 (Arnoštova rezervace) se do 20:00 na plánku ukazují jako volné, od 20:00 jako obsazené.
// Jen zobrazení – v systému jsou místa držená celou dobu, nikdo jiný je zarezervovat nemůže.
const fs = require("fs");
let c = fs.readFileSync("config.js", "utf8");
if (c.indexOf("hideUntil") === -1) {
  c = c.replace("  price: 450,", '  price: 450,\n  // stoly, které se až do daného času ukazují jako volné (jen zobrazení, místa jsou držená)\n  hideUntil: { at: "2026-12-15T20:00:00+01:00", tables: ["VS 3", "VS 4"] },');
  fs.writeFileSync("config.js", c);
}
const HELPER = `function hideEarly(tables) {
    var hu = (window.PLES_CONFIG || {}).hideUntil;
    if (!hu || Date.now() >= new Date(hu.at).getTime()) return tables;
    var out = {};
    Object.keys(tables).forEach(function (id) { out[id] = tables[id]; });
    hu.tables.forEach(function (id) { if (out[id]) out[id] = { cap: out[id].cap, seats: [] }; });
    return out;
  }
  `;
let a = fs.readFileSync("app.js", "utf8");
if (a.indexOf("function hideEarly") === -1) {
  a = a.replace("function applyState(tables) {", HELPER + "function applyState(tables) {\n    tables = hideEarly(tables);");
  fs.writeFileSync("app.js", a);
}
let m = fs.readFileSync("maturanti.js", "utf8");
if (m.indexOf("function hideEarly") === -1) {
  m = m.replace("  function refresh() {", "  " + HELPER + "function refresh() {");
  m = m.replace("var sig = JSON.stringify(res.tables);", "res.tables = hideEarly(res.tables);\n      var sig = JSON.stringify(res.tables);");
  fs.writeFileSync("maturanti.js", m);
}
const out = [];
fs.readdirSync(".").filter(f => /\.html$/.test(f)).forEach(f => {
  let h = fs.readFileSync(f, "utf8"), b = h;
  h = h.replace(/config\.js\?v=\d+/g, "config.js?v=25").replace(/(["\/])app\.js\?v=\d+/g, "$1app.js?v=30").replace(/maturanti\.js\?v=\d+/g, "maturanti.js?v=19");
  if (h !== b) { fs.writeFileSync(f, h); out.push(f); }
});
console.log("skryté34:", c.indexOf("hideUntil") !== -1, a.indexOf("tables = hideEarly(tables);") !== -1, m.indexOf("res.tables = hideEarly(res.tables);") !== -1, "|", out.join(","));
