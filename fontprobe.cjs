const fs=require("fs");
const s=fs.readFileSync("../led-render/fx.js","utf8")+fs.readFileSync("../led-render/render.js","utf8");
const m=s.match(/[^\n]{0,60}(Coolvetica|Might|font-family|registerFont|\.font *=)[^\n]{0,80}/gi)||[];
console.log([...new Set(m)].slice(0,40).join("\n"));
