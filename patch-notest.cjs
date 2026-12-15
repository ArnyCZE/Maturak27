// pojistka, dokud neběží skript v16: zrušené testovací obejití ?test (otevřelo rezervace bez hesla) a ?egg (vstup před 19:55)
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
s = s.replace('if (Date.now() < OPEN_AT && !/[?&]test/.test(location.search)) {', "if (Date.now() < OPEN_AT) {");
s = s.replace("var EGG_TEST = /[?&]egg/.test(location.search);", "var EGG_TEST = false;");
fs.writeFileSync("maturanti.js", s);
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=17");
fs.writeFileSync("maturanti.html", h);
console.log("notest:", s.indexOf("[?&]test") === -1, s.indexOf("var EGG_TEST = false;") !== -1, h.indexOf("maturanti.js?v=17") !== -1);
