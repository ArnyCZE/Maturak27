// Uzávěrka rezervací pro maturanty: 21. 12. 2026 v 0:00 (Praha). Pak stránka ukáže jen oznámení.
const fs = require("fs");
let h = fs.readFileSync("maturanti.html", "utf8");
const BOX = '<section class="mt-card mt-countdown" id="mt-closed" hidden>\n' +
  '    <p class="mt-kicker">Rezervace pro maturanty</p>\n' +
  '    <h2>jsou uzavřené</h2>\n' +
  '    <p class="mt-closed-txt">Díky všem! Teď chystáme výdej lístků.<br>Začátkem ledna spustíme volný prodej a maturanti si pak budou moct lístky dokoupit. Přesný termín včas oznámíme.</p>\n' +
  '  </section>\n\n  <!-- 1. kdo jsem -->';
if (h.indexOf('id="mt-closed"') === -1) h = h.replace("<!-- 1. kdo jsem -->", BOX);
fs.writeFileSync("maturanti.html", h);

let s = fs.readFileSync("maturanti.js", "utf8");
const MARK = "/* uzávěrka rezervací */";
const CODE = "\n  " + MARK + "\n" +
"  var CLOSE_AT = new Date(\"2026-12-21T00:00:00+01:00\").getTime();\n" +
"  function isClosed() { return Date.now() >= CLOSE_AT && !EGG_TEST; }\n" +
"  function showClosed() {\n" +
"    if ($(\"mt-closed\").hidden === false) return;\n" +
"    [\"mt-countdown\", \"mt-who\", \"mt-orders\", \"mt-pick\", \"mt-cart\"].forEach(function (id) { var e = $(id); if (e) { e.hidden = true; e.style.display = \"none\"; } });\n" +
"    document.querySelectorAll(\".mt-modal\").forEach(function (m) { m.hidden = true; });\n" +
"    document.body.style.overflow = \"\";\n" +
"    $(\"mt-closed\").hidden = false;\n" +
"  }\n" +
"  $(\"mt-buy\").addEventListener(\"click\", function (e) { if (isClosed()) { e.stopImmediatePropagation(); showClosed(); } }, true);\n" +
"  if (isClosed()) showClosed();\n" +
"  setInterval(function () { if (isClosed()) showClosed(); }, 15000);\n";
if (s.indexOf(MARK) === -1) {
  const end = s.lastIndexOf("})();");
  s = s.slice(0, end) + CODE + s.slice(end);
}
fs.writeFileSync("maturanti.js", s);

let c = fs.readFileSync("maturanti.css", "utf8");
if (c.indexOf(".mt-closed-txt") === -1) c += "\n.mt-closed-txt{max-width:520px;margin:.6rem auto 0;line-height:1.7;color:var(--text)}\n";
fs.writeFileSync("maturanti.css", c);
h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.css\?v=\d+/, "maturanti.css?v=7");
fs.writeFileSync("maturanti.html", h);
console.log("uzávěrka:", h.indexOf('id="mt-closed"') !== -1, s.indexOf(MARK) !== -1, s.indexOf("EGG_TEST =") < s.indexOf(MARK));
