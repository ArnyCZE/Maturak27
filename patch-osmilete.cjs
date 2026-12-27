// Stránka pro osmileté maturanty (osmilete.html + osmilete.js) se GENERUJE z maturanti.html + maturanti.js.
// Rozdíly: vlastní seznam (skupina=osmilete), nejvýš 1 lístek na osobu, otevření řídí tabulka (H1), ?ukazka = zkouška bez zápisu.
const fs = require("fs"), vm = require("vm");
function uprav(src, d) { for (const [a, b] of d) { const n = src.split(a).length - 1; if (n !== 1) throw new Error("osmilete: " + n + "× " + a.slice(0, 90)); src = src.replace(a, () => b); } return src; }
function vyrizni(src, od, po, za) { const i = src.indexOf(od), j = src.indexOf(po, i); if (i < 0 || j < 0) throw new Error("osmilete výřez: " + od.slice(0, 60)); return src.slice(0, i) + za + src.slice(j); }

let j = fs.readFileSync("maturanti.js", "utf8").replace(/\r\n/g, "\n");
j = j.split('store("mt-me"').join('store("os-me"').split('store("mt-tokens"').join('store("os-tokens"');
j = uprav(j, [
  ["/* Rezervace vstupenek pro maturanty:", "/* VYGENEROVÁNO z maturanti.js (patch-osmilete.cjs), neupravovat ručně.\n   Rezervace vstupenek pro osmileté maturanty, každý 1 lístek:"],
  ['var MAXM = 18, mineHas = 0;', 'var MAXM = 1, mineHas = 0, openNow = false;\n  var DEMO = /[?&]ukazka/.test(location.search), demoOrders = [];'],
  ['function noLimit() { return !!me && me.t === "4.F" && ascii(me.p) === "NIMRICHTR" && /^ARNOST/.test(ascii(me.j)); }', 'function noLimit() { return false; }'],
  ['function limitMsg() { return "Jeden maturant si může zarezervovat nejvýš " + MAXM + " lístků" + (mineHas ? " (už máš " + mineHas + ")" : "") + ". Když lístky zbydou, budeme je doprodávat později."; }', 'function limitMsg() { return mineHas ? "Svůj lístek už máš, na osobu je jen jeden." : "Na osobu je jen 1 lístek."; }'],
  ['  function api(params) {\n', `  // ukázka: vymyšlená jména, nic se neposílá ani nezapisuje, obsazenost je skutečná
  function demo(p) {
    if (p.action === "maturanti") return { ok: true, skupina: "osmilete", open: true, max: 1, price: 450, hours: 72, classes: { "8.A": [{ p: "Ukázková", j: "Anna" }, { p: "Vzorový", j: "Petr" }], "8.B": [{ p: "Zkušební", j: "Eva" }] } };
    if (p.action === "mlist") return { ok: true, orders: demoOrders.filter(function (o) { return o.kdo === p.prijmeni; }) };
    if (p.action === "mrelease") { demoOrders = demoOrders.filter(function (o) { return o.vs !== p.vs; }); return { ok: true }; }
    if (p.action === "mhold") {
      var o = { kdo: p.prijmeni, vs: "UKÁZKA" + (demoOrders.length + 1), token: "x", amount: 450, status: "rezervace", standing: Number(p.standing) || 0, expiresAt: Date.now() + 72 * 36e5,
        items: String(p.items || "").split(";").filter(Boolean).map(function (x) { var k = x.split(":"); return { table: k[0], seats: k[1].split(",").map(Number) }; }) };
      demoOrders.push(o);
      return { ok: true, vs: o.vs, token: "x", amount: 450, expiresAt: o.expiresAt };
    }
    return null;
  }
  function api(params) {
    var u = DEMO ? demo(params) : null;
    if (u) return Promise.resolve(u);
`],
  ['api({ action: "maturanti" })', 'api({ action: "maturanti", skupina: "osmilete" })'],
  ['if (!res.classes) { set("mt-who-msg", "Rezervace pro maturanty se právě spouští – zkus to prosím za chvíli."); return; }', 'if (res.skupina !== "osmilete" || !res.classes || !Object.keys(res.classes).length) { set("mt-who-msg", "Prodej pro osmileté maturanty ještě není otevřený. Zkus to prosím později."); setTimeout(loadList, 60000); return; }\n      openNow = !!res.open;'],
  ['set("mt-who-msg", "Vyber svou třídu:");', 'set("mt-who-msg", openNow ? "Vyber svou třídu:" : "Prodej teď není otevřený. Kdo už má lístek zarezervovaný, najde ho po výběru jména.");'],
  ['$("mt-pick").hidden = !m;', '$("mt-pick").hidden = !m || !openNow;'],
  ['") · můžeš ještě " + leftM() + " z " + MAXM + " lístků";', '")" + (mineHas ? " · svůj lístek už máš" : openNow ? " · můžeš si koupit 1 lístek" : "");\n      $("mt-pick").hidden = !openNow || mineHas >= MAXM;'],
  ['if (i === -1) { if (cartCount() >= leftM()) { renderCart(limitMsg()); return; } mine.push(num); }', 'if (i === -1) { if (!leftM()) { renderCart(limitMsg()); return; } cart = {}; cartStanding = 0; mine = [num]; }'],
  ['if (cartStanding < standingFree()) { if (cartCount() >= leftM()) { renderCart(limitMsg()); return; } cartStanding++; renderCart(); }', 'if (cartStanding < standingFree()) { if (!leftM()) { renderCart(limitMsg()); return; } cart = {}; cartStanding = 1; renderFloor(currentFloor); renderCart(); }'],
  ['$("mt-t-all").hidden = s.free === 0 || mine.length === s.free;', '$("mt-t-all").hidden = true;   // jen 1 lístek na osobu'],
  ['"Klepni na volná (zlatá) místa. Volno "', '"Klepni na jedno volné (zlaté) místo. Volno "'],
  ['    var qrBox = $("mt-qr");\n    try {\n', '    var qrBox = $("mt-qr");\n    if (DEMO) qrBox.textContent = "UKÁZKA: tady bude QR kód";\n    else try {\n'],
]);
j = j.replace(/, org: \(function \(\) \{ try \{ return sessionStorage[^}]*\} catch \(e\) \{ return ""; \} \}\)\(\)/, "");
j = j.slice(0, j.indexOf("  /* ---------- start ---------- */")) + `  /* ---------- start ---------- */
  if (DEMO) {
    var d = document.createElement("p");
    d.className = "mt-card"; d.style.cssText = "text-align:center;font-weight:700";
    d.textContent = "UKÁZKA s vymyšlenými jmény. Nic se nerezervuje ani neplatí.";
    document.querySelector(".mt-main").prepend(d);
  }
  renderFloor(currentFloor); renderCart(""); loadList(); refresh();
  setInterval(function () { if (!document.hidden) refresh(); }, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { refresh(); loadOrders(); } });
})();
`;
new vm.Script(j);
if (/vstup-bl1083|mt-org|mt-closed|mt-countdown/.test(j)) throw new Error("osmilete: zbylo něco ze stránky maturantů");
fs.writeFileSync("osmilete.js", j);

