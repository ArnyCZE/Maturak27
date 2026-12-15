// admin: stav „zdarma“ (vstupenky učitelů) jako vlastní filtr, ne mezi vypršelými
const fs = require("fs");
let s = fs.readFileSync("admin.js", "utf8");
if (s.indexOf('"zdarma"') === -1) {
  s = s.replace('["zaplaceno", "Zaplaceno"], ', '["zaplaceno", "Zaplaceno"], ["zdarma", "Zdarma (učitelé)"], ');
  s = s.replace('function bucket(st) { return st === "zaplaceno" ? "zaplaceno" :', 'function bucket(st) { return st === "zdarma" ? "zdarma" : st === "zaplaceno" ? "zaplaceno" :');
  s = s.replace('var canPay = o.status !== "zaplaceno",', 'var canPay = o.status !== "zaplaceno" && o.status !== "zdarma",');
  fs.writeFileSync("admin.js", s);
}
let h = fs.readFileSync("admin.html", "utf8");
h = h.replace(/admin\.js(\?v=\d+)?"/, 'admin.js?v=2"');
fs.writeFileSync("admin.html", h);
