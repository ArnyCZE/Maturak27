// oprava: stín pod nohama má měkký okraj
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8");
const a = "blobM.alphaMap = softT; blobM.opacity = 0.85;";
if (s.includes(a)) { s = s.replace(a, "blobM.map = softT; blobM.opacity = 1;"); fs.writeFileSync("pohled.mjs", s); console.log("real9 OK"); } else console.log("real9: uz hotovo");
