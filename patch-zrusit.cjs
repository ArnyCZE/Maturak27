// maturanti: v seznamu „Tvoje rezervace“ tlačítko Zrušit rovnou u každé nezaplacené rezervace (bez otevírání QR)
const fs = require("fs");
let s = fs.readFileSync("maturanti.js", "utf8");
const A = `          row.appendChild(b);
        }
        box.appendChild(row);`;
if (s.indexOf("mt-cancel-row") === -1) {
  if (s.indexOf(A) === -1) throw new Error("nenalezeno");
  s = s.replace(A, `          row.appendChild(b);
          if (tokens[o.vs]) {
            var x = document.createElement("button");
            x.type = "button"; x.className = "mt-link danger mt-cancel-row"; x.textContent = "Zrušit rezervaci";
            x.addEventListener("click", function () {
              if (busy) return;
              if (!confirm("Opravdu zrušit tuto rezervaci? Místa se hned uvolní pro ostatní. Pokud jsi už zaplatil(a), nerušit!")) return;
              busy = true; x.disabled = true; x.textContent = "Ruším…";
              api({ action: "mrelease", vs: o.vs, token: tokens[o.vs] }).then(function (res) {
                busy = false;
                if (!res.ok) { x.disabled = false; x.textContent = "Zrušit rezervaci"; alert(res.error || OFFLINE); return; }
                var tk = store("mt-tokens") || {}; delete tk[o.vs]; store("mt-tokens", tk);
                refresh(); loadOrders();
              });
            });
            row.appendChild(x);
          } else {
            var n = document.createElement("small");
            n.textContent = "Zrušit jde z mobilu, kde jsi rezervoval(a). Jinak napiš organizátorům.";
            row.appendChild(n);
          }
        }
        box.appendChild(row);`);
  fs.writeFileSync("maturanti.js", s);
}
let h = fs.readFileSync("maturanti.html", "utf8");
h = h.replace(/maturanti\.js\?v=\d+/, "maturanti.js?v=20");
fs.writeFileSync("maturanti.html", h);
console.log("zrusit:", s.indexOf("mt-cancel-row") !== -1, h.indexOf("maturanti.js?v=20") !== -1);
