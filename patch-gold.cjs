// konzole: limetková → ozdobná zlatá (barvy v konzole.html a skin.css) + zlaté ozdoby
const fs = require("fs");
const swap = s => s.replace(/#c5f25b/gi, "#d4af37").replace(/#d9ff7e/gi, "#f3d77a").replace(/197,\s*242,\s*91/g, "212,175,55").replace(/#141a06/gi, "#1a1306");
["konzole.html", "skin.css"].forEach(f => fs.writeFileSync(f, swap(fs.readFileSync(f, "utf8"))));
let c = fs.readFileSync("skin.css", "utf8");
if (c.indexOf("/* zlatá ozdobná */") === -1) {
  c = c.replace('@import url("https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap");',
    '@import url("https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Cinzel:wght@500;600;700&display=swap");');
  c += `
/* zlatá ozdobná */
:root { --goldgrad: linear-gradient(135deg, #8a6a1f 0%, #f6e27a 28%, #d4af37 50%, #fff1b8 68%, #b8860b 100%); }
.btn.primary, .chip.on, .side a.nav.on, .brand-mark, .kpi .pct, .tag { background: var(--goldgrad) !important; color: #1a1306 !important; border-color: #d4af37 !important; }
.btn.primary { box-shadow: 0 6px 20px rgba(212,175,55,.25), 0 0 0 1px rgba(255,241,184,.25) inset; }
.bar i { background: var(--goldgrad) !important; }
.panel, .kpi, .hcard, .card, .tile, .login-card, .side .promo { border-color: rgba(212,175,55,.18) !important; }
.panel::before, .card::before { content: ""; position: absolute; left: 18px; right: 18px; top: 0; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(246,226,122,.55), transparent); pointer-events: none; }
.panel, .card { position: relative; }
.head h1, .hero3d h2, .side .logo b, .brand, .login-card .brand {
  font-family: "Cinzel", serif; letter-spacing: .04em;
  background: var(--goldgrad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.hero3d h2 span { color: transparent; }
.side .promo { background: linear-gradient(160deg, rgba(212,175,55,.18), rgba(212,175,55,.03)); }
.side .promo .big { background: var(--goldgrad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.side .logo .brand-mark { box-shadow: 0 0 18px rgba(212,175,55,.35); }
.side .sep::after { content: " ✦"; color: rgba(212,175,55,.5); }
`;
  fs.writeFileSync("skin.css", c);
}
["konzole.html", "admin.html", "vydej.html"].forEach(f => {
  let h = fs.readFileSync(f, "utf8"); h = h.replace(/skin\.css\?v=\d+/, "skin.css?v=2"); fs.writeFileSync(f, h);
});
const k = fs.readFileSync("konzole.html", "utf8");
console.log("gold:", k.indexOf("c5f25b") === -1, c.indexOf("c5f25b") === -1, c.indexOf("/* zlatá ozdobná */") !== -1);
