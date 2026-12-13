const fs = require("fs");
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8");
  h = h.split("config.js?v=18").join("config.js?v=20").split("config.js?v=19").join("config.js?v=20");
  fs.writeFileSync(f, h);
  console.log(f, "config v20:", h.indexOf("config.js?v=20") !== -1);
});
