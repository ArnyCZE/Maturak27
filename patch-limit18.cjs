// maturanti: nejvýš 18 lístků na maturanta (počítá i už zaplacené a platné rezervace)
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 60)); s = s.replace(a, b); };
if (s.indexOf("function leftM") === -1) {
  R("  var busy = false;\n", `  var busy = false;
  var MAXM = 18, mineHas = 0;
  function leftM() { return Math.max(0, MAXM - mineHas); }
  function limitMsg() { return "Jeden maturant si může zarezervovat nejvýš " + MAXM + " lístků" + (mineHas ? " (už máš " + mineHas + ")" : "") + ". Když lístky zbydou, budeme je doprodávat později."; }
`);
  R("if (res.hours) hours = res.hours;", "if (res.hours) hours = res.hours;\n      if (res.max) MAXM = res.max;");
  R("    me = m;\n", "    me = m;\n    mineHas = 0;\n");
  R(`      var list = res.orders.filter(function (o) { return o.status !== "zrušeno"; });\n`,
    `      var list = res.orders.filter(function (o) { return o.status !== "zrušeno"; });
      mineHas = list.filter(function (o) { return o.status === "rezervace" || o.status === "zaplaceno"; }).reduce(function (a, o) {
        return a + o.standing + o.items.reduce(function (b, it) { return b + it.seats.length; }, 0); }, 0);
      $("mt-me").textContent = "Rezervuješ jako " + me.j + " " + me.p + " (" + me.t.replace(".", ". ") + ") · můžeš ještě " + leftM() + " z " + MAXM + " lístků";
      renderCart();
`);
  R("if (i === -1) mine.push(num); else mine.splice(i, 1);",
    "if (i === -1) { if (cartCount() >= leftM()) { renderCart(limitMsg()); return; } mine.push(num); } else mine.splice(i, 1);");
  R("    if (all.length) cart[openId] = all;\n",
    "    var room = leftM() - (cartCount() - (cart[openId] || []).length);\n    all = all.slice(0, Math.max(0, room));\n    if (all.length) cart[openId] = all;\n    if (room < s.free) renderCart(limitMsg());\n");
  R("if (cartStanding < standingFree()) { cartStanding++; renderCart(); }",
    "if (cartStanding < standingFree()) { if (cartCount() >= leftM()) { renderCart(limitMsg()); return; } cartStanding++; renderCart(); }");
  R(`$("mt-buy").disabled = busy || !n;`, `$("mt-buy").disabled = busy || !n || n > leftM();\n    if (n > leftM()) set("mt-cart-msg", limitMsg());`);
  fs.writeFileSync("maturanti.js", s);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=8");
h = h.replace("Můžeš vybrat místa u více stolů, celé stoly i vstupenky na stání.", "Můžeš vybrat místa u více stolů, celé stoly i vstupenky na stání, dohromady nejvýš 18 lístků. Když lístky zbydou, budeme je doprodávat později.");
fs.writeFileSync("maturanti.html", h);
console.log("limit18:", s.indexOf("function leftM") !== -1, h.indexOf("nejvýš 18") !== -1, h.indexOf("maturanti.js?v=8") !== -1);
