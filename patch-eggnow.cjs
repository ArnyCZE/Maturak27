// tajný testovací odkaz ?vstup-bl1083 – políčko na heslo hned (heslo hlídá i skript v16, bez něj nic neprojde)
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
s = s.replace("var EGG_TEST = false;", "var EGG_TEST = /[?&]vstup-bl1083/.test(location.search);");
const LINE = 'if (EGG_TEST && !$("mt-countdown").hidden) $("mt-org").hidden = false;\n  ';
// oprava: starší verze tohohle patche řádek přidávala při každém buildu znovu – necháme jen jeden
while (s.indexOf(LINE + LINE) !== -1) s = s.split(LINE + LINE).join(LINE);
if (s.indexOf(LINE) === -1) s = s.replace('$("mt-org").addEventListener("submit"', LINE + '$("mt-org").addEventListener("submit"');
fs.writeFileSync("maturanti.js", s);
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=21");
fs.writeFileSync("maturanti.html", h);
console.log("eggnow:", s.indexOf("vstup-bl1083") !== -1, "řádků:", s.split(LINE).length - 1, h.indexOf("maturanti.js?v=21") !== -1);
