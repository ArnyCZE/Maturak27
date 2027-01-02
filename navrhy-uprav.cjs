// Návrh anatomie: stejná logika jako současný web, jen bez emoji, s hledáním a správnými stavy tlačítek
const fs = require("fs"), D = "navrhy/anatomie/"; let s = fs.readFileSync(D + "puvodni-app3d.txt", "utf8"), bad = 0;
const r = (a, b) => { if (!s.includes(a)) { bad++; return console.log("ANATOMIE nenalezeno:", a.slice(0, 70)); } s = s.split(a).join(b); };
const ok = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', ser = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l5-5 4 4 7-8M15 7h5v5"/></svg>';
r("KOLO ${q.i + 1} / ${q.list.length}", "Otázka ${q.i + 1} z ${q.list.length}");
r("<span>✔ ${q.score}</span>", `<span title="Správně" aria-label="Správně \${q.score}">${ok}\${q.score}</span>`);
r("<span>🔥 ${q.streak}</span>", `<span title="Série bez chyby" aria-label="Série bez chyby \${q.streak}">${ser}\${q.streak}</span>`);
r("${pct >= 90 ? '🏆' : pct >= 70 ? '👍' : '💪'} ", ""); r("Bez jediné chyby! 🎉", "Bez jediné chyby."); r("(k.lay === 'k' ? '🦴 ' : '💪 ') + ", "");
r('<span class="good">Správně!</span>', `<span class="good">${ok} Správně.</span>`); r("Další ›", "Další"); r("Co svítí?", "Co na modelu svítí?");
r("Nahoře přepínáš kosti / svaly / hluboké svaly a vybíráš část těla – zkoušení se pak týká jen jí.", "Když vybereš část těla, zkoušení se bude týkat jen jí.");
r("Ťukl jsi na:", "Vybráno:"); r("V této části nic ke zkoušení není – zkus jinou část těla nebo vrstvu.", "V téhle části není co zkoušet. Vyber jinou část těla nebo vrstvu.");
r("${KINDS[i].cz} – <i>", "${KINDS[i].cz} <i>"); r("bez českého názvu – <a", "bez českého názvu, <a"); r('style="color:var(--acc)"', "");
r('<h3>Nastavení</h3>', '<h3>Nastavení</h3><p class="small" style="margin-top:8px">Statistiky se ukládají jen do tohohle zařízení. Model a 3D knihovna se stahují ze služby jsDelivr.</p>');
s += `
/* hledání a stavy pro čtečky */
const hl = $('#hl'), hlv = $('#hlv');
hl.addEventListener('input', () => {
  const q = fold(hl.value).trim(); hlv.replaceChildren(); if (q.length < 2) return;
  Object.values(KINDS).filter(k => !k.unknown && (fold(k.cz).includes(q) || fold(k.lat).includes(q))).sort((a, b) => fold(a.cz).indexOf(q) - fold(b.cz).indexOf(q)).slice(0, 5).forEach(k => {
    const li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('i'); b.type = 'button'; b.textContent = k.cz; i.textContent = k.lat; b.append(i); li.append(b); hlv.append(li);
    b.onclick = () => { S.region = 'all'; document.querySelectorAll('#chips button').forEach(x => x.classList.toggle('on', x.dataset.r === 'all')); if (S.layer !== k.lay) { S.layer = k.lay; applyLayer(false); } S.sel = k.key; S.selBone = null; S.marks = { [k.key]: 'sel' }; paint(); browsePanel(); focusKind(k.key); hl.value = ''; hlv.replaceChildren(); };
  });
});
const stav = () => { document.querySelectorAll('.seg button,.chips button,.tabs button').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on'))); $('#hledat').hidden = S.mode !== 'browse'; };
new MutationObserver(stav).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); stav();
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
`;
if (/[\u{1F300}-\u{1FAFF}✔⚙⤢]/u.test(s)) { bad++; console.log("ANATOMIE zbyva emoji"); }
fs.writeFileSync(D + "app3d.js", s); fs.writeFileSync("/tmp/a3.mjs", s);
const c = require("child_process"); const chk = (f) => { const q = c.spawnSync(process.execPath, ["--check", f], { encoding: "utf8" }); if (q.status) { bad++; console.log(q.stderr); } };
chk("/tmp/a3.mjs"); ["maturak", "hokej", "arnost"].forEach((d) => chk("navrhy/" + d + "/web.js")); console.log("NAVRHY uprava", bad ? "CHYBY " + bad : "OK"); if (bad) process.exitCode = 1;
