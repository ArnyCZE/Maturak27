const fs = require("fs");
const h = fs.readFileSync("konzole.html", "utf8");
(h.match(/<script>([\s\S]*?)<\/script>/g) || []).forEach((s, i) => { new Function(s.replace(/<\/?script>/g, "")); console.log("konzole script", i, "OK"); });
