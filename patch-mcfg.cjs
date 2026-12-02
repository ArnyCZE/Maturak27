const fs = require("fs");
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace("maturanti-config.js?v=1", "maturanti-config.js?v=2");
fs.writeFileSync("maturanti.html", h);
console.log("mcfg v2:", h.indexOf("maturanti-config.js?v=2") !== -1);
