const fs = require("fs");
const API = "https://script.google.com/macros/s/AKfycbx_mRX9pEQnjBsGhoSixQSNeqsP1DZN_UpGVdEns13SGnlv0s_MHdqSw14ZQyRUUn99/exec";
const out = []; const log = (...a) => { out.push(a.join(" ")); fs.writeFileSync("probe-out.txt", out.join("\n")); };
async function call(p) {
  const q = Object.entries(p).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
  const t = await (await fetch(API + "?" + q + "&callback=cb", { redirect: "follow" })).text();
  const m = t.match(/^cb\(([\s\S]*)\)$/); return m ? JSON.parse(m[1]) : { ok: false, error: t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 150) };
}
(async () => {
  try {
    log("VERZE", (await call({})).info);
    const st = await call({ action: "state" }); log("STATE", st.ok ? "ok" : st.error);
    const l = await call({ action: "login", login: "Arnie", password: "kR7#vQm2!xTz9@Lp4&Wn8$Hs3^Yd6*Bf" });
    if (!l.ok) return log("LOGIN", l.error);
    const a = await call({ action: "admin", session: l.session });
    log("SALES", JSON.stringify(a.sales));
    log("HEALTH", JSON.stringify(a.health));
    const unk = a.orders.filter(o => /neznámý VS/.test(o.note));
    log("NEZNÁMÉ", unk.length, unk.map(o => o.vs + ":" + o.amount + "×" + o.rows.length).join(" "));
    log("NAD 9000", a.orders.filter(o => o.amount > 9000).map(o => o.vs + " " + o.buyer + " " + o.amount).join(" | "));
  } catch (e) { log("ERR", e.message); }
})();
