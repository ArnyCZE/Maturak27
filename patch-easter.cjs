// maturanti: easter egg pro organizátory – od 19:00 klepnout 5× na odpočet → heslo → rezervace se otevřou dřív
// heslo je na stránce jen jako otisk (SHA-256 z „lukas zeman“ bez diakritiky a velkých písmen)
const fs = require("fs");
const crypto = require("crypto");
const HASH = crypto.createHash("sha256").update("lukas zeman").digest("hex");
const ORG = "2026-12-15T19:00:00+01:00";
let h = fs.readFileSync("maturanti.html", "utf8");
if (h.indexOf('id="mt-org"') === -1) {
  h = h.replace(`    <p class="mt-msg">Stránku nech otevřenou, ve 20:00`, `    <form class="mt-org" id="mt-org" hidden>
      <p class="mt-kicker">🔑 Vstup pro organizátory</p>
      <input id="mt-org-pass" type="password" placeholder="Heslo" autocomplete="off">
      <button class="pill" type="submit">Vstoupit</button>
      <p class="mt-msg" id="mt-org-msg"></p>
    </form>
    <p class="mt-msg">Stránku nech otevřenou, ve 20:00`);
}
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=9").replace(/maturanti\.css\?v=\d+/, "maturanti.css?v=4");
fs.writeFileSync("maturanti.html", h);

let s = fs.readFileSync("maturanti.js", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 50)); s = s.replace(a, b); };
if (s.indexOf("ORG_AT") === -1) {
  R("  function startApp() {", "  var started = false;\n  function startApp() {\n    if (started) return; started = true;");
  R("      var left = OPEN_AT - Date.now();", "      if (started) return;\n      var left = OPEN_AT - Date.now();");
  R("  } else startApp();", `  } else startApp();

  /* easter egg: organizátoři od 19:00 – 5× klepnout na odpočet, pak heslo */
  var ORG_AT = new Date("${ORG}").getTime(), ORG_HASH = "${HASH}", taps = [];
  function orgKey(v) { return String(v || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/\\s+/g, " ").trim(); }
  function sha(v) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  try { if (sessionStorage.getItem("mt-org") === ORG_HASH && Date.now() >= ORG_AT) startApp(); } catch (e) {}
  document.querySelector("#mt-countdown .cd").addEventListener("click", function () {
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 4000; }); taps.push(now);
    if (taps.length < 5) return;
    taps = [];
    if (now < ORG_AT) return;            // před 19:00 se nic nestane
    $("mt-org").hidden = false; $("mt-org-pass").focus();
  });
  $("mt-org").addEventListener("submit", function (e) {
    e.preventDefault();
    sha(orgKey($("mt-org-pass").value)).then(function (hx) {
      if (hx !== ORG_HASH) { set("mt-org-msg", "Špatné heslo."); return; }
      try { sessionStorage.setItem("mt-org", ORG_HASH); } catch (e2) {}
      startApp();
    });
  });`);
  fs.writeFileSync("maturanti.js", s);
}
let c = fs.readFileSync("maturanti.css", "utf8");
if (c.indexOf(".mt-org") === -1) {
  c += `
.mt-countdown .cd{cursor:default;user-select:none;-webkit-tap-highlight-color:transparent}
.mt-org{display:flex;flex-direction:column;align-items:center;gap:10px;margin:10px auto 18px;max-width:280px}
.mt-org input{width:100%;font:inherit;padding:.65rem .8rem;border-radius:10px;border:1px solid rgba(212,175,55,.5);background:#000;color:#fff;text-align:center}
`;
  fs.writeFileSync("maturanti.css", c);
}
console.log("easter:", h.indexOf('id="mt-org"') !== -1, s.indexOf("ORG_HASH") !== -1, s.indexOf("lukas") === -1 && h.indexOf("Zeman") === -1, h.indexOf("maturanti.js?v=9") !== -1);
