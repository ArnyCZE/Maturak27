/* Sponzoři: jména firem se načítají z Arnoštovy tabulky „Maturák Sponzoři“ (list Získané dary, sloupec Název firmy)
   přes veřejnou tabulku (list Web, sloupec H – jen názvy, žádné kontakty). Firmy napsané přímo v index.html zůstanou
   taky; když se tabulka nenačte, zůstane jen ten seznam.
   Ke každé firmě patří oficiální název (name), odkaz na její web a logo (DATA níže). Každá karta má stejně velkou dlaždici:
   s logem (bílá, u světlých log tmavá – dark: true), bez loga se v dlaždici ukáže název firmy.
   Pod dlaždicí je vždy celý oficiální název. Nový sponzor z tabulky se na webu objeví sám (zatím s názvem místo loga),
   logo se doplní sem. partner: true = firma nechce být uváděna jako sponzor, pod názvem se ukáže „partner plesu“.
   Loga poslaná e-mailem: Kosmas a Autoškola CHILL jako PDF v Arnoštově Google Drive
   (lh3.googleusercontent.com/d/<id> vrací náhled jako obrázek), Východočeské divadlo, Autoškola No.1 a Divadlo Drak
   jako soubory ve složce loga/ na tomhle webu. Pivovar Neratov – SVG logo z jejich webu (PDF od nich mělo na 1. straně jen titulek).
   Univerzita Pardubice – logo z Wikimedia Commons.
   Bakla café, VOGA, IQ Park, Saunový ráj, SALORI, Luxur, Visage, obě muzea – profilový obrázek jejich facebookové stránky
   (graph.facebook.com/<stránka nebo id>/picture). */
