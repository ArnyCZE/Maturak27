// Akademie: bez teček „·“ mezi slovy
const fs = require("fs");
let h = fs.readFileSync("akademie.html", "utf8");
h = h.split('"Kytara: Blackbird · Horizons"').join('"Kytara: Blackbird a Horizons"');
h = h.split('gold("Za chvíli · "+(i+2)+". vystoupení","a1")').join('gold("Za chvíli","a1")');
h = h.split('" · posun "').join('", posun "');
fs.writeFileSync("akademie.html", h);
const left = (h.match(/·/g) || []).length;
console.log("akademie tečky zbývá:", left);
