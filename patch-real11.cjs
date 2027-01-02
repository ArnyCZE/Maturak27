// v28: jemnější odraz na mokré dlažbě (bez zrnění)
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8");
const a = "+ 3.0)) - 0.5) * 0.03;";
if (s.includes(a)) { s = s.replace(a, "+ 3.0)) - 0.5) * 0.005;"); fs.writeFileSync("pohled.mjs", s); ["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=28"))); console.log("real11 OK"); } else console.log("real11: uz hotovo");
