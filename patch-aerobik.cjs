// Vítězové aerobiku: I. (první) = 3.A, II. = 7.B (Arnošt 21. 12.)
const fs = require("fs");
let h = fs.readFileSync("rezie.html", "utf8");
h = h.replace('{ t: "9:05", a: "Vítěz aerobicu I.", who: "", n: "playback" }', '{ t: "9:05", a: "Vítěz aerobicu I.", who: "3.A", n: "playback" }');
h = h.replace('{ t: "9:09", a: "Vítěz aerobicu II.", who: "", n: "playback" }', '{ t: "9:09", a: "Vítěz aerobicu II.", who: "7.B", n: "playback" }');
fs.writeFileSync("rezie.html", h);
console.log("aerobik:", h.indexOf('who: "3.A"') !== -1, h.indexOf('who: "7.B"') !== -1);
