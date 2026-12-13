// tlačítko „Obsazenost míst“ hned pod názvem plesu (horní lišta zrušena)
const fs = require("fs");
let h = fs.readFileSync("index.html", "utf8");
h = h.replace(/\n<nav class="topbar"[\s\S]*?<\/nav>\n/, "\n");
const orn = '<div class="ornament" aria-hidden="true"><i></i><span>✦</span><i></i></div>';
if (h.indexOf("hero-seats") === -1 && h.indexOf(orn) !== -1) {
  h = h.replace(orn, orn + '\n      <a class="pill hero-seats" href="#mista">Obsazenost míst</a>');
  h = h.replace('        <a class="pill" href="#mista">Volná místa</a>\n', "");
}
h = h.replace(/uprava\.css\?v=\d+/, "uprava.css?v=13");
fs.writeFileSync("index.html", h);
let u = fs.readFileSync("uprava.css", "utf8");
u = u.replace(/\n\/\* horní lišta s odkazy[\s\S]*$/, "\n");
if (u.indexOf(".hero-seats") === -1) {
  u += "\n/* tlačítko Obsazenost míst pod názvem */\n" +
    ".hero .pill.hero-seats { display: inline-block; margin: 1.2rem 0 1.4rem; font-size: .8rem; padding: 1rem 2.2rem; }\n" +
    "@media (max-width: 700px) { .hero .pill.hero-seats { margin: 1rem auto 1.2rem; } }\n";
}
fs.writeFileSync("uprava.css", u);
console.log("hero-seats:", h.indexOf("hero-seats") !== -1, h.indexOf("topbar") === -1, (h.match(/href="#mista"/g) || []).length, u.indexOf(".topbar") === -1);
