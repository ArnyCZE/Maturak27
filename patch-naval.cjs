// maturanti: při návalu (skript „vytížený“ / neodpovídá) rezervaci samo zkusí znovu, delší čekání na odpověď
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
if (s.indexOf("function holdRetry") === -1) {
  s = s.replace("done({ ok: false, error: OFFLINE }); }, 30000);", "done({ ok: false, error: OFFLINE }); }, 45000);");
  s = s.replace("  function who() {", `  /* rezervace při návalu: až 5 pokusů, mezi nimi náhodně 2–5 s (aby se lidé nepotkali znovu) */
  function holdRetry(params, n) {
    return api(params).then(function (res) {
      var busyErr = !res.ok && /vytížený|neodpovídá/.test(res.error || "");
      if (!busyErr || n >= 4) return res;
      $("mt-buy").textContent = "Hodně lidí najednou, zkouším znovu…";
      return new Promise(function (r) { setTimeout(r, 2000 + Math.random() * 3000); }).then(function () { return holdRetry(params, n + 1); });
    });
  }
  function who() {`);
  s = s.replace('api(withWho({ action: "mhold", items: items, standing: cartStanding })).then(', 'holdRetry(withWho({ action: "mhold", items: items, standing: cartStanding }), 0).then(');
  fs.writeFileSync("maturanti.js", s);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=6");
fs.writeFileSync("maturanti.html", h);
console.log("naval:", s.indexOf("holdRetry(withWho") !== -1, s.indexOf("45000") !== -1, h.indexOf("maturanti.js?v=6") !== -1);
