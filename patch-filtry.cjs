// admin: logické filtry – jedna řada „Stav“ (s Vše), druhá „Jen“ (přepínací, bez „Všichni“), typ Učitelé
const fs = require("fs");
let s = fs.readFileSync("admin.js", "utf8");
if (s.indexOf('"ucitel"') === -1) {
  s = s.replace(/var KINDS = \[[^\n]*\];/, 'var KINDS = [["maturant", "Maturanti"], ["pokladna", "Pokladna"], ["ucitel", "Učitelé a rodiny"], ["ručně", "Ostatní"]];');
  s = s.replace(`    $("filters").innerHTML = STATUS.map(`, `    $("filters").innerHTML = '<span class="flabel">Stav</span>' + STATUS.map(`);
  s = s.replace(`    $("kinds").innerHTML = KINDS.map(function (k) {
      return '<button class="chip' + (state.kind === k[0] ? " on" : "") + '" data-k="' + k[0] + '">' + k[1] + "</button>";
    }).join("");`, `    $("kinds").innerHTML = '<span class="flabel">Jen</span>' + KINDS.map(function (k) {
      var n = state.data.orders.filter(function (o) { return o.kind === k[0]; }).length;
      return '<button class="chip' + (state.kind === k[0] ? " on" : "") + '" data-k="' + k[0] + '" title="Klikni znovu pro zrušení">' + k[1] + "<em>" + n + "</em></button>";
    }).join("");`);
  s = s.replace("state.kind = b.dataset.k;", 'state.kind = state.kind === b.dataset.k ? "all" : b.dataset.k;');
  s = s.replace("      state.data = r;\n", '      state.data = r;\n      r.orders.forEach(function (o) { if (/učitel/.test(o.contact)) o.kind = "ucitel"; });\n');
  s = s.replace('{ maturant: "Maturant", pokladna: "Pokladna", "ručně": "Ručně" }', '{ maturant: "Maturant", pokladna: "Pokladna", ucitel: "Učitel", "ručně": "Ostatní" }');
  fs.writeFileSync("admin.js", s);
}
let c = fs.readFileSync("admin.css", "utf8");
if (c.indexOf(".flabel") === -1) {
  c += "\n.flabel{align-self:center;min-width:44px;color:var(--muted);font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.06em}\n.b-zdarma{background:var(--blue-bg);color:var(--blue)}\n.b-ucitel{background:var(--green-bg);color:var(--green)}\n";
  fs.writeFileSync("admin.css", c);
}
let h = fs.readFileSync("admin.html", "utf8");
h = h.replace(/admin\.js\?v=\d+/, "admin.js?v=4").replace(/admin\.css\?v=\d+/, "admin.css?v=3");
fs.writeFileSync("admin.html", h);
console.log("filtry:", s.indexOf('"ucitel"') !== -1, s.indexOf('flabel">Jen') !== -1, s.indexOf('? "all" : b.dataset.k') !== -1, s.indexOf('o.kind = "ucitel"') !== -1, s.indexOf('ucitel: "Učitel"') !== -1);
