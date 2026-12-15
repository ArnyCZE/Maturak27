// nový skrytý vstup: na odpočtu ťuknout postupně hodiny, minuty, sekundy, sekundy, minuty, hodiny (do 6 s) + nové heslo
const fs = require("fs");
const crypto = require("crypto");
const HASH = crypto.createHash("sha256").update("doktor brown 1955").digest("hex");
let s = fs.readFileSync("maturanti.js", "utf8");
const OLD = `document.querySelector("footer .credit").addEventListener("click", function () {
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 5000; }); taps.push(now);
    if (taps.length < 7) return;`;
if (s.indexOf(OLD) !== -1) {
  s = s.replace(OLD, `document.querySelector("#mt-countdown .cd").addEventListener("click", function (ev) {
    var box = ev.target.closest(".cd > div"); if (!box) return;
    var now = Date.now(), k = box.querySelector("b").id.slice(3);
    taps = taps.filter(function (t) { return now - t.t < 6000; }); taps.push({ t: now, k: k });
    if (taps.map(function (t) { return t.k; }).join("").slice(-6) !== "hmssmh") return;`);
}
s = s.replace(/ORG_HASH = "[0-9a-f]{64}"/, 'ORG_HASH = "' + HASH + '"');
fs.writeFileSync("maturanti.js", s);
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=14");
fs.writeFileSync("maturanti.html", h);
console.log("egg2:", s.indexOf('"hmssmh"') !== -1, s.indexOf('footer .credit").addEventListener') === -1, s.indexOf(HASH) !== -1, h.indexOf("maturanti.js?v=14") !== -1);
