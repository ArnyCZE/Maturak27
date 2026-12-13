const fs = require("fs");
["maturanti.html", "index.html"].forEach(function (f) {
  let h = fs.readFileSync(f, "utf8");
  h = h.replace(/config\.js\?v=\d+/g, "config.js?v=21");
  fs.writeFileSync(f, h);
  console.log(f, "config v21:", h.indexOf("config.js?v=21") !== -1);
});
