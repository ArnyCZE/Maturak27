(function () {
  "use strict"; if (location.search === "?nahled") document.querySelector(".navrh").hidden = true;
  var $ = function (i) { return document.getElementById(i); }, mk = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  /* klaviatura */
  var K = $("klavir"), small = matchMedia("(max-width: 800px)").matches, WN = small ? 8 : 15, SC = [0, 2, 4, 5, 7, 9, 11], NM = ["C", "D", "E", "F", "G", "A", "H"], ctx = null, map = {}, L = "asdfghjk";
  function play(m) {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) { return; }
    var t = ctx.currentTime, f = 440 * Math.pow(2, (m - 69) / 12), g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8); g.connect(ctx.destination);
    [[1, 1], [2, .42], [3, .2], [4, .1], [5.02, .05]].forEach(function (h) { var o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f * h[0]; a.gain.setValueAtTime(h[1], t); a.gain.exponentialRampToValueAtTime(0.001, t + 1.8 / h[0]); o.connect(a).connect(g); o.start(t); o.stop(t + 1.85); });
  }
  function press(b) { if (!b) return; play(+b.dataset.m); b.classList.add("on"); setTimeout(function () { b.classList.remove("on"); }, 170); }
  function key(m, c, n) { var b = mk("button", c); b.type = "button"; b.dataset.m = m; b.setAttribute("aria-label", "Tón " + n); b.tabIndex = m === 60 ? 0 : -1; K.appendChild(b); return b; }
  for (var i = 0; i < WN; i++) { var w = key(60 + 12 * Math.floor(i / 7) + SC[i % 7], "w", NM[i % 7]); if (L[i]) map[L[i]] = w; }
  for (i = 0; i < WN - 1; i++) if ([0, 1, 3, 4, 5].indexOf(i % 7) >= 0) { var c = key(61 + 12 * Math.floor(i / 7) + SC[i % 7], "c", NM[i % 7] + "is"); c.style.width = 58 / WN + "%"; c.style.left = (i + 1 - .29) * 100 / WN + "%"; }
  var last = null, down = false;
  K.addEventListener("pointerdown", function (e) { var b = e.target.closest("button"); down = true; last = b; press(b); if (b && b.releasePointerCapture && e.pointerId !== undefined) try { b.releasePointerCapture(e.pointerId); } catch (x) {} });
  K.addEventListener("pointermove", function (e) { if (!down) return; var t = document.elementFromPoint(e.clientX, e.clientY), b = t && t.closest("#klavir button"); if (b && b !== last) { last = b; press(b); } }); addEventListener("pointerup", function () { down = false; last = null; }); addEventListener("pointercancel", function () { down = false; });
  K.addEventListener("keydown", function (e) { var A = Array.prototype.slice.call(K.children).sort(function (a, b) { return a.dataset.m - b.dataset.m; }), i = A.indexOf(document.activeElement); if (e.key === "ArrowRight" && A[i + 1]) A[i + 1].focus(); else if (e.key === "ArrowLeft" && A[i - 1]) A[i - 1].focus(); else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) press(document.activeElement); } });
  addEventListener("keydown", function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; var b = map[e.key.toLowerCase()]; if (b) press(b); });

  /* koncerty: budoucí nahoru, minulé pod ně */
  var EV = [
    ["2026-11-12T18:00:00+01:00", "12. listopadu 2026", "Koncert pro radost", "Malý sál Domu hudby, Pardubice", "Koncert žáků hudebního oboru ZUŠ Pardubice, Havlíčkova.", "https://www.zuspcehav.cz/akce-pro-verejnost/kalendar-akci/koncert-pro-radost-175_55cs.html"],
    ["2026-10-22T17:30:00+02:00", "22. října 2026", "Koncert a beseda Arnošt v Carnegie Hall", "Koncertní sál ZUŠ, Havlíčkova 925, Pardubice", "Hraní a vyprávění o letním vystoupení v New Yorku.", "https://www.zuspcehav.cz/akce-pro-verejnost/kalendar-akci/skn-koncert-a-beseda-arnost-v-carnegie-hall-165_47cs.html"],
    ["2026-07-21T19:00:00-04:00", "21. července 2026", "Koncert vítězů AVIMC", "Carnegie Hall, New York", "Odměna za první cenu v mezinárodní soutěži AVIMC.", "https://www.carnegiehall.org/Calendar/2026/07/21/The-AVIMC-Winners-Recital-0700PM"]
  ], fut = EV.filter(function (e) { return new Date(e[0]).getTime() + 108e5 > Date.now(); });
  function ev(e) { var li = mk("li"), d = mk("div"), a = mk("a", "link", "Více o koncertu"); a.href = e[5]; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", "Více o koncertu: " + e[2]); d.append(mk("h3", "", e[2]), mk("p", "mut", e[3]), mk("p", "", e[4]), a); li.append(mk("p", "mut num", e[1]), d); return li; }
  if (fut.length) { var o = mk("ol", "akce"); fut.reverse().forEach(function (e) { o.appendChild(ev(e)); }); $("budouci").append(mk("p", "mut", "Nejbližší koncert"), o); } else $("budouci").append(mk("p", "mut", "Další termín zatím není vypsaný. Tady jsou poslední koncerty."));
  EV.filter(function (e) { return fut.indexOf(e) < 0; }).forEach(function (e) { $("akce").appendChild(ev(e)); });

  /* články */
  [["2026", "American Virtuoso International Music Competition", "Winners Recital, Carnegie Hall July 2026", "https://avimc.org/music-competition-winners-recital/"], ["2026", "Český rozhlas", "Historicky nejmladší účastníci konference na Tchaj-wanu", "https://pardubice.rozhlas.cz/historicky-nejmladsi-ucastnici-konference-na-tchaj-wanu-studenti-pardubickeho-9624018"], ["2025", "Klasika Plus", "Marie Balounová absolutní vítězkou páté soutěže Antonín Dvořák mladým", "https://www.klasikaplus.cz/marie-balounova-absolutni-vitezkou-pate-souteze-antonin-dvorak-mladym/"], ["2025", "Klasika Plus", "Talentovaní klavíristé se shromáždí na Pražské konzervatoři", "https://www.klasikaplus.cz/talentovani-klaviriste-se-shromazdi-na-prazske-konzervatori/"], ["2025", "iDNES", "Nadaní studenti přijeli na Academy Kroměříž ze Španělska i Jižní Koreje", "https://www.idnes.cz/zlin/zpravy/hudebni-akademie-kromeriz-rekord-pocet-studentu.A250821_866919_zlin-zpravy_jfuk"], ["2024", "Klasika Plus", "Více než slibné výkony na Broumovské klávese", "https://www.klasikaplus.cz/vice-nez-slibne-vykony-na-broumovske-klavese/"], ["2023", "Klasika Plus", "Mentoři i stipendisté MenART na dramaturgicky pestré hudební odyseji", "https://www.klasikaplus.cz/mentori-i-stipendiste-menart-na-dramaturgicky-pestre-hudebni-odyseji/"], ["2023", "Klasika Plus", "Pardubické hudební jaro představilo mladé talenty", "https://www.klasikaplus.cz/koncert-vitezu-o-desate-dopoledni-pardubicke-hudebni-jaro-predstavilo-mlade-talenty/"]].forEach(function (c) {
    var li = mk("li"), a = mk("a"), s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); a.href = c[3]; a.target = "_blank"; a.rel = "noopener"; s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "ic"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", "M7 17L17 7M9 7h8v8"); s.appendChild(p); a.append(mk("span", "mut num", c[0] + ", " + (c[1].length > 20 ? "AVIMC" : c[1])), mk("b", "", c[2]), s); li.appendChild(a); $("seznam").appendChild(li);
  });

  /* kopírování adresy */
  $("kopir").addEventListener("click", function () { var b = this, t = b.querySelector("span"); navigator.clipboard.writeText("arnost@nimrichtr.cz").then(function () { b.classList.add("ok"); t.textContent = "Zkopírováno"; setTimeout(function () { b.classList.remove("ok"); t.textContent = "Zkopírovat adresu"; }, 2200); }, function () { t.textContent = "Nepovedlo se, označ adresu ručně"; }); });
})();
