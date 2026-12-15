/* Boční menu organizátorských konzolí – ukáže se jen po přihlášení (když je #app vidět). */
(function () {
  "use strict";
  var page = location.pathname.split("/").pop() || "index.html";
  var items = [
    ["konzole.html", "◧", "Přehled"],
    ["admin.html", "▤", "Rezervace"],
    ["vydej.html", "🎟", "Výdej lístků"],
    ["./#mista", "₭", "Pokladna"],
    ["organizace.html", "☰", "Plánovač plesu"],
    ["sep", "", "Veřejné"],
    ["./", "◎", "Web plesu"],
    ["maturanti.html", "✎", "Rezervace maturantů"]
  ];
  var days = Math.ceil((new Date("2027-01-30T18:00:00+01:00") - Date.now()) / 864e5);
  var side = document.createElement("aside");
  side.className = "side";
  side.innerHTML = '<a class="logo" href="konzole.html"><span class="brand-mark">✦</span><span><b>Maturák 2027</b><small>ovládací centrum</small></span></a>' +
    items.map(function (it) {
      if (it[0] === "sep") return '<div class="sep">' + it[2] + "</div>";
      var target = /^\.\//.test(it[0]) || it[0] === "maturanti.html" ? ' target="_blank" rel="noopener"' : "";
      return '<a class="nav' + (it[0] === page ? " on" : "") + '" href="' + it[0] + '"' + target + "><i>" + it[1] + "</i>" + it[2] + "</a>";
    }).join("") +
    '<div class="promo"><b>Back to the Future</b><small>30. 1. 2027 · Ideon</small><div class="big">' + (days > 0 ? days + " dní" : "Dnes!") + "</div><small>do plesu</small></div>";
  function sync() {
    var app = document.getElementById("app"), on = app && !app.hidden;
    side.hidden = !on;
    document.body.classList.toggle("has-side", !!on);
  }
  document.body.insertBefore(side, document.body.firstChild);
  sync();
  setInterval(sync, 400);
})();
