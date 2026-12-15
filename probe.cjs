const fs = require("fs");
const API = "https://script.google.com/macros/s/AKfycbx_mRX9pEQnjBsGhoSixQSNeqsP1DZN_UpGVdEns13SGnlv0s_MHdqSw14ZQyRUUn99/exec";
const out = []; const log = (...a) => { out.push(a.join(" ")); fs.writeFileSync("probe-out.txt", out.join("\n")); };
const text = t => t.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
async function call(p) {
  const q = Object.entries(p).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
  const t = await (await fetch(API + "?" + q + "&callback=cb", { redirect: "follow" })).text();
  const m = t.match(/^cb\(([\s\S]*)\)$/); return m ? JSON.parse(m[1]) : { ok: false, error: "HTML: " + text(t) };
}
(async () => {
  try {
    log("VERZE", (await call({})).info);
    const st = await call({ action: "state" }); log("STATE", st.ok ? "ok, stolů " + Object.keys(st.tables).length : st.error);
    const l = await call({ action: "maturanti" }); log("SEZNAM", l.ok ? "ok, max " + l.max : l.error);
    if (!l.ok) return;
    const t = Object.keys(l.classes)[0], m = l.classes[t][0], who = { trida: t, prijmeni: m.p, jmeno: m.j };
    const a = await call(Object.assign({ action: "mhold", items: "G 30:8", standing: 0 }, who));
    log("BEZ HESLA", a.ok ? "PROŠLO (špatně)" : "zablokováno: " + a.error);
    if (a.ok) await call({ action: "mrelease", vs: a.vs, token: a.token });
    const c = await call(Object.assign({ action: "mhold", items: "", standing: 19, org: "budek lurian 1083" }, who));
    log("19 LÍSTKŮ", c.ok ? "PROŠLO (špatně)" : "zablokováno: " + c.error);
    if (c.ok) await call({ action: "mrelease", vs: c.vs, token: c.token });
    const b = await call(Object.assign({ action: "mhold", items: "G 30:8", standing: 0, org: "budek lurian 1083" }, who));
    log("S HESLEM", b.ok ? "prošlo " + b.vs : "chyba: " + b.error);
    if (b.ok) log("ÚKLID", JSON.stringify(await call({ action: "mrelease", vs: b.vs, token: b.token })));
  } catch (e) { log("ERR", e.message); }
})();
