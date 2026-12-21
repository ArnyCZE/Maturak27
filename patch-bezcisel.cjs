// Výdej bez čísel lístků (Arnošt 21. 12.): čísla se nezapisují, jen se označí, které lístky kdo dostal. Potřebuje skript v21.
const fs = require("fs");
let s = fs.readFileSync("vydej.js", "utf8");
s = s.replace("NEED_VERSION = 20", "NEED_VERSION = 21");
s = s.replace('function needNums(x) { return x.status !== "zdarma"; }', "function needNums(x) { return false; }   // čísla lístků se nezapisují");
s = s.replace(': " · zdarma, bez čísel");', ': "");');
fs.writeFileSync("vydej.js", s);
let h = fs.readFileSync("vydej.html", "utf8");
h = h.replace('<div class="vd-next">', '<div class="vd-next" hidden>');
h = h.replace("Hledat jméno maturanta, VS nebo číslo lístku…", "Hledat jméno maturanta nebo VS…");
h = h.replace(/vydej\.js\?v=\d+/, "vydej.js?v=3");
fs.writeFileSync("vydej.html", h);
console.log("bezcisel:", s.indexOf("NEED_VERSION = 21") !== -1, s.indexOf("return false; }   // čísla") !== -1, s.indexOf('zdarma, bez čísel") ') === -1, h.indexOf('vd-next" hidden') !== -1, h.indexOf("vydej.js?v=3") !== -1);
