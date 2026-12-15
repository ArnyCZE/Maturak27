// pokladna (index/app.js) přechází na stejný skript jako maturanti a admin (verze 14) – jedno počítadlo VS, stejné pojistky
const fs = require("fs");
const NEW = "https://script.google.com/macros/s/AKfycbx_mRX9pEQnjBsGhoSixQSNeqsP1DZN_UpGVdEns13SGnlv0s_MHdqSw14ZQyRUUn99/exec";
let c = fs.readFileSync("config.js", "utf8");
c = c.replace(/api: "https:\/\/script\.google\.com\/macros\/s\/[^"]+\/exec"/, 'api: "' + NEW + '"');
fs.writeFileSync("config.js", c);
let a = fs.readFileSync("app.js", "utf8");
a = a.replace('zkus to prosím znovu." }); }, 20000);', 'zkus to prosím znovu." }); }, 45000);');
// „vytížený“ = skript nic nezapsal → bezpečné zkusit znovu (až 5×, pauza 2–5 s)
if (a.indexOf("function cashierApi(params, n)") === -1) {
  a = a.replace(`  function cashierApi(params) {
    params.session = session;
    return api(params).then(function (res) {
      if (res.loggedOut) logout();
      return res;
    });
  }`, `  function cashierApi(params, n) {
    params.session = session;
    n = n || 0;
    return api(params).then(function (res) {
      if (res.loggedOut) logout();
      if (!res.ok && n < 4 && /vytížený/.test(res.error || "")) {
        return new Promise(function (r) { setTimeout(r, 2000 + Math.random() * 3000); }).then(function () { return cashierApi(params, n + 1); });
      }
      return res;
    });
  }`);
}
fs.writeFileSync("app.js", a);
const out = [];
fs.readdirSync(".").filter(f => /\.html$/.test(f)).forEach(f => {
  let h = fs.readFileSync(f, "utf8"), b = h;
  h = h.replace(/config\.js\?v=\d+/g, "config.js?v=24").replace(/app\.js\?v=\d+/g, "app.js?v=29");
  if (h !== b) { fs.writeFileSync(f, h); out.push(f); }
});
console.log("kasa: api nové", c.indexOf(NEW) !== -1, "| timeout 45s", a.indexOf("}, 45000);") !== -1, "| retry", a.indexOf("cashierApi(params, n + 1)") !== -1, "| html", out.join(","));
