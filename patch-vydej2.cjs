// vydej.html: plánek (plan.js) + nové verze souborů
const fs = require("fs");
let h = fs.readFileSync("vydej.html", "utf8");
if (h.indexOf("plan.js") === -1) h = h.replace('<script src="vydej.js', '<script src="plan.js?v=30"></script>\n<script src="vydej.js');
h = h.replace(/vydej\.js\?v=\d+/, "vydej.js?v=2").replace(/vydej\.css\?v=\d+/, "vydej.css?v=2");
fs.writeFileSync("vydej.html", h);
console.log("vydej2:", h.indexOf("plan.js?v=30") !== -1, h.indexOf("vydej.js?v=2") !== -1);
