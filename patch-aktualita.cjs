// index.html: upozornění nahoře o volném prodeji vstupenek
const fs = require("fs");
let s = fs.readFileSync("index.html", "utf8");
if (!s.includes('id="aktualita"')) {
  const css = `<style>
#aktualita{position:relative;z-index:50;background:linear-gradient(90deg,#b8862b,#f3d58a 50%,#b8862b);color:#140f05;text-align:center;
  padding:11px 18px;font:600 15px/1.45 "Montserrat",system-ui,sans-serif;letter-spacing:.02em}
#aktualita b{text-transform:uppercase;letter-spacing:.12em;margin-right:10px;font-weight:800}
@media(max-width:700px){#aktualita{font-size:13px;padding:9px 12px}#aktualita b{display:block;margin:0 0 2px}}
</style>`;
  const bar = `<div id="aktualita" role="status"><b>Upozornění</b>Volný prodej vstupenek začne na začátku ledna, o velkých přestávkách ve škole.</div>`;
  s = s.replace("</head>", css + "\n</head>");
  s = s.replace(/<body([^>]*)>/, "<body$1>\n" + bar);
}
s = s.replace('<div id="aktualita" role="status"><b>Aktualita</b>', '<div id="aktualita" role="status"><b>Upozornění</b>');
fs.writeFileSync("index.html", s);
console.log("upozorneni:", s.includes("<b>Upozornění</b>"), !s.includes("<b>Aktualita</b>"));

// stránka pro osmileté maturanty se odvozuje z hotové stránky maturantů
require("./patch-osmilete.cjs");
