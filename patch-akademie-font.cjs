// Akademie LED: písma jako na hokejovém derby (Might = titulky, Coolvetica = texty), vložená přímo do souboru (funguje offline)
const fs = require("fs");
const F = [["Might", "fonts/might.ttf", "truetype", "ttf"], ["Coolvetica", "fonts/coolvetica.otf", "opentype", "otf"]];
let h = fs.readFileSync("akademie.html", "utf8");
if (h.indexOf("/*FONTS*/") === -1) {
  let css = "/*FONTS*/\n";
  for (const [name, file, fmt, ext] of F) {
    const b = fs.readFileSync(file);
    css += "@font-face{font-family:'" + name + "';src:url(data:font/" + ext + ";base64," + b.toString("base64") + ") format('" + fmt + "');}\n";
  }
  h = h.replace("<style>", "<style>\n" + css);
}
const R = [
  ['.heavy { font-family:"Arial Black","Segoe UI Black","Segoe UI",Arial,sans-serif; font-weight:900; }', ".heavy { font-family:'Might','Arial Black',sans-serif; font-weight:400; letter-spacing:.02em; }"],
  ['font-family:"Segoe UI", Arial, sans-serif; }', "font-family:'Coolvetica','Segoe UI',Arial,sans-serif; }"],
  [".p-gold span { font-size:40px; letter-spacing:.24em; font-weight:800;", ".p-gold span { font-size:56px; letter-spacing:.1em; font-weight:400; font-family:'Might',sans-serif;"],
  [".p-dark span { font-size:140px;", ".p-dark span { font-size:200px;"],
  [".p-dark.m span { font-size:116px; } .p-dark.s span { font-size:92px; }", ".p-dark.m span { font-size:160px; } .p-dark.s span { font-size:124px; }"],
  [".p-red span { font-size:58px; font-weight:600; }", ".p-red span { font-size:62px; font-weight:400; }"],
  [".p-cls span { font-size:58px; font-weight:900; }", ".p-cls span { font-size:72px; font-weight:400; }"],
  [".count span { font-size:110px;", ".count span { font-size:160px;"],
  ["font-size:460px; line-height:520px;", "font-size:620px; line-height:620px;"],
  [".tag span { display:block; transform:skewX(14deg); font-size:30px; letter-spacing:.14em; font-weight:700; }", ".tag span { display:block; transform:skewX(14deg); font-size:40px; letter-spacing:.08em; font-family:'Might',sans-serif; }"],
  [".lt .lab span { display:block; transform:skewX(14deg); font-size:24px; font-weight:900; letter-spacing:.16em; }", ".lt .lab span { display:block; transform:skewX(14deg); font-size:34px; letter-spacing:.08em; font-family:'Might',sans-serif; }"],
  [".clock span { display:block; transform:skewX(14deg); font-size:40px; font-weight:900;", ".clock span { display:block; transform:skewX(14deg); font-size:52px; font-family:'Might',sans-serif;"]
];
let n = 0; R.forEach(([a, b]) => { if (h.indexOf(a) !== -1) { h = h.split(a).join(b); n++; } });
fs.writeFileSync("akademie.html", h);
console.log("akademie font:", h.indexOf("/*FONTS*/") !== -1, "nahrazeno", n, "| velikost", Math.round(h.length / 1024), "kB");
