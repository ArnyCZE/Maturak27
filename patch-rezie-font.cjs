// Režie: načíst pěkné fonty (Cinzel na titulky, Outfit na text) místo náhradních.
const fs = require("fs");
let h = fs.readFileSync("rezie.html", "utf8");
h = h.replace(
  '<meta name="robots" content="noindex, nofollow">\n<style>',
  '<meta name="robots" content="noindex, nofollow">\n' +
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  '<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">\n<style>'
);
h = h.replace('font-family: "Segoe UI", system-ui, sans-serif;', 'font-family: "Outfit", "Segoe UI", system-ui, sans-serif;');
fs.writeFileSync("rezie.html", h);
console.log("rezie-font:", h.indexOf("family=Cinzel") !== -1, h.indexOf('"Outfit", "Segoe UI"') !== -1);
