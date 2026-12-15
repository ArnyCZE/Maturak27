const fs = require("fs");
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8");
  h = h.replace(/config\.js\?v=\d+/g, "config.js?v=23");
  fs.writeFileSync(f, h);
  console.log(f, "config v23:", h.indexOf("config.js?v=23") !== -1);
});
