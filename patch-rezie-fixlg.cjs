// oprava: třída "big" na seznamu koliduje s pozadím .big -> "lg"
const fs = require("fs");
let r = fs.readFileSync("rezie.html", "utf8");
r = r.split('class="plist big"').join('class="plist lg"').split(".plist.big .pl").join(".plist.lg .pl");
fs.writeFileSync("rezie.html", r);
console.log("rezie lg:", r.includes('plist lg'), !r.includes('plist big'));
