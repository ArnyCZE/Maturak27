// starší patche schodů nesmí běžet znovu, když už jsou schody s podestou
const fs = require("fs");
const G = ' && s.indexOf("/* schody s podestou */") === -1';
[["patch-3d4.cjs", 'if (s.indexOf("/* schody od galerie */") === -1 && s.indexOf("/* schody podél zdi */") === -1) {'],
 ["patch-3d6.cjs", 'if (s.indexOf("/* schody podél zdi */") === -1) {']].forEach(([f, a]) => {
  let p = fs.readFileSync(f, "utf8");
  if (p.indexOf("schody s podestou") === -1 && p.indexOf(a) !== -1) p = p.replace(a, a.slice(0, -3) + G + ") {");
  fs.writeFileSync(f, p);
  console.log("guard", f, p.indexOf("schody s podestou") !== -1);
});
