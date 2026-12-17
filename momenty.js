/* Momenty – stránka pro hosty: nahrání fotek, vzkazy, program, galerie */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var qs = new URLSearchParams(location.search);
  var name = $("mo-name"), table = $("mo-table");

  // jméno a stůl si pamatujeme, stůl předvyplní QR kartička (?stul=VS%2012)
  try { name.value = localStorage.getItem("mo-name") || ""; table.value = qs.get("stul") || localStorage.getItem("mo-table") || ""; } catch (e) {}
  [name, table].forEach(function (el) { el.addEventListener("change", function () { try { localStorage.setItem(el === name ? "mo-name" : "mo-table", el.value.trim()); } catch (e) {} }); });
  if (qs.get("stul")) try { localStorage.setItem("mo-table", qs.get("stul")); } catch (e) {}

  /* ---------- nahrávání ---------- */
  var pick = $("mo-pick"), file = $("mo-file"), msg = $("mo-up-msg"), bar = $("mo-progress");
  pick.addEventListener("click", function () { file.click(); });
  file.addEventListener("change", function () {
    var files = Array.prototype.slice.call(file.files || [], 0, 10);
    file.value = "";
    if (files.length) send(files);
  });

  function setMsg(el, text, cls) { el.textContent = text; el.className = "mo-msg" + (cls ? " " + cls : ""); }

  function send(files) {
    pick.disabled = true;
    bar.style.display = "block";
    var done = 0, fail = 0, lastErr = "";
    function step(i) {
      bar.firstChild.style.width = Math.round(i / files.length * 100) + "%";
      if (i >= files.length) {
        pick.disabled = false;
        setTimeout(function () { bar.style.display = "none"; bar.firstChild.style.width = "0"; }, 800);
        if (done && !fail) setMsg(msg, done === 1 ? "Hotovo, fotka je odeslaná! Po schválení se objeví v galerii." : "Hotovo, odesláno " + done + " fotek! Po schválení se objeví v galerii.", "ok");
        else if (done) setMsg(msg, "Odesláno " + done + " z " + files.length + ". Některé se nepovedly: " + lastErr, "err");
        else setMsg(msg, lastErr || "Nepodařilo se odeslat.", "err");
        return;
      }
      setMsg(msg, "Odesílám " + (i + 1) + ". fotku z " + files.length + "…");
      MO.shrink(files[i], 2400, 0.86).then(function (data) {
        return MO.post({ action: "upload", data: data, mime: "image/jpeg", name: name.value.trim(), table: table.value.trim() });
      }).then(function (r) {
        if (r && r.ok) done++; else { fail++; lastErr = (r && r.error) || "Chyba"; }
        step(i + 1);
      }).catch(function (e) { fail++; lastErr = e.message || "Chyba"; step(i + 1); });
    }
    step(0);
  }

  /* ---------- vzkaz ---------- */
  var mname = $("mo-mname"), mtext = $("mo-mtext"), msend = $("mo-msend"), mmsg = $("mo-m-msg");
  try { mname.value = localStorage.getItem("mo-name") || ""; } catch (e) {}
  msend.addEventListener("click", function () {
    var text = mtext.value.trim();
    if (text.length < 2) return setMsg(mmsg, "Napiš nejdřív vzkaz.", "err");
    msend.disabled = true;
    setMsg(mmsg, "Odesílám…");
    MO.post({ action: "msg", name: mname.value.trim(), text: text }).then(function (r) {
      msend.disabled = false;
      if (r && r.ok) { mtext.value = ""; setMsg(mmsg, "Díky! Vzkaz dostanou maturanti, po schválení ho uvidíš i tady.", "ok"); }
      else setMsg(mmsg, (r && r.error) || "Nepodařilo se odeslat.", "err");
    });
  });

  /* ---------- program ---------- */
  function drawProgram() {
    var p = MO.program(), ul = $("mo-prog");
    ul.innerHTML = p.items.map(function (it, i) {
      var cls = i === p.current ? "now" : (p.current > -1 && i < p.current ? "done" : "");
      return '<li class="' + cls + '"><b>' + MO.esc(it.time) + "</b><span>" + MO.esc(it.label) + "</span></li>";
    }).join("");
    $("mo-prog-card").hidden = !p.items.length;
  }
  drawProgram();
  setInterval(drawProgram, 30000);

  /* ---------- galerie a vzkazy ---------- */
  var grid = $("mo-grid"), shown = {};
  function load() {
    MO.jsonp({ action: "feed" }, 20000).then(function (r) {
      if (!r || !r.ok) return;
      var fresh = r.photos.filter(function (p) { return !shown[p.id]; });
      // nové fotky nahoru
      fresh.slice().reverse().forEach(function (p) {
        shown[p.id] = 1;
        var im = document.createElement("img");
        im.loading = "lazy"; im.alt = "Fotka z plesu"; im.src = MO.img(p.id, 400);
        im.dataset.id = p.id; im.dataset.cap = [p.n, p.t].filter(Boolean).join(" · ");
        grid.insertBefore(im, grid.firstChild);
      });
      $("mo-grid-empty").hidden = !!grid.children.length;
      $("mo-msgs-card").hidden = !r.msgs.length;
      $("mo-msgs").innerHTML = r.msgs.map(function (m) {
        return "<blockquote>" + MO.esc(m.x) + (m.n ? "<cite>— " + MO.esc(m.n) + "</cite>" : "") + "</blockquote>";
      }).join("");
      if (r.open === false) { pick.disabled = true; setMsg(msg, "Nahrávání je teď vypnuté.", "err"); }
    });
  }
  load();
  setInterval(load, 30000);

  /* ---------- zvětšení fotky ---------- */
  var lb = $("mo-lb");
  grid.addEventListener("click", function (e) {
    var im = e.target.closest("img"); if (!im) return;
    lb.querySelector("img").src = MO.img(im.dataset.id, 1600);
    lb.querySelector("p").textContent = im.dataset.cap || "";
    lb.hidden = false;
  });
  lb.addEventListener("click", function () { lb.hidden = true; lb.querySelector("img").src = ""; });
})();
