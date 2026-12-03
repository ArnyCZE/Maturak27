// stoly pro učitele: po kliknutí na stůl napsat, že je rezervovaný pro učitele (maturanti.js i app.js)
const fs = require("fs");
const T = 'var TEACH = (window.PLES_CONFIG && window.PLES_CONFIG.teacherTables) || [];';
const MSG = '"Tento stůl je rezervovaný pro učitele."';
const FULL = '"Tento stůl je už celý obsazený."';
function addDecl(j) {
  if (j.indexOf("teacherTables") !== -1) return j;
  if (j.indexOf('"use strict";') !== -1) return j.replace('"use strict";', '"use strict";\n  ' + T);
  return j.replace("(function () {", "(function () {\n  " + T);
}
let m = fs.readFileSync("maturanti.js", "utf8");
if (m.indexOf("teacherTables") === -1) {
  m = addDecl(m).replace("var note = s.free === 0 ? " + FULL, "var note = TEACH.indexOf(openId) !== -1 ? " + MSG + " : s.free === 0 ? " + FULL);
  fs.writeFileSync("maturanti.js", m);
}
let a = fs.readFileSync("app.js", "utf8");
if (a.indexOf("teacherTables") === -1) {
  a = addDecl(a);
  a = a.split("s.free === 0 ? " + FULL + " :").join("TEACH.indexOf(openId) !== -1 ? " + MSG + " : s.free === 0 ? " + FULL + " :");
  a = a.split("else if (s.free === 0) noteEl.textContent = " + FULL + ";").join("else if (TEACH.indexOf(openId) !== -1) noteEl.textContent = " + MSG + ";\n    else if (s.free === 0) noteEl.textContent = " + FULL + ";");
  fs.writeFileSync("app.js", a);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace("maturanti.js?v=2", "maturanti.js?v=3").replace("config.js?v=16", "config.js?v=17");
fs.writeFileSync("maturanti.html", h);
let i = fs.readFileSync("index.html", "utf8");
i = i.split("app.js?v=25").join("app.js?v=26").split("config.js?v=16").join("config.js?v=17");
fs.writeFileSync("index.html", i);
console.log("maturanti:", (m.match(/pro učitele/g) || []).length, "| app:", (a.match(/pro učitele/g) || []).length,
  "| verze:", h.indexOf("maturanti.js?v=3") !== -1, i.indexOf("app.js?v=26") !== -1);
