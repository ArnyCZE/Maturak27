const fs = require("fs");
const L = fs.readFileSync("pohled.mjs", "utf8").split("\n");
const r = (a, b) => L.slice(a - 1, b).map((l, i) => (a + i) + ": " + l).join("\n") + "\n=====\n";
const re = /arrive|tool\(|IC\.|const IC|function card|CALM|fogExp|scene\.fog|hemi\.|toneMappingExposure|bPeople|bSong|songLabel =|function songLabel|canStand\(nx/;
let out = ""; L.forEach((l, i) => { if (re.test(l)) out += (i + 1) + ": " + l.slice(0, 900) + "\n"; });
const a = L.findIndex((l) => l.includes("function setMode(")), b = L.findIndex((l) => l.includes("function stepFree("));
fs.writeFileSync("show-out1.txt", out.slice(0, 40000)); fs.writeFileSync("show-out2.txt", r(a - 2, a + 25) + r(b - 30, b + 45));
fs.writeFileSync("show-out3.txt", fs.readFileSync("hra.html", "utf8").slice(0, 30000));
console.log(out.length, L.length);
