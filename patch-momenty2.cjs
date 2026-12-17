// Momenty v2: adresa bez .html, bez stolů; momenty-config.js má vlastní ?m= (patche kasa/skryté34 přepisují config.js?v=)
const fs = require("fs");
["momenty.html", "platno.html", "momenty-admin.html", "karticky.html"].forEach((f) => {
  let h = fs.readFileSync(f, "utf8");
  h = h.replace(/momenty-config\.js\?v=\d+/g, "momenty-config.js?m=2")
       .replace(/momenty-core\.js\?v=\d+/g, "momenty-core.js?v=2")
       .replace(/momenty\.css\?v=\d+/g, "momenty.css?v=2");
  fs.writeFileSync(f, h);
});
console.log("momenty2:", ["momenty.html", "platno.html", "momenty-admin.html", "karticky.html"].every((f) => fs.readFileSync(f, "utf8").indexOf("momenty-config.js?m=2") !== -1));
