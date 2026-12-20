// poslední krok buildu: aktuální čísla verzí v maturanti.html (předchozí patche je nastavují postupně)
const fs = require("fs");
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=24");
fs.writeFileSync("maturanti.html", h);
const s = fs.readFileSync("maturanti.js", "utf8");
console.log("verze: maturanti.js?v=24", h.indexOf("maturanti.js?v=24") !== -1, "| řádků egg:", s.split('if (EGG_TEST && !$("mt-countdown").hidden)').length - 1);
