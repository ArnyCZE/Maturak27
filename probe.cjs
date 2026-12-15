const h = require("fs").readFileSync("konzole.html", "utf8");
(h.match(/<script>([\s\S]*?)<\/script>/g) || []).forEach((s, i) => { new Function(s.replace(/<\/?script>/g, "")); console.log("konzole script", i, "OK"); });
console.log("plane refs:", (h.match(/\$\("plane"\)/g) || []).length, "| stage refs:", (h.match(/\$\("stage"\)/g) || []).length);
