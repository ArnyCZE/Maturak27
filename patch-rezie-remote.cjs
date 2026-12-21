// Ovladač (telefon): tlačítka vždy viditelná a navrchu; schovat velký titulek a sníh, ať je přehled.
const fs = require("fs");
let h = fs.readFileSync("rezie.html", "utf8");
h = h.replace(
  '  body.remote #bar { position: static; transform: none !important; opacity: 1 !important; }\n  body.remote.hidebar #bar { transform: none !important; opacity: 1 !important; }',
  '  body.remote #bar, body.remote.hidebar #bar { transform: none !important; opacity: 1 !important; z-index: 40; gap: 12px; padding: 18px 12px; }\n  body.remote #bar button { font-size: 18px; padding: 16px 16px; }\n  body.remote .hero, body.remote .snow, body.remote .help { display: none; }\n  body.remote #stage { background: #0a0f1c; }'
);
fs.writeFileSync("rezie.html", h);
console.log("rezie-remote:", h.indexOf("body.remote #bar, body.remote.hidebar #bar") !== -1, h.indexOf("position: static") === -1);
