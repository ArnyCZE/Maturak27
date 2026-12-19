// sponzor Tolarie (Local Game Store) – logo z jejich facebookové stránky, tmavá dlaždice
const fs = require("fs");
let s = fs.readFileSync("sponzori.js", "utf8");
if (s.indexOf('"tolarie s r o"') === -1) {
  s = s.replace('    "univerzita pardubice":', '    "tolarie s r o": { name: "Tolarie – Local Game Store", url: "https://www.tolarie.cz/", logo: fb("tolarie"), dark: true },\n    "tolarie": { name: "Tolarie – Local Game Store", url: "https://www.tolarie.cz/", logo: fb("tolarie"), dark: true },\n    "univerzita pardubice":');
  fs.writeFileSync("sponzori.js", s);
}
fs.readdirSync(".").filter((f) => /\.html$/.test(f)).forEach((f) => {
  let h = fs.readFileSync(f, "utf8"), b = h;
  h = h.replace(/sponzori\.js\?v=\d+/g, "sponzori.js?v=32");
  if (h !== b) fs.writeFileSync(f, h);
});
console.log("tolarie:", s.indexOf('"tolarie s r o"') !== -1);
