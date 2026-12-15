// easter egg: místo 5× na odpočet teď 7× na „Created by AMN“ v patičce (do 5 s), pak posun k políčku s heslem
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
const A = 'document.querySelector("#mt-countdown .cd").addEventListener("click", function () {';
if (s.indexOf(A) !== -1) {
  s = s.replace(A, 'document.querySelector("footer .credit").addEventListener("click", function () {');
  s = s.replace("taps = taps.filter(function (t) { return now - t < 4000; }); taps.push(now);\n    if (taps.length < 5) return;",
                "taps = taps.filter(function (t) { return now - t < 5000; }); taps.push(now);\n    if (taps.length < 7) return;");
  s = s.replace('$("mt-org").hidden = false; $("mt-org-pass").focus();',
                'if ($("mt-countdown").hidden) return;\n    $("mt-org").hidden = false;\n    $("mt-org").scrollIntoView({ behavior: "smooth", block: "center" });\n    setTimeout(function () { $("mt-org-pass").focus(); }, 400);');
  fs.writeFileSync("maturanti.js", s);
}
let c = fs.readFileSync("maturanti.css", "utf8");
if (c.indexOf("footer .credit{") === -1) {
  c += "\nfooter .credit{user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}\n";
  fs.writeFileSync("maturanti.css", c);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=11").replace(/maturanti\.css\?v=\d+/, "maturanti.css?v=6");
fs.writeFileSync("maturanti.html", h);
console.log("eggamn:", s.indexOf('footer .credit").addEventListener') !== -1, s.indexOf("taps.length < 7") !== -1, s.indexOf("scrollIntoView") !== -1, h.indexOf('class="credit"') !== -1, h.indexOf("maturanti.js?v=11") !== -1);
