// zátěžový test živého skriptu: 60 lidí najednou + souboj o stejné místo
const fs = require("fs");
fs.writeFileSync("probe-out.txt", "start " + new Date().toISOString() + "\n");
const _l = console.log; console.log = (...a) => { _l(...a); fs.appendFileSync("probe-out.txt", a.join(" ") + "\n"); };
const API = "https://script.google.com/macros/s/AKfycbx_mRX9pEQnjBsGhoSixQSNeqsP1DZN_UpGVdEns13SGnlv0s_MHdqSw14ZQyRUUn99/exec";
let seq = 0;
async function call(params) {
  const cb = "cb" + (++seq);
  const q = Object.entries(params).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
  const t0 = Date.now();
  try {
    const r = await fetch(API + "?" + q + "&callback=" + cb, { redirect: "follow", signal: AbortSignal.timeout(30000) });
    const txt = await r.text();
    const m = txt.match(/^cb\d+\(([\s\S]*)\)$/);
    if (!m) return { ok: false, error: "HTTP " + r.status + " " + txt.slice(0, 80).replace(/\s+/g, " "), ms: Date.now() - t0 };
    const d = JSON.parse(m[1]); d.ms = Date.now() - t0; return d;
  } catch (e) { return { ok: false, error: "síť: " + e.message + " " + (e.cause && e.cause.code || ""), ms: Date.now() - t0 }; }
}
function stats(name, res) {
  const ok = res.filter(r => r.ok).length, ms = res.map(r => r.ms).sort((a, b) => a - b);
  const errs = {}; res.filter(r => !r.ok).forEach(r => { const k = String(r.error).slice(0, 70); errs[k] = (errs[k] || 0) + 1; });
  console.log("PROBE " + name + ": ok " + ok + "/" + res.length + " · medián " + ms[ms.length >> 1] + " ms · max " + ms[ms.length - 1] + " ms · chyby " + JSON.stringify(errs));
}
(async () => {
  const info = await call({}); console.log("PROBE verze:", info.info || info.error);
  if (!info.ok) return;
  stats("60× seznam maturantů", await Promise.all(Array.from({ length: 60 }, () => call({ action: "maturanti" }))));
  stats("60× obsazenost", await Promise.all(Array.from({ length: 60 }, () => call({ action: "state" }))));
  const list = await call({ action: "maturanti" });
  const people = [];
  Object.keys(list.classes || {}).forEach(t => list.classes[t].forEach(m => people.push({ trida: t, prijmeni: m.p, jmeno: m.j })));
  console.log("PROBE maturantů v seznamu:", people.length);
  const made = [];
  const duel = await Promise.all(people.slice(0, 12).map(p => call(Object.assign({ action: "mhold", items: "G 30:8", standing: 0 }, p))));
  duel.filter(r => r.ok).forEach(r => made.push(r));
  stats("12× stejné místo G 30/8", duel);
  console.log("PROBE souboj – rezervovalo:", duel.filter(r => r.ok).length, "(má být přesně 1)");
  const seats = []; ["G 28", "G 29", "G 25"].forEach(t => { for (let s = 1; s <= 8; s++) seats.push(t + ":" + s); });
  const rush = await Promise.all(people.slice(12, 36).map((p, i) => call(Object.assign({ action: "mhold", items: seats[i], standing: 0 }, p))));
  rush.filter(r => r.ok).forEach(r => made.push(r));
  stats("24× různá místa najednou", rush);
  const st = await call({ action: "state" });
  ["G 25", "G 28", "G 29", "G 30"].forEach(t => {
    const s = ((st.tables || {})[t] || { seats: [] }).seats, dup = s.filter((x, i) => s.indexOf(x) !== i);
    console.log("PROBE " + t + " obsazená místa:", JSON.stringify(s.slice().sort((a, b) => a - b)), dup.length ? "DUPLICITA " + dup : "bez duplicit");
  });
  const rel = await Promise.all(made.map(r => call({ action: "mrelease", vs: r.vs, token: r.token })));
  stats("úklid (zrušení)", rel);
  console.log("PROBE testovací VS:", made.map(r => r.vs).join(","));
})();
