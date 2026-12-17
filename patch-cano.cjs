// sponzor CANO CZ s.r.o. – logo z jejich facebookové stránky
const fs = require("fs");
let s = fs.readFileSync("sponzori.js", "utf8");
if (s.indexOf('"cano cz s r o"') === -1) {
  s = s.replace('    "choceňská mlékárna":', '    "cano cz s r o": { name: "CANO CZ s.r.o. – italské potraviny", url: "https://www.cano.cz/", logo: fb("canocze") },\n    "cano s r o": { name: "CANO CZ s.r.o. – italské potraviny", url: "https://www.cano.cz/", logo: fb("canocze") },\n    "choceňská mlékárna":');
  fs.writeFileSync("sponzori.js", s);
}
fs.readdirSync(".").filter((f) => /\.html$/.test(f)).forEach((f) => {
  let h = fs.readFileSync(f, "utf8"), b = h;
  h = h.replace(/sponzori\.js\?v=\d+/g, "sponzori.js?v=31");
  if (h !== b) fs.writeFileSync(f, h);
});
console.log("cano:", s.indexOf('"cano cz s r o"') !== -1);