(function () {
  var URL = "https://docs.google.com/spreadsheets/d/18tbTqbiRGQaAFtXcp2peYWdz93SIBP-x7r0L-sKOW_0/gviz/tq?tqx=out:csv&sheet=Web&range=H2:H300";
  function fb(page) { return "https://graph.facebook.com/" + page + "/picture?type=large"; }

  // klíč = název firmy z tabulky malými písmeny bez teček a čárek
  var DATA = {
    "autoškola chill": { name: "Autoškola CHILL", url: "https://autoskolachill.cz/", logo: "https://lh3.googleusercontent.com/d/1EKWN44YCuMn9u3PHrbMWbR25pVUcOeNn=w800" },
    "autoškola no 1": { name: "Autoškola No.1", url: "https://www.autoskola-no1.cz/", logo: "loga/autoskola-no1.jpg" },
    "bakla café": { name: "Bakla café", url: "https://www.facebook.com/baklacafe", logo: fb("baklacafe") },
    "balonklub chrudim": { name: "Balonklub Chrudim", url: "https://www.balonklub.cz/", logo: "https://www.balonklub.cz/wp-content/themes/balonklub/assets/img/logo-black.png" },
    "čistá krása": { name: "Čistá Krása – kosmetický salon", url: "https://www.cista-krasa.cz/", logo: "loga/cista-krasa.svg" },
    "de franc": { name: "DE FRANC – cukrářská dílna", url: "https://www.defranc.cz/", logo: "https://www.defranc.cz/element/simple/image/9/0/7d180045191dcba5.png?sirka=504&vyska=180", dark: true },
    "divadlo drak": { name: "Divadlo Drak", url: "https://www.draktheatre.cz/", logo: "loga/drak.png", partner: true },
    "fk pardubice": { name: "FK Pardubice", url: "https://www.fkpardubice.cz/", logo: "https://fkpardubice.esports.cz/files/logos/FKP_ikona_kruhova_pcervena_RGB.png" },
    "fronte s r o": { name: "fronte tiskárny, s.r.o.", url: "https://www.fronte.cz/", logo: "https://www.fronte.cz/img/logo.png" },
    "cano cz s r o": { name: "CANO CZ s.r.o. – italské potraviny", url: "https://www.cano.cz/", logo: fb("canocze") },
    "cano s r o": { name: "CANO CZ s.r.o. – italské potraviny", url: "https://www.cano.cz/", logo: fb("canocze") },
    "choceňská mlékárna": { name: "Choceňská mlékárna s.r.o.", url: "https://www.chocenskamlekarna.cz/", logo: "https://www.chocenskamlekarna.cz/wp-content/uploads/2021/03/chm_logo_200.png" },
    "iq park ideon": { name: "IQ PARK IDEON", url: "https://www.iqparkideon.cz/", logo: fb("iqparkideon") },
    "kara trutnov": { name: "KARA Trutnov a.s.", url: "https://kara.cz/", logo: "https://kara.cz/img/logo.svg" },
    "knihkupectví kosmas pardubice": { name: "Knihkupectví Kosmas Pardubice", url: "https://www.kosmas.cz/", logo: "https://lh3.googleusercontent.com/d/1nbuNVZ5zy8GH2W3Kfry8GMDhxJ36sqlB=w800" },
    "komorní filharmonie pardubice": { name: "Komorní filharmonie Pardubice", url: "https://www.kfpar.cz/", logo: "https://www.kfpar.cz/data/filecache/ff/kfp_logo_zakladni_barva_2_1.png", dark: true },
    "kutil cz": { name: "Železářství KUTIL, s.r.o.", url: "https://www.kutil.cz/", logo: "https://www.kutil.cz/images/logo.png" },
    "leoexpress": { name: "Leo Express", url: "https://www.leoexpress.com/cs", logo: "https://upload.wikimedia.org/wikipedia/commons/2/2f/Leo_Express.svg" },
    "letiště pardubice": { name: "Letiště Pardubice", url: "https://www.airport-pardubice.cz/", logo: "https://www.airport-pardubice.cz/wp-content/uploads/2026/03/letiste-pardubice-logo-barva.svg" },
    "město pardubice": { name: "Statutární město Pardubice", url: "https://pardubice.eu/", logo: "https://upload.wikimedia.org/wikipedia/commons/d/d6/Pardubice_logo.svg" },
    "muzeum východních čech": { name: "Muzeum východních Čech v Hradci Králové", url: "https://www.muzeumhk.cz/", logo: fb("muzeumhk.cz") },
    "pivovar neratov": { name: "Pivovar Neratov", url: "https://pivovarneratov.cz/", logo: "https://pivovarneratov.cz/wp-content/uploads/2022/04/Logo_Neratov_03_krivky.svg" },
    "regionální muzeum v chrudimi": { name: "Regionální muzeum v Chrudimi", url: "https://www.muzeumcr.cz/", logo: fb("350360318328590") },
    "restaart": { name: "RESTAART – sportovní centrum", url: "https://www.restaart.cz/", logo: "https://www.restaart.cz/static-icons/brand_logo.svg" },
    "salori": { name: "SALORI – Saunová zahrada", url: "https://www.salori.cz/", logo: fb("salori.cz") },
    "saunový ráj holice": { name: "Saunový ráj Holice", url: "https://www.saunovyraj.cz/", logo: fb("saunovyraj") },
    "solárium luxur": { name: "Luxur – solární a výživové studio", url: "https://www.solarium-luxur.cz/", logo: fb("luxursolarnistudio") },
    "tolarie s r o": { name: "Tolarie – Local Game Store", url: "https://www.tolarie.cz/", logo: fb("tolarie"), dark: true },
    "tolarie": { name: "Tolarie – Local Game Store", url: "https://www.tolarie.cz/", logo: fb("tolarie"), dark: true },
    "univerzita pardubice": { name: "Univerzita Pardubice", url: "https://www.upce.cz/", logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Universit%C3%A4t_Pardubice_Logo.svg" },
    "vak": { name: "Vodovody a kanalizace Pardubice, a.s.", url: "https://www.vakpce.cz/", logo: "https://www.vakpce.cz/data/filecache/90/vak-text-as-prave-logo-full-color-rgb-900px-w-72ppi.png" },
    "visage studio": { name: "Beauty Visage Studio", url: "https://www.visage-studio.cz/", logo: fb("beautyvisagestudio") },
    "voga": { name: "VOGA – dámská móda", url: "https://www.voga-moda.cz/", logo: fb("vogamodaobchod") },
    "východočeské divadlo": { name: "Východočeské divadlo Pardubice", url: "https://www.vcd.cz/", logo: "loga/vcd.png" },
    "ploty dobrý": { name: "Ploty Dobrý", url: "https://www.levne-pletivo.cz/", logo: "https://cdn.myshoptet.com/usr/www.levne-pletivo.cz/user/logos/logo-ploty-dobry-764x180-5.png" },
    "2vv s r o": { name: "2VV s.r.o.", url: "https://www.2vv.cz/", logo: "https://www.2vv.cz/wp-content/uploads/logo-2vv.svg" },
    "pivovar svijany": { name: "Pivovar Svijany, a.s.", url: "https://www.pivovarsvijany.cz/", logo: "https://www.pivovarsvijany.cz/Fe/images/logo-pivovarsvijany.svg" }
  };

  var row = document.querySelector(".sponsors-row");
  if (!row) return;

  function key(name) { return name.toLowerCase().replace(/[.,]+/g, " ").replace(/\s+/g, " ").trim(); }
  function info(name) { return DATA[key(name)] || {}; }
  function title(name) { return info(name).name || name; }

  function card(name, i) {
    var d = info(name);
    var full = title(name);
    var el = document.createElement(d.url ? "a" : "div");
    el.className = "sponsor reveal in";
    el.style.transitionDelay = Math.min(i * 40, 600) + "ms";
    if (d.url) { el.href = d.url; el.target = "_blank"; el.rel = "noopener"; el.title = full + " – otevřít web"; }

    var tile = document.createElement("span");
    var label = document.createElement("span");
    label.className = "s-name";
    label.textContent = d.partner ? full + " (partner plesu)" : full;

    function textTile() {
      tile.className = "s-logo s-text";
      tile.innerHTML = "";
      tile.textContent = full;
    }
    if (d.logo) {
      tile.className = "s-logo" + (d.dark ? " s-dark" : "");
      var img = document.createElement("img");
      img.referrerPolicy = "no-referrer";
      img.src = d.logo; img.alt = full; img.loading = "lazy";
      img.onerror = textTile;
      tile.appendChild(img);
    } else {
      textTile();
    }
    el.appendChild(tile);
    el.appendChild(label);
    return el;
  }

  function render(names) {
    var seen = {}, all = [];
    names.forEach(function (n) { if (n && !seen[key(n)]) { seen[key(n)] = 1; all.push(n); } });
    all.sort(function (a, b) { return title(a).localeCompare(title(b), "cs"); });
    row.innerHTML = "";
    all.forEach(function (n, i) { row.appendChild(card(n, i)); });
  }

  var fixed = [].map.call(row.querySelectorAll(".sponsor"), function (el) { return el.textContent.trim(); });
  render(fixed);

  fetch(URL, { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (text) {
      var names = text.split(/\r?\n/).map(function (line) {
        return line.replace(/^"|"$/g, "").replace(/""/g, '"').trim();
      }).filter(function (n) { return n && n.charAt(0) !== "#"; });
      if (names.length) render(names.concat(fixed));
    })
    .catch(function () { /* nechá původní seznam */ });
})();
