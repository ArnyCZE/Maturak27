const fs = require("fs");
const L = fs.readFileSync("pohled.mjs", "utf8").split("\n");
const r = (a, b) => L.slice(a - 1, b).map((l, i) => (a + i) + ": " + l).join("\n") + "\n=====\n";
const i = L.findIndex((l) => l.includes("const GL = -3.6, arrive")), j = L.findIndex((l) => l.includes("const A = { to: arrive, recv: false }, sky"));
fs.writeFileSync("show-out1.txt", r(i, i + 38) + r(j - 4, j + 55));
