// kontrola syntaxe vložených skriptů ve stránkách Momenty
const fs = require("fs"), vm = require("vm");
["platno.html", "momenty-admin.html", "karticky.html", "momenty.html"].forEach((f) => {
  const h = fs.readFileSync(f, "utf8");
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
  let m, n = 0;
  while ((m = re.exec(h))) { new vm.Script(m[1], { filename: f + "#" + n }); n++; }
  console.log("momenty " + f + ": " + n + " skript(y) OK");
});
