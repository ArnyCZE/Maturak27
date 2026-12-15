// hlavní stránka: sekce Program skrytá (zůstává v kódu kvůli hodinám v app.js, jen se nezobrazuje)
const fs = require("fs");
let h = fs.readFileSync("index.html", "utf8");
h = h.replace('<section class="program" id="program">', '<section class="program" id="program" hidden style="display:none">');
fs.writeFileSync("index.html", h);
console.log("program skrytý:", h.indexOf('id="program" hidden') !== -1, "| hodiny prog-clock v HTML:", h.indexOf('id="prog-clock"') !== -1);
