// maturanti: Arnošt Matěj Nimrichtr (4.F) bez limitu lístků (stránka; skript v18 hlídá totéž)
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
const A = "  function leftM() { return Math.max(0, MAXM - mineHas); }";
if (s.indexOf("function noLimit") === -1) {
  if (s.indexOf(A) === -1) throw new Error("nenalezeno leftM");
  s = s.replace(A, `  function noLimit() { return !!me && me.t === "4.F" && ascii(me.p) === "NIMRICHTR" && /^ARNOST/.test(ascii(me.j)); }
  function leftM() { return noLimit() ? 9999 : Math.max(0, MAXM - mineHas); }`);
  s = s.replace('" · můžeš ještě " + leftM() + " z " + MAXM + " lístků"', '(noLimit() ? " · bez limitu lístků" : " · můžeš ještě " + leftM() + " z " + MAXM + " lístků")');
  fs.writeFileSync("maturanti.js", s);
}
let p = fs.readFileSync("patch-verze.cjs", "utf8");
p = p.replace(/maturanti\.js\?v=21/g, "maturanti.js?v=22");
fs.writeFileSync("patch-verze.cjs", p);
console.log("nolimit:", s.indexOf("function noLimit") !== -1, s.indexOf("bez limitu lístků") !== -1);
