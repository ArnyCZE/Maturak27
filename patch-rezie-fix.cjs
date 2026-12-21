// Režie: řádek „Další" dát do normálního toku pod jméno, ať se nepřekrývá.
const fs = require("fs");
let h = fs.readFileSync("rezie.html", "utf8");
h = h.replace(
  '.next { position: fixed; bottom: 7vh; left: 0; right: 0; z-index: 3; font-size: 2.1vw; color: #8ea2c4; }',
  '.next { margin-top: 3.2vh; font-size: 2.1vw; color: #8ea2c4; }'
);
fs.writeFileSync("rezie.html", h);
console.log("rezie-fix:", h.indexOf('.next { margin-top: 3.2vh') !== -1);
