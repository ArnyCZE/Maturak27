(function () {
  "use strict"; if (location.search === "?nahled") document.querySelector(".navrh").hidden = true;
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, $ = function (i) { return document.getElementById(i); };
  // skóre naskočí jako na kostce nad ledem
  document.querySelectorAll(".skore b").forEach(function (b) { var to = +b.dataset.to, n = calm ? to : 0; (function step() { b.innerHTML = ""; var s = document.createElement("span"); s.className = "pop"; s.textContent = n; b.appendChild(s); if (n < to) { n++; setTimeout(step, 110); } })(); });
  var CIT = { ab: ["Čeká nás těžký zápas, ale jdeme do něj jako jeden tým. 4. FH má špičkového gólmana, ale s naší ofenzívou to nebude mít lehké.", "Václav Kocourek, kapitán 8. AB, před zápasem"], fh: ["Do zápasu proti 8. AB nejdeme jako favorité, ale právě to nám dává šanci všechny překvapit. Každou příležitost chceme proměnit a odejít s výhrou.", "Prokop Janovský, kapitán 4. FH, před zápasem"] };
  function name(n) { var r = n.match(/\((.)\)/), v = n.replace(/\s*\(.\)/, ""); return [v.charAt(0) + v.slice(1).toLowerCase(), r ? (r[1] === "C" ? "kapitán" : "asistent") : ""]; }
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  fetch("soupisky.json").then(function (r) { return r.json(); }).then(function (D) {
    function show(t) {
      $("citat").replaceChildren(document.createTextNode("„" + CIT[t][0] + "“"), mk("cite", "", CIT[t][1])); var S = $("sestava"); S.replaceChildren();
      [1, 2, 3].forEach(function (f) { var r = mk("div", "rada unblur"), ul = mk("ul"); r.appendChild(mk("h3", "", f + ". formace")); D[t].hraci.filter(function (h) { return h.f === f; }).forEach(function (h, i) { var li = mk("li"), ph = mk("span", "f" + (h.t === "uc" ? " uc" : "")), n = name(h.n); ph.style.backgroundPosition = h.p; ph.setAttribute("aria-hidden", "true"); li.append(ph, mk("b", "", n[0]), mk("small", "num", "č. " + h.c + (h.t === "uc" ? ", učitel" : f === 1 && i === 5 ? ", brankář" : n[1] ? ", " + (n[1] === "asistent" && /ová$/.test(n[0]) ? "asistentka" : n[1]) : ""))); ul.appendChild(li); }); r.appendChild(ul); S.appendChild(r); });
      $("treneri").textContent = D[t].treneri.replace(" Trenéři", ". Trenéři") + ".";
    }
    document.querySelectorAll(".prep button").forEach(function (b) { b.addEventListener("click", function () { document.querySelectorAll(".prep button").forEach(function (q) { q.setAttribute("aria-pressed", q === b); }); b.parentNode.classList.toggle("dva", b.dataset.t === "fh"); show(b.dataset.t); }); }); show("ab");
  });
})();
