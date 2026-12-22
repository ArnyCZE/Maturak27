// Režie: zpět na čistě promítací verzi – ovládání přímo na notebooku, žádný telefon/ovladač.
const fs = require("fs");
let h = fs.readFileSync("rezie.html", "utf8");
h = h.replace(
  'connect();\nsetInterval(function () { if (es && es.readyState === 2) connect(); }, 8000);',
  '/* ovladač vypnutý – stránka jen promítá, přepínáš ji přímo na notebooku (mezerník/šipky/tlačítka) */'
);
h = h.replace(
  'function publish(cmd) {\n  try { fetch(NTFY, { method: "POST", body: JSON.stringify({ id: selfId, cmd: cmd }) }); } catch (e) {}\n}',
  'function publish(cmd) {}'
);
h = h.replace('</style>', '  .link, .remotehint { display: none !important; }\n</style>');
fs.writeFileSync("rezie.html", h);
console.log("rezie-local:", h.indexOf("ovladač vypnutý – stránka") !== -1, h.indexOf("function publish(cmd) {}") !== -1, h.indexOf(".link, .remotehint { display: none") !== -1);
