// oprava: políčko pro organizátory bylo vidět hned (display:flex přebíjel hidden)
const fs = require("fs");
let c = fs.readFileSync("maturanti.css", "utf8");
if (c.indexOf(".mt-org[hidden]") === -1) {
  c += "\n.mt-org[hidden]{display:none !important}\n";
  fs.writeFileSync("maturanti.css", c);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.css\?v=\d+/, "maturanti.css?v=5");
fs.writeFileSync("maturanti.html", h);
console.log("egghide:", c.indexOf(".mt-org[hidden]") !== -1, h.indexOf("maturanti.css?v=5") !== -1, h.indexOf('id="mt-org" hidden') !== -1);
