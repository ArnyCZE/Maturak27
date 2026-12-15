// admin: rozložení pro široké monitory (ultrawide) – nahoře stav a čísla přes celou šířku,
// vlevo obsazenost sálů + velký plánek, vpravo seznam rezervací s vlastním posouváním
const fs = require("fs");
let c = fs.readFileSync("admin.css", "utf8");
if (c.indexOf("/* široký monitor */") === -1) {
  c += `
/* široký monitor */
@media (min-width: 1700px) {
  .topbar { padding: 14px 32px; }
  .wrap { max-width: 3400px; padding: 22px 32px; display: grid; gap: 18px;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); align-items: start; }
  .wrap > * { margin: 0 !important; }
  .wrap > .banner, .wrap > .health, .wrap > .kpis, .wrap > .foot { grid-column: 1 / -1; }
  .wrap > .health { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .wrap > .kpis { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .wrap > section.panel:nth-of-type(3) { grid-column: 1; grid-row: 3; }
  .wrap > section.panel:nth-of-type(4) { grid-column: 1; grid-row: 4; }
  .wrap > section.panel:nth-of-type(5) { grid-column: 2; grid-row: 3 / span 2; display: flex; flex-direction: column;
    height: calc(100vh - 300px); min-height: 640px; position: sticky; top: 76px; }
  .wrap > section.panel:nth-of-type(5) .table-wrap { flex: 1; overflow: auto; min-height: 0; }
  .orders thead th { position: sticky; top: 0; z-index: 2; background: var(--panel); }
  .halls { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .aplan { min-width: 0; }
  .kpi { padding: 18px 20px; }
  .kpi .v { font-size: 30px; }
  .hcard { padding: 16px 18px; }
  .panel { padding: 20px 22px; }
  .drawer { width: 560px; }
}
@media (min-width: 2600px) {
  html, body { font-size: 15px; }
  .wrap { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
  .kpi .v { font-size: 34px; }
}
`;
  fs.writeFileSync("admin.css", c);
}
let h = fs.readFileSync("admin.html", "utf8");
h = h.replace(/admin\.css\?v=\d+/, "admin.css?v=6");
fs.writeFileSync("admin.html", h);
const secs = (h.match(/<section[^>]*>/g) || []).join(" | ");
console.log("wide:", c.indexOf("/* široký monitor */") !== -1, h.indexOf("admin.css?v=6") !== -1, "| sekce:", secs);
