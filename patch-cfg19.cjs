const fs = require("fs");
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8");
  h = h.split("config.js?v=18").join("config.js?v=19");
  fs.writeFileSync(f, h);
  console.log(f, "config v19:", h.indexOf("config.js?v=19") !== -1);
});
