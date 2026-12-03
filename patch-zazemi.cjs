// „Účinkující (WC + šatny)“ → „Zázemí účinkujících“
const fs = require("fs");
let p = fs.readFileSync("plan.js", "utf8");
p = p.split('{ t: "Účinkující (WC + šatny)", s: "Účink.",').join('{ t: "Zázemí účinkujících", s: "Zázemí účink.",');
fs.writeFileSync("plan.js", p);
let h = fs.readFileSync("maturanti.html", "utf8"), i = fs.readFileSync("index.html", "utf8");
h = h.split("plan.js?v=22").join("plan.js?v=23"); i = i.split("plan.js?v=22").join("plan.js?v=23");
fs.writeFileSync("maturanti.html", h); fs.writeFileSync("index.html", i);
console.log("zázemí:", p.indexOf("Zázemí účinkujících") !== -1, p.indexOf("WC + šatny") === -1, i.indexOf("plan.js?v=23") !== -1);
