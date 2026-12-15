// nový vzhled + boční menu pro administraci a výdej
const fs = require("fs");
["admin.html", "vydej.html"].forEach(f => {
  let h = fs.readFileSync(f, "utf8");
  if (h.indexOf("skin.css") === -1) h = h.replace("</head>", '<link rel="stylesheet" href="skin.css?v=1">\n</head>');
  if (h.indexOf("nav.js") === -1) h = h.replace("</body>", '<script src="nav.js?v=1"></script>\n</body>');
  fs.writeFileSync(f, h);
  console.log("skin " + f + ":", h.indexOf("skin.css") !== -1, h.indexOf("nav.js") !== -1);
});
