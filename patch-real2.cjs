// v20: doladění světel + čisté ovládání hry (jedna hlavní akce, čárové ikony, jedna zlatá, mřížka 8 px, pevná škála písma, jemné sklo)
const fs = require("fs");
let s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("OVLÁDÁNÍ v20")) { console.log("real2: uz hotovo"); return; }
function rep(a, b, all) { const n = s.split(a).length - 1; if (all ? !n : n !== 1) { bad++; console.log("REAL2 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } s = s.split(a).join(b); }

/* světla */
rep("danceL[2].intensity = 120; danceL[2].angle = 0.62;", "danceL[2].intensity = 62; danceL[2].angle = 0.66; danceL[2].position.set(X(606), 7.2, Z(374));");
rep("over ? 0.85 : 0.46;", "over ? 0.85 : 0.6;");
rep("pl(0xffb070, 16, 13, X(520), 5.8, Z(372)); }", "pl(0xffb070, 16, 13, X(520), 5.8, Z(372)); pl(0xffc48c, 9, 13, X(560), 2.5, Z(437)); pl(0xffc48c, 9, 13, X(668), 2.5, Z(437)); }");
rep('dust = halo(l, 0.05, 0xffdcae, 0.5, inside);', 'dust = halo(l, 0.04, 0xffdcae, 0.26, inside);');
rep("inst(lamp, lampM, lamps, { recv: false, to: inside });", `for (let i = 0; i < 9; i++) lamps.push({ x: X(520 + i * 27), y: G0 - 0.02, z: Z(430) }); [[506, 340], [506, 385], [742, 340], [742, 385]].forEach((q) => lamps.push({ x: X(q[0]), y: G0 - 0.02, z: Z(q[1]) }));      // svítidla i pod galerií
inst(lamp, lampM, lamps, { recv: false, to: inside });`);

/* ikony: jednoduché čáry */
rep("/* ---------- panel ---------- */", String.raw`/* ---------- OVLÁDÁNÍ v20 ---------- */
const IC = (() => { const i = (d) => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; return {
  eye: i('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'), user: i('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c.8-4 3.8-6 7.500-6s6.700 2 7.500 6"/>'),
  map: i('<path d="M3.500 6.500 9 4l6 2.500L20.500 4v13.500L15 20l-6-2.500L3.500 20Z"/><path d="M9 4v13.500M15 6.500V20"/>'), star: i('<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8Z"/>'),
  note: i('<path d="M9 18V5.500l10.500-2V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17" cy="16" r="2.500"/>'), mute: i('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM16 9.500l5 5M21 9.500l-5 5"/>'), people: i('<circle cx="9" cy="8.500" r="3.200"/><path d="M2.800 19.500c.6-3.500 3-5.200 6.200-5.200s5.600 1.700 6.200 5.200M15.500 5.700a3.200 3.200 0 0 1 0 5.600M18 14.800c1.800.8 2.900 2.400 3.200 4.700"/>'),
  left: i('<path d="m14.500 5.500-6.500 6.500 6.500 6.500"/>'), right: i('<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>'), drop: i('<path d="M12 3.500s6 6.300 6 10.700a6 6 0 0 1-12 0C6 9.800 12 3.500 12 3.500Z"/>') }; })();
const tool = (a, ic, t) => '<button class="tool" data-a="' + a + '">' + IC[ic] + "<span>" + t + "</span></button>";

/* ---------- panel ---------- */`);
rep(`"Chodíš klávesami W A S D nebo šipkami, tažením myši se rozhlížíš. Shift = běh, V = pohled, C = postava, E = sednout.") + '</p><div class="rowb" style="margin-top:10px">' +`,
  `"<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> chůze, <kbd>Shift</kbd> běh, myší se rozhlížíš") + '</p><div class="rowb acts1">' +`);
rep(`'<button class="btn" data-a="view">' + (tpv ? "Pohled z očí" : "Pohled zezadu") + '</button><button class="btn" data-a="ava">Postava</button><button class="btn" data-a="plan">Plánek</button><button class="btn" data-a="show">Večer maturanta</button></div>';`,
  `'</div><div class="tools">' + tool("view", "eye", tpv ? "Z očí" : "Zezadu") + tool("ava", "user", "Postava") + tool("plan", "map", "Plánek") + tool("show", "star", "Večer") + "</div>";`);
rep(`aria-label="Předchozí místo">◀</button>`, `aria-label="Předchozí místo">' + IC.left + '</button>`);
rep(`aria-label="Další místo">▶</button>`, `aria-label="Další místo">' + IC.right + '</button>`);
rep('$("bSound").textContent = "♪ " + SONGS[AU.song];', '$("bSound").innerHTML = (AU.song === 2 ? IC.mute : IC.note) + "<span>" + SONGS[AU.song] + "</span>";');
rep("songLabel(); $(\"bSound\").addEventListener", "$(\"bPeople\").innerHTML = IC.people + \"<span>Hosté</span>\"; songLabel(); $(\"bSound\").addEventListener");
/* jedna zlatá místo růžové, neutrální mapa */
rep("0xff4f9a", "0xe8c272", true); rep('"#ff4f9a"', '"#e8c272"');
rep('f[4] < -1 ? "#3a3346" : "#4b4560"', 'f[4] < -1 ? "#2b2926" : "#3b3834"'); rep('r(STAIR, "#6a6180")', 'r(STAIR, "#57524b")'); rep('"#8b81a8"', '"#6b655c"'); rep('"#d8d2ea"', '"#8f897f"'); rep('"#1d1a26"', '"#171513"'); rep('"#8c2440"', '"#57524b"'); rep('"#e0523a"', '"#b9a27a"'); rep('"#a8683a"', '"#8a5d38"');
rep('mg.fillStyle = "#17131f"', 'mg.fillStyle = "#151311"'); rep('mg.strokeStyle = "#17131f"', 'mg.strokeStyle = "#151311"'); rep('"#9fd0ff"', '"#a9a39a"');
rep('["#ff7fb0", "#ffcf6b", "#7fc4ff", "#8fe3a8"][n.k]', '"#f3ead6"');

if (bad) { console.log("REAL2: nic nezapsano", bad); process.exitCode = 1; return; }
fs.writeFileSync("pohled.mjs", s);

let h = fs.readFileSync("hra.html", "utf8");
h = h.replace("</style>", `
  /* OVLÁDÁNÍ v20: mřížka 8 px; písmo 12 / 14 / 16 / 24; jedna zlatá */
  :root { --gold:#e8c272; --ink:#f5f2ec; --mut:#b9b4ab; --card:rgba(18,17,15,.66); --line:rgba(255,255,255,.12); }
  body { font-size:14px; line-height:20px; }
  .ic { width:20px; height:20px; flex:none; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }
  #card, #top .btn, #top select { background:var(--card); border:1px solid var(--line); -webkit-backdrop-filter:blur(20px) saturate(1.3); backdrop-filter:blur(20px) saturate(1.3); }
  #top { padding:16px 24px 32px; gap:8px; background:linear-gradient(rgba(6,5,3,.55), transparent); }
  #top h1 { font-size:16px; line-height:24px; color:var(--ink); }
  #top .btn, #top select { min-height:40px; padding:0 16px; border-radius:12px; display:flex; align-items:center; gap:8px; color:var(--ink); }
  #top .btn.on { background:var(--card); border-color:var(--line); } #top .btn:not(.on) { color:var(--mut); } #top .btn:not(.on) .ic { opacity:.6; }
  #card { left:24px; bottom:24px; width:320px; max-width:calc(100vw - 48px); padding:24px; border-radius:20px; }
  .free #card { right:24px; }
  #card h2 { font-size:24px; line-height:32px; color:var(--ink); } #card p { margin-top:8px; font-size:14px; line-height:20px; color:var(--mut); }
  .btn { min-height:48px; padding:0 16px; border-radius:12px; border-color:var(--line); background:rgba(255,255,255,.06); font-size:14px; font-weight:600; }
  .btn:hover { border-color:rgba(255,255,255,.3); } .btn.main { background:var(--gold); border-color:var(--gold); color:#1a1408; }
  .rowb { gap:8px; } .rowb .btn { display:flex; align-items:center; justify-content:center; } .acts1 { margin-top:16px; } .acts1:empty { display:none; }
  .tools { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:16px -8px -8px; }
  .tool { background:none; border:0; border-radius:12px; padding:8px 0; display:grid; justify-items:center; gap:4px; font-size:12px; line-height:16px; font-weight:500; color:var(--mut); min-height:48px; }
  .tool:hover { background:rgba(255,255,255,.07); color:var(--ink); }
  kbd { display:inline-block; font:600 12px/18px Montserrat, system-ui, sans-serif; color:var(--ink); border:1px solid var(--line); border-radius:4px; padding:0 5px; margin-right:2px; }
  .seats { gap:8px; margin:16px 0; } .seats button { border-color:var(--line); background:rgba(255,255,255,.08); } .seats button.cur { background:var(--gold); } .seats button.full { background:none; opacity:.5; }
  .see { margin:16px 0; gap:8px; } .see li { padding-bottom:8px; } .ok, .mid, .no { color:var(--ink); } .mid { color:var(--mut); } .no { color:#e59a86; }
  #grade { background:radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.38)); }
  #hud { left:24px; bottom:24px; } #mini { width:160px; height:160px; border:1px solid rgba(255,255,255,.28); }
  #mis { left:176px; bottom:8px; font-size:16px; line-height:24px; font-weight:600; } #mis small { color:var(--gold); font-size:12px; line-height:16px; }
  #zone { right:24px; top:80px; font:600 24px/32px Cinzel, Georgia, serif; text-shadow:0 1px 12px rgba(0,0,0,.7); }
  #ban { padding:24px 16px; background:linear-gradient(90deg, transparent, rgba(12,11,9,.8) 25%, rgba(12,11,9,.8) 75%, transparent); } #ban b { font-size:40px; line-height:48px; color:var(--ink); } #ban span { font-size:16px; line-height:24px; font-weight:500; color:var(--mut); }
  #joy { background:var(--card); border-color:var(--line); } #joy i { background:rgba(255,255,255,.85); }
  #ryt .rk button { border-color:var(--line); background:var(--card); } #rytT { font-size:24px; color:var(--ink); }
  @media (max-width:700px) {
    #top { padding:8px 8px 24px; } #top .btn { padding:0 12px; } #top .btn span { display:none; } #top select { flex:1; max-width:none; } .free #top select { display:none; } .free #top { justify-content:flex-end; }
    #card, .free #card { left:8px; right:8px; bottom:8px; width:auto; max-width:none; padding:16px; border-radius:20px; } #card h2 { font-size:20px; line-height:24px; } #card p { margin-top:4px; }
    .tools { margin:8px -8px -8px; } .acts1 { margin-top:8px; }
    #hud { left:8px; top:8px; bottom:auto; } #mini { width:112px; height:112px; } #mis { left:120px; top:8px; bottom:auto; width:136px; font-size:14px; line-height:20px; } #zone { top:128px; right:16px; font-size:20px; }
    #ban b { font-size:28px; line-height:32px; } #ban span { font-size:14px; }
  }
</style>`).replace('id="bSound" title="Přepnout hudbu nebo vypnout zvuk">♪ Valčík<', 'id="bSound" title="Přepnout hudbu nebo vypnout zvuk">Valčík<').replace(/>Plný sál</, ">Hosté<");
h = h.replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=20"); fs.writeFileSync("hra.html", h);
fs.writeFileSync("vyber.html", fs.readFileSync("vyber.html", "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=20"));
console.log("REAL2 v20 OK", (h.match(/OVLÁDÁNÍ v20/g) || []).length);
