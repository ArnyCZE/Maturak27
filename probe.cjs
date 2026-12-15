const fs = require("fs");
const API = "https://script.google.com/macros/s/AKfycbx_mRX9pEQnjBsGhoSixQSNeqsP1DZN_UpGVdEns13SGnlv0s_MHdqSw14ZQyRUUn99/exec";
(async () => {
  let out = "";
  try {
    const i = await (await fetch(API + "?callback=cb", { redirect: "follow" })).text();
    const m = await (await fetch(API + "?action=maturanti&callback=cb", { redirect: "follow" })).text();
    out = "INFO " + i.slice(0, 120) + "\nMAX " + (m.match(/"max":\d+/) || ["chybí"])[0] + "\n";
  } catch (e) { out = "ERR " + e.message + "\n"; }
  fs.writeFileSync("probe-out.txt", out); console.log(out);
})();
