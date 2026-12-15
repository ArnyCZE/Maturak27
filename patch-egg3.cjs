// heslo organizátorů změněno na „Budek Lurian 1083“
const fs = require("fs");
const crypto = require("crypto");
const HASH = crypto.createHash("sha256").update("budek lurian 1083").digest("hex");
let s = fs.readFileSync("maturanti.js", "utf8");
s = s.replace(/ORG_HASH = "[0-9a-f]{64}"/, 'ORG_HASH = "' + HASH + '"');
fs.writeFileSync("maturanti.js", s);
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=15");
fs.writeFileSync("maturanti.html", h);
console.log("egg3:", s.indexOf(HASH) !== -1, h.indexOf("maturanti.js?v=15") !== -1);
