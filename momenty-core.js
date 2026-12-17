/* Momenty – společné funkce (API, program, obrázky) */
(function () {
  var M = window.MOMENTY || {};

  function jsonp(params, timeout) {
    return new Promise(function (resolve) {
      if (!M.api) return resolve({ ok: false, error: "Systém ještě není zapnutý." });
      var cb = "__mo" + Date.now() + Math.floor(Math.random() * 1e6), s = document.createElement("script");
      var t = setTimeout(function () { fin({ ok: false, error: "Server neodpovídá, zkus to znovu." }); }, timeout || 30000);
      function fin(d) { clearTimeout(t); s.remove(); try { delete window[cb]; } catch (e) { window[cb] = undefined; } resolve(d || { ok: false, error: "Chyba spojení." }); }
      window[cb] = fin;
      s.onerror = function () { fin(null); };
      var q = new URLSearchParams(params); q.set("callback", cb); q.set("_", Date.now());
      s.src = M.api + "?" + q.toString();
      document.head.appendChild(s);
    });
  }

  function post(body) {
    if (!M.api) return Promise.resolve({ ok: false, error: "Systém ještě není zapnutý." });
    return fetch(M.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), redirect: "follow" })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: "Nepodařilo se odeslat – zkontroluj signál a zkus to znovu." }; });
  }

  /* program: vrátí body s časem v ms a index právě probíhajícího */
  function program() {
    var base = new Date((M.date || "2027-01-30") + "T00:00:00");
    var prev = -1, day = 0;
    var items = (M.program || []).map(function (p) {
      var hm = p[0].split(":"), m = +hm[0] * 60 + +hm[1];
      if (m < prev) day = 1;
      prev = m;
      return { time: p[0], label: p[1], at: base.getTime() + (day * 1440 + m) * 60000 };
    });
    var now = Date.now(), cur = -1;
    items.forEach(function (it, i) { if (now >= it.at) cur = i; });
    if (cur === items.length - 1 && now > items[cur].at + 3600000) cur = -1;
    return { items: items, current: cur };
  }

  function img(id, w) { return "https://lh3.googleusercontent.com/d/" + encodeURIComponent(id) + "=w" + (w || 1200); }

  /* zmenšení fotky v telefonu před odesláním (rychlé i přes mobilní data) */
  function shrink(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, (maxSide || 2400) / Math.max(w, h));
        var c = document.createElement("canvas");
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var data = c.toDataURL("image/jpeg", quality || 0.86);
        resolve(data.slice(data.indexOf(",") + 1));
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Tenhle soubor neumím otevřít jako fotku.")); };
      im.src = url;
    });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  function ago(ts) {
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return "právě teď";
    if (m < 60) return "před " + m + " min";
    var d = new Date(ts);
    return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  window.MO = { cfg: M, jsonp: jsonp, post: post, program: program, img: img, shrink: shrink, esc: esc, ago: ago };
})();
