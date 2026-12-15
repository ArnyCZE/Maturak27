const fs = require("fs");
const API = "https://script.google.com/macros/s/AKfycbx_mRX9pEQnjBsGhoSixQSNeqsP1DZN_UpGVdEns13SGnlv0s_MHdqSw14ZQyRUUn99/exec";
const out = []; const log = (...a) => { out.push(a.join(" ")); fs.writeFileSync("probe-out.txt", out.join("\n")); };
async function call(p) {
  const q = Object.entries(p).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
  const t = await (await fetch(API + "?" + q + "&callback=cb", { redirect: "follow" })).text();
  const m = t.match(/^cb\(([\s\S]*)\)$/); return m ? JSON.parse(m[1]) : { ok: false, error: t.slice(0, 100) };
}
(async () => {
  try {
    const i = await call({}); log("VERZE", i.info);
    const l = await call({ action: "maturanti" }); log("MAX", l.max);
    const t = Object.keys(l.classes)[0], m = l.classes[t][0], who = { trida: t, prijmeni: m.p, jmeno: m.j };
    const a = await call(Object.assign({ action: "mhold", items: "G 30:8", standing: 0 }, who));
    log("BEZ HESLA", a.ok ? "PROŠLO (špatně) " + a.vs : "zablokováno: " + a.error);
    if (a.ok) log("úklid", JSON.stringify(await call({ action: "mrelease", vs: a.vs, token: a.token })));
    const b = await call(Object.assign({ action: "mhold", items: "G 30:8", standing: 0, org: "budek lurian 1083" }, who));
    log("S HESLEM", b.ok ? "prošlo " + b.vs : "chyba: " + b.error);
    if (b.ok) log("úklid", JSON.stringify(await call({ action: "mrelease", vs: b.vs, token: b.token })));
    const c = await call(Object.assign({ action: "mhold", items: "", standing: 19, org: "budek lurian 1083" }, who));
    log("19 LÍSTKŮ", c.ok ? "PROŠLO (špatně) " + c.vs : "zablokováno: " + c.error);
    if (c.ok) log("úklid", JSON.stringify(await call({ action: "mrelease", vs: c.vs, token: c.token })));
  } catch (e) { log("ERR", e.message); }
})();
