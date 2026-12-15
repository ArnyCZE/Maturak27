// maturanti: rezervace se otevírají 15. 12. 2026 ve 20:00 – do té doby odpočet, pak se samo otevře
const fs = require("fs");
const OPEN = "2026-12-15T20:00:00+01:00";
let h = fs.readFileSync("maturanti.html", "utf8");
if (h.indexOf('id="mt-countdown"') === -1) {
  h = h.replace('<main class="wrap mt-main">', `<main class="wrap mt-main">

  <!-- odpočet do otevření -->
  <section class="mt-card mt-countdown" id="mt-countdown" hidden>
    <p class="mt-kicker">Rezervace se otevírají</p>
    <h2>dnes 15. 12. ve 20:00</h2>
    <div class="cd" aria-live="polite">
      <div><b id="cd-h">00</b><small>hodin</small></div>
      <div><b id="cd-m">00</b><small>minut</small></div>
      <div><b id="cd-s">00</b><small>sekund</small></div>
    </div>
    <p class="mt-msg">Stránku nech otevřenou, ve 20:00 se rezervace otevřou samy, nemusíš nic obnovovat.</p>
  </section>
`);
}
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=7").replace(/maturanti\.css\?v=\d+/, "maturanti.css?v=3");
fs.writeFileSync("maturanti.html", h);

let s = fs.readFileSync("maturanti.js", "utf8");
if (s.indexOf("OPEN_AT") === -1) {
  s = s.replace("  renderFloor(currentFloor);\n  renderCart(\"\");\n  loadList();\n  refresh();",
`  var OPEN_AT = new Date("${OPEN}").getTime();
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function startApp() {
    $("mt-countdown").hidden = true; $("mt-who").hidden = false;
    renderFloor(currentFloor); renderCart(""); loadList(); refresh();
  }
  if (Date.now() < OPEN_AT && !/[?&]test/.test(location.search)) {
    $("mt-who").hidden = true; $("mt-countdown").hidden = false;
    (function tick() {
      var left = OPEN_AT - Date.now();
      if (left <= 0) { startApp(); return; }
      var t = Math.floor(left / 1000);
      $("cd-h").textContent = pad2(Math.floor(t / 3600)); $("cd-m").textContent = pad2(Math.floor(t / 60) % 60); $("cd-s").textContent = pad2(t % 60);
      setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    })();
  } else startApp();`);
  fs.writeFileSync("maturanti.js", s);
}
let c = fs.readFileSync("maturanti.css", "utf8");
if (c.indexOf(".mt-countdown") === -1) {
  c += `
.mt-countdown{text-align:center}
.mt-countdown h2{justify-content:center}
.mt-countdown .cd{display:flex;justify-content:center;gap:14px;margin:18px 0}
.mt-countdown .cd div{min-width:84px;padding:14px 8px;border:1px solid rgba(212,175,55,.45);border-radius:12px;background:rgba(212,175,55,.07)}
.mt-countdown .cd b{display:block;font-family:Cinzel,serif;font-size:2.4rem;line-height:1;color:#f4cf63;font-variant-numeric:tabular-nums}
.mt-countdown .cd small{display:block;margin-top:6px;font-size:.75rem;letter-spacing:.12em;text-transform:uppercase;opacity:.75}
@media (max-width:480px){.mt-countdown .cd{gap:8px}.mt-countdown .cd div{min-width:70px}.mt-countdown .cd b{font-size:1.9rem}}
`;
  fs.writeFileSync("maturanti.css", c);
}
console.log("odpočet:", h.indexOf('id="mt-countdown"') !== -1, s.indexOf("OPEN_AT") !== -1, s.indexOf("} else startApp();") !== -1, h.indexOf("maturanti.js?v=7") !== -1);
