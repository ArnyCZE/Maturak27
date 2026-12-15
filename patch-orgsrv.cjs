// otevření ve 20:00 hlídá i skript (v16) – stránka posílá heslo organizátorů, pokud ho někdo zadal
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
const R = (a, b) => { if (s.indexOf(a) === -1) throw new Error("nenalezeno: " + a.slice(0, 60)); s = s.replace(a, b); };
if (s.indexOf("mt-org-pw") === -1) {
  R('try { sessionStorage.setItem("mt-org", ORG_HASH); } catch (e2) {}',
    'try { sessionStorage.setItem("mt-org", ORG_HASH); sessionStorage.setItem("mt-org-pw", orgKey($("mt-org-pass").value)); } catch (e2) {}');
  R('holdRetry(withWho({ action: "mhold", items: items, standing: cartStanding }), 0)',
    'holdRetry(withWho({ action: "mhold", items: items, standing: cartStanding, org: (function () { try { return sessionStorage.getItem("mt-org-pw") || ""; } catch (e) { return ""; } })() }), 0)');
  fs.writeFileSync("maturanti.js", s);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=13");
fs.writeFileSync("maturanti.html", h);
console.log("orgsrv:", s.indexOf("mt-org-pw") !== -1, s.indexOf("org: (function") !== -1, h.indexOf("maturanti.js?v=13") !== -1);
