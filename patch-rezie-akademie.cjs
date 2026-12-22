// 1) akademie.html: aktuální program (foto 21.12.), aerobik I. 3.A, II. 7.B
// 2) rezie.html se generuje z akademie.html: stejná grafika + scény zvukovky / celý program /
//    moderátoři / přestávka / technická pauza + klikací lišta a seznam pro notebook
const fs = require("fs");
let a = fs.readFileSync("akademie.html", "utf8");

const ACTS = `var ACTS = [
  ["09:05", "Vítěz aerobiku I.",            "",                           "3.A",  "🤸"],
  ["09:09", "Vítěz aerobiku II.",           "",                           "7.B",  "🏅"],
  ["09:13", "Divadlo se zpěvem",            "Filip Müller a spol.",       "6.B",  "🎭"],
  ["09:22", "Tanec a zpívání",              "Vojtěch Mandys a spol.",     "2.B",  "💃"],
  ["09:28", "Zpěv sólo",                    "Elizabeth Escobar",          "4.F",  "🎤"],
  ["09:32", "Zpěv celé třídy",              "Štěpán Koupil a spol.",      "4.B",  "🎶"],
  ["09:36", "Kytara: Blackbird a Horizons", "Filip Müller",               "6.B",  "🎸"],
  ["09:40", "Vánoční písničky",             "Ema Kremlová a spol.",       "3.B",  "🎄"],
  ["09:45", "Vánoční písničky",             "Markéta Zitková a sestra",   "4.B",  "🔔"],
  ["09:49", "Evil laugh contest",           "Hugo Lejsek",                "8.B",  "😈"],
  ["10:00", "Píseň a nástroje",             "Sofie Leonets a spol.",      "2.A",  "🥁"],
  ["10:05", "Sborový zpěv",                 "Jakub Dostál a spol.",       "3.H",  "🎼"],
  ["10:09", "Country: Cotton Eye Joe",      "Pavla Pokorná a spol.",      "5.AB", "🤠"],
  ["10:14", "Taneční vystoupení učitelů",   "Zuzana Burianová a kolegové","",     "⭐"]
];`;
const ok1 = /var ACTS = \[[\s\S]*?\n\];/.test(a);
a = a.replace(/var ACTS = \[[\s\S]*?\n\];/, ACTS);
a = a.replace(/var END = "[0-9:]+";/, 'var END = "10:19";');
if (!a.includes('var END_IDX=add("end",')) a = a.replace('add("end",', 'var END_IDX=add("end",');
a = a.replace("if(now>=at(END))return scenes.length-1;", "if(now>=at(END))return END_IDX;");
fs.writeFileSync("akademie.html", a);

// ---------- režie ----------
let r = a;
r = r.replace("<title>Vánoční akademie 2026 – LED</title>", "<title>Vánoční akademie 2026 – režie</title>");
r = r.replace("var cur=-1, auto=true,", "var cur=-1, auto=false,");

const CSS = `
  /* režie: seznamy + ovládání */
  #mode { display:none !important; }
  .plist { position:relative; z-index:1; width:1500px; text-align:left; background:linear-gradient(90deg,rgba(6,14,36,.94),rgba(14,28,64,.9));
    border-left:14px solid var(--gold); border-right:6px solid var(--red); padding:14px 46px; box-shadow:0 14px 40px rgba(0,0,0,.55); }
  .pl { display:grid; grid-template-columns:230px 1fr; gap:30px; font-size:29px; line-height:38px; border-bottom:1px solid rgba(255,255,255,.08); }
  .pl:last-child { border-bottom:0; }
  .pl b { font-family:'Might',sans-serif; font-weight:400; color:var(--gold); text-align:right; letter-spacing:.04em; }
  .pl i { font-style:normal; color:#aab4d0; }
  .pl.x span { color:var(--gold2); text-transform:uppercase; letter-spacing:.06em; }
  .plist.big .pl { font-size:38px; line-height:54px; }
  body.ui { cursor:default; }
  #rbar { position:fixed; left:0; right:0; bottom:0; z-index:30; display:flex; flex-wrap:wrap; gap:8px; justify-content:center; padding:12px;
    background:rgba(2,5,13,.92); border-top:4px solid #f2c94c; font-family:'Coolvetica','Segoe UI',Arial,sans-serif; transition:transform .3s, opacity .3s; }
  body:not(.ui) #rbar { transform:translateY(120%); opacity:0; }
  #rbar button { font:inherit; font-size:17px; letter-spacing:.02em; color:#fff; background:#0e1c40; border:1px solid #2a3c6e; border-radius:8px; padding:11px 15px; cursor:pointer; }
  #rbar button:hover { border-color:#f2c94c; }
  #rbar .go { background:#c8102e; border-color:#e0283f; min-width:140px; font-size:20px; }
  #rbar .warn { background:#3a2a06; border-color:#8a6a1a; }
  #rlist { position:fixed; inset:0; z-index:40; display:none; overflow:auto; padding:30px 6vw; background:rgba(2,5,13,.96); color:#fff; cursor:default;
    font-family:'Coolvetica','Segoe UI',Arial,sans-serif; }
  #rlist.on { display:block; }
  #rlist h2 { font-family:'Might',sans-serif; font-weight:400; color:#f2c94c; font-size:40px; letter-spacing:.06em; margin-bottom:16px; }
  #rlist .x { position:fixed; top:20px; right:4vw; font-size:40px; background:none; border:0; color:#aaa; cursor:pointer; }
  .rr { display:grid; grid-template-columns:110px 1fr; gap:16px; align-items:center; padding:11px 14px; margin-bottom:7px; border-radius:8px;
    background:#0b1736; border:1px solid #1f2f5c; cursor:pointer; }
  .rr:hover { border-color:#f2c94c; }
  .rr.cur { background:#4a0d18; border-color:#e0283f; }
  .rr b { font-family:'Might',sans-serif; font-weight:400; color:#f2c94c; font-size:24px; }
  .rr span { font-size:21px; }
  .rr i { font-style:normal; color:#9aa6c4; font-size:16px; display:block; }
`;
r = r.replace("</style>\n</head>", CSS + "</style>\n</head>");

