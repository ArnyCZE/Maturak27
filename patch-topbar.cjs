// tlačítko „Obsazenost míst“ – pod řádkem s datem a místem, mimo animaci nadpisu
const fs = require("fs");
let h = fs.readFileSync("index.html", "utf8");
h = h.replace(/\n<nav class="topbar"[\s\S]*?<\/nav>\n/, "\n");
h = h.replace('\n      <a class="pill hero-seats" href="#mista">Obsazenost míst</a>', "");
h = h.replace('        <a class="pill" href="#mista">Volná místa</a>\n', "");
if (h.indexOf('class="seats-cta"') === -1) {
  // konec bloku hero-info = první "</div>\n    </div>" za hero-info
  const i = h.indexOf('<div class="hero-info">');
  const end = h.indexOf("</div>\n    </div>", i);
  if (i !== -1 && end !== -1) {
    h = h.slice(0, end) + '</div>\n      <div class="seats-cta"><a class="pill" href="#mista">Obsazenost míst</a></div>\n    </div>' + h.slice(end + "</div>\n    </div>".length);
  }
}
h = h.replace(/uprava\.css\?v=\d+/, "uprava.css?v=14");
fs.writeFileSync("index.html", h);
let u = fs.readFileSync("uprava.css", "utf8");
u = u.replace(/\n\/\* horní lišta s odkazy[\s\S]*?(?=\n\/\*|$)/, "\n");
u = u.replace(/\n\/\* tlačítko Obsazenost míst pod názvem \*\/[\s\S]*?(?=\n\/\*|$)/, "\n");
if (u.indexOf(".seats-cta") === -1) {
  u += "\n/* tlačítko Obsazenost míst pod datem a místem */\n" +
    ".hero .seats-cta { position: relative; z-index: 3; margin-top: 2rem; clear: both; }\n" +
    ".hero .seats-cta .pill { display: inline-block; animation: none; transform: none; font-size: .8rem; padding: 1rem 2.4rem; }\n" +
    "@media (max-width: 700px) { .hero .seats-cta { margin-top: 1.6rem; text-align: center; } .hero .seats-cta .pill { display: block; width: 100%; box-sizing: border-box; } }\n";
}
fs.writeFileSync("uprava.css", u);
const i2 = h.indexOf('<div class="hero-info">');
console.log("cta:", h.indexOf('class="seats-cta"') !== -1, h.indexOf("hero-seats") === -1, (h.match(/href="#mista"/g) || []).length);
console.log(h.slice(i2, h.indexOf('class="seats-cta"') + 120).replace(/<svg[\s\S]*?<\/svg>/, "<svg…>"));

// vrátit omylem smazané tlačítko „Volná místa“ v sekci Vstupenky
{
  let x = fs.readFileSync("index.html", "utf8");
  const anchor = "Začátek prodeje vyhlásíme předem.</p>\n        </div>\n";
  if (x.indexOf(anchor) !== -1 && x.indexOf(anchor + '        <a class="pill" href="#mista">') === -1) {
    x = x.replace(anchor, anchor + '        <a class="pill" href="#mista">Volná místa</a>\n');
    fs.writeFileSync("index.html", x);
  }
  console.log("vstupenky pill:", (x.match(/href="#mista"/g) || []).length);
}