let h = fs.readFileSync("maturanti.html", "utf8").replace(/\r\n/g, "\n");
h = vyrizni(h, "  <!-- odpočet do otevření -->", "  <!-- 1. kdo jsem -->", "");
h = uprav(h, [
  ["<title>Rezervace pro maturanty –", "<title>Lístky pro osmileté maturanty –"],
  ["<h1>Rezervace pro maturanty</h1>", "<h1>Lístky pro osmileté maturanty</h1>"],
  ["Tady si maturanti 4. F a 4. H rezervují vstupenky pro svou rodinu a známé.", "Maturanti osmiletých tříd si tady můžou koupit lístek na maturitní ples 4. F a 4. H. <b>Každý jeden, pro sebe.</b>"],
  ["Vyber místa</h2>", "Vyber si místo</h2>"],
  ["Klikni na stůl a vyber volná (zlatá) místa. Můžeš vybrat místa u více stolů, celé stoly i vstupenky na stání, dohromady nejvýš 18 lístků. Když lístky zbydou, budeme je doprodávat později.", "Klikni na stůl a vyber jedno volné (zlaté) místo, nebo si níž přidej vstupenku na stání. Na osobu je jen 1 lístek."],
  ["<h2>Tvoje rezervace</h2>", "<h2>Tvůj lístek</h2>"],
]);
h = h.replace(/maturanti\.js\?v=\d+/, "osmilete.js?v=1");
fs.writeFileSync("osmilete.html", h);
console.log("OSMILETE OK", j.length, h.length);