const UI = `
<div id="rbar">
  <button data-go="prev">◀ Předchozí</button>
  <button class="go" data-go="next">DALŠÍ ▶</button>
  <button data-go="list">Seznam scén</button>
  <button data-go="intro">Odpočet</button>
  <button data-go="prog">Celý program</button>
  <button data-go="sound">Zvukové zkoušky</button>
  <button data-go="mod">Moderátoři</button>
  <button class="warn" data-go="pauza">Přestávka</button>
  <button class="warn" data-go="tech">Technická pauza</button>
  <button data-go="end">Závěr</button>
  <button data-go="fs">Celá obrazovka</button>
</div>
<div id="rlist"><button class="x" data-go="close">×</button><h2>VYBER, CO JDE NA OBRAZOVKU</h2><div id="rrows"></div></div>
`;
r = r.replace("<script>\n/* ---------- PROGRAM", UI + "<script>\n/* ---------- PROGRAM");

const EXTRA = `
/* ---------- režie: scény navíc ---------- */
var SOUND = [["7:00","Sofie Leonets · zpěv a nástroje"],["7:10","Jakub Dostál · sborový zpěv"],["7:20","Markéta Zitková · sestry"],
  ["7:30","Filip Müller · kytara"],["7:40","Filip Müller · divadlo se zpěvem"],["7:50","Zuzana Burianová · taneční vystoupení"],
  ["8:00","Vojtěch Mandys · tanec a zpívání"],["8:10","Ema Kremlová · vánoční písničky"],["8:20","Štěpán Koupil · zpěv"],["8:30","Elizabeth Escobar · zpěv"]];
function hm(t){return t.replace(/^0/,"");}
function plRow(t,s,x){return '<div class="pl'+(x?' x':'')+'"><b>'+t+'</b><span>'+s+'</span></div>';}
var progRows = plRow("7:00–8:30","Zvukové zkoušky",1)+plRow("9:00","Zahájení akademie",1)+
  ACTS.map(function(x){var w=[x[2],x[3]].filter(Boolean).join(", ");return plRow(hm(x[0]),esc(x[1])+(w?' <i>· '+esc(w)+'</i>':''));}).join("")+
  plRow(hm(END),"Konec akademie",1);
var SOUND_IDX = add("sound", big("ZVUKOVKY")+gold("Zvukové zkoušky","a1")+'<div class="row a2"><div class="plist big">'+SOUND.map(function(s){return plRow(s[0],esc(s[1]));}).join("")+'</div></div>');
var PROG_IDX = add("prog", big("PROGRAM")+gold("Program akademie","a1")+'<div class="row a2"><div class="plist">'+progRows+'</div></div>');
var MOD_IDX = add("mod", big("MODERÁTOŘI")+'<div class="ic a0">🎙️</div>'+gold("Na pódiu","a1")+title("Moderátoři","a2"));
var PAUZA_IDX = add("pauza", big("PŘESTÁVKA")+'<div class="ic a0">☕</div>'+title("Přestávka","a2")+'<div class="row a3"><div class="plate p-red"><span>Za chvíli pokračujeme</span></div></div>');
var TECH_IDX = add("tech", big("PAUZA")+'<div class="ic a0">🔧</div>'+title("Technická pauza","a2")+'<div class="row a3"><div class="plate p-red"><span>Pracujeme na tom, děkujeme za strpení</span></div></div>');

/* ---------- přepínání`;
r = r.replace("\n/* ---------- přepínání", EXTRA);

