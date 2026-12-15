// admin: procenta obsazenosti u čísel nahoře i u sálů + celkové obsazení (zaplaceno + rezervace)
const fs = require("fs");
let s = fs.readFileSync("admin.js", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 60)); s = s.replace(a, b); };
if (s.indexOf('class="pct"') === -1) {
  R(`'</div><div class="v">' + esc(v) + '</div><div class="s">'`,
    `'</div><div class="v">' + esc(v) + (frac != null ? '<span class="pct">' + Math.round(frac * 100) + " %</span>" : "") + '</div><div class="s">'`);
  R(`kpi("Celkový limit", s.total + " ks", "placených vstupenek")`,
    `kpi("Celkem zabráno", (s.paid + s.reserved) + " ks", "zaplaceno + čeká na platbu, z " + s.total + " ks", (s.paid + s.reserved) / (s.total || 1))`);
  R(`b.used + " / " + b.cap + "</span></b>`,
    `b.used + " / " + b.cap + " · " + Math.round(b.used / (b.cap || 1) * 100) + " %</span></b>`);
  fs.writeFileSync("admin.js", s);
}
let c = fs.readFileSync("admin.css", "utf8");
if (c.indexOf(".kpi .pct") === -1) {
  c += "\n.kpi .pct{font-size:15px;font-weight:600;color:var(--gold);margin-left:8px}\n";
  fs.writeFileSync("admin.css", c);
}
let h = fs.readFileSync("admin.html", "utf8");
h = h.replace(/admin\.js\?v=\d+/, "admin.js?v=6").replace(/admin\.css\?v=\d+/, "admin.css?v=5");
fs.writeFileSync("admin.html", h);
console.log("procenta:", s.indexOf('class="pct"') !== -1, s.indexOf("Celkem zabráno") !== -1, s.indexOf(' %</span></b>') !== -1, h.indexOf("admin.js?v=6") !== -1);
