// rezie.html: logo školy oříznuté jen na koníčka (kruh), přes obal s overflow hidden
const fs = require("fs");
const f = "rezie.html";
let s = fs.readFileSync(f, "utf8");
const before = s;

s = s.replace(/<img class="emb emb-corner" src="gypce-logo\.svg#svgView\([^"]*\)" alt="">/,
  '<div class="embw emb-corner"><img class="emb" src="gypce-logo.svg" alt=""></div>');
s = s.replace(/<img class="emb emb-big" src="gypce-logo\.svg#svgView\([^"]*\)" alt="([^"]*)">/g,
  '<div class="embw emb-big"><img class="emb" src="gypce-logo.svg" alt="$1"></div>');

s = s.replace(".emb-big { height: 17vh; width: auto; margin-bottom: 3.2vh; }",
  ".embw { overflow: hidden; margin: 0 auto; }\n  .embw .emb { height: 100%; width: auto; max-width: none; margin: 0; }\n  .emb-big { height: 17vh; width: 18.3vh; margin-bottom: 3.2vh; }");
s = s.replace("height: 6.5vh; width: auto; opacity: .9; }", "height: 6.5vh; width: 7vh; opacity: .9; }");

if (s !== before) fs.writeFileSync(f, s);
console.log("rezie emb:", s.includes('class="embw emb-corner"'), (s.match(/embw emb-big/g) || []).length, s.includes(".embw { overflow"), s.includes("width: 7vh"));
