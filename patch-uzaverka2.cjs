// Po uzávěrce zůstane vidět výběr jména a „Tvoje rezervace“ s QR kódem (dá se doplatit), jen nové rezervace nejdou.
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
const OLD = '[\\"mt-countdown\\", \\"mt-who\\", \\"mt-orders\\", \\"mt-pick\\", \\"mt-cart\\"]'.replace(/\\"/g, '"');
const NEW = '["mt-countdown", "mt-pick", "mt-cart"]';
s = s.split(OLD).join(NEW);
s = s.replace('document.querySelectorAll(".mt-modal").forEach(function (m) { m.hidden = true; });',
  '$("mt-table").hidden = true;');
s = s.replace('if (isClosed()) showClosed();\n', 'if (isClosed()) { showClosed(); startApp(); }\n');
fs.writeFileSync("maturanti.js", s);
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace("Díky všem! Teď chystáme výdej lístků.<br>", "Díky všem! Teď chystáme výdej lístků. Kdo má ještě nezaplacenou rezervaci, najde ji níž po výběru svého jména i s QR kódem.<br>");
fs.writeFileSync("maturanti.html", h);
console.log("uzávěrka2:", s.indexOf(NEW) !== -1, s.indexOf(OLD) === -1, s.indexOf("showClosed(); startApp();") !== -1, h.indexOf("najde ji níž") !== -1);
