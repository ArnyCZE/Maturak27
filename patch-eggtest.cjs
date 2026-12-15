// easter egg: s ?egg v adrese funguje hned (jen pro Arnoštův test), jinak dál až od 19:00
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
if (s.indexOf("EGG_TEST") === -1) {
  s = s.replace("var ORG_AT = new Date(", "var EGG_TEST = /[?&]egg/.test(location.search);\n  var ORG_AT = new Date(");
  s = s.replace("if (now < ORG_AT) return;", "if (now < ORG_AT && !EGG_TEST) return;");
  s = s.replace("sessionStorage.getItem(\"mt-org\") === ORG_HASH && Date.now() >= ORG_AT)", "sessionStorage.getItem(\"mt-org\") === ORG_HASH && (Date.now() >= ORG_AT || EGG_TEST))");
  fs.writeFileSync("maturanti.js", s);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=10");
fs.writeFileSync("maturanti.html", h);
console.log("eggtest:", (s.match(/EGG_TEST/g) || []).length, h.indexOf("maturanti.js?v=10") !== -1);