const CTRL = `
/* ---------- režie: ovládání z notebooku ---------- */
(function(){
  var st = document.getElementById("start"); if (st) st.remove();
  var SEQ = [0, 1].concat(ACTS.map(function(x){ return x.idx; })).concat([END_IDX]);
  var lastSeq = 0, orig = show;
  show = function(i){ orig(i); var p = SEQ.indexOf(i); if (p >= 0) lastSeq = p; else { for (var k = 0; k < ACTS.length; k++) if (ACTS[k].gapIdx === i) lastSeq = SEQ.indexOf(ACTS[k].idx); } markRows(i); };
  function next(){ auto = false; show(SEQ[Math.min(SEQ.length - 1, SEQ.indexOf(cur) >= 0 ? lastSeq + 1 : lastSeq + 1)]); }
  function prev(){ auto = false; var p = SEQ.indexOf(cur) >= 0 ? lastSeq - 1 : lastSeq; show(SEQ[Math.max(0, p)]); }
  function toggleFs(){ try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} }
  var ITEMS = [["—", "Úvod a odpočet", "Začínáme za…", 0], ["9:00", "Vítejte", "zahájení", 1], ["7–8", "Zvukové zkoušky", "rozpis", SOUND_IDX], ["▦", "Celý program", "všechna vystoupení", PROG_IDX]]
    .concat(ACTS.map(function(x, i){ return [hm(x[0]), (i + 1) + ". " + x[1], [x[2], x[3]].filter(Boolean).join(", "), x.idx]; }))
    .concat([["🎙", "Moderátoři", "", MOD_IDX], ["☕", "Přestávka", "", PAUZA_IDX], ["🔧", "Technická pauza", "", TECH_IDX], ["★", "Závěr", "Děkujeme, Veselé Vánoce", END_IDX]]);
  var rows = document.getElementById("rrows");
  rows.innerHTML = ITEMS.map(function(it){ return '<div class="rr" data-s="' + it[3] + '"><b>' + it[0] + '</b><span>' + esc(it[1]) + (it[2] ? '<i>' + esc(it[2]) + '</i>' : '') + '</span></div>'; }).join("");
  function markRows(i){ var l = rows.children; for (var k = 0; k < l.length; k++) l[k].classList.toggle("cur", +l[k].getAttribute("data-s") === i); }
  var list = document.getElementById("rlist");
  var MAP = { intro: 0, prog: PROG_IDX, sound: SOUND_IDX, mod: MOD_IDX, pauza: PAUZA_IDX, tech: TECH_IDX, end: END_IDX };
  function act(g){
    if (g === "next") next(); else if (g === "prev") prev();
    else if (g === "list") list.classList.add("on"); else if (g === "close") list.classList.remove("on");
    else if (g === "fs") toggleFs();
    else if (g in MAP) { auto = false; show(MAP[g]); }
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest("[data-go]"); if (b) { act(b.getAttribute("data-go")); return; }
    var rr = e.target.closest(".rr"); if (rr) { auto = false; show(+rr.getAttribute("data-s")); list.classList.remove("on"); return; }
    if (e.target.closest("#rbar") || e.target.closest("#rlist")) return;
    if (!document.fullscreenElement) toggleFs();
  });
  window.addEventListener("keydown", function(e){
    var k = e.key, done = true;
    if (k === " " || k === "ArrowRight" || k === "PageDown") next();
    else if (k === "ArrowLeft" || k === "PageUp") prev();
    else if (k === "End") { auto = false; show(END_IDX); }
    else if (k === "l" || k === "L") list.classList.toggle("on");
    else if (k === "Escape") list.classList.remove("on");
    else if (k === "a" || k === "A") {}
    else done = false;
    if (done) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  var hideT; function ui(){ document.body.classList.add("ui"); clearTimeout(hideT); hideT = setTimeout(function(){ document.body.classList.remove("ui"); }, 3500); }
  ["mousemove", "mousedown", "touchstart"].forEach(function(ev){ document.addEventListener(ev, ui); });
  ui();
  show(0);
})();
`;
r = r.replace("tick(); setInterval(tick,1000);\n</script>", "tick(); setInterval(tick,1000);\n" + CTRL + "</script>");

fs.writeFileSync("rezie.html", r);
console.log("rezie-akademie:", ok1, a.includes('"7.B"'), a.includes('var END = "10:19"'), r.includes("SOUND_IDX = add"), r.includes('id="rbar"'), r.includes("režie: ovládání"), r.includes("auto=false"), r.includes("#rbar {"));
