const fs = require("fs");
if (fs.existsSync("lide")) console.log("LIDE souboru", fs.readdirSync("lide").length);
