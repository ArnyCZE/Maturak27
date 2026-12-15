// admin: u nezaplacené rezervace QR kód, účet, VS a částka (aby se platba sama spárovala)
const fs = require("fs");
let s = fs.readFileSync("admin.js", "utf8");
if (s.indexOf("function payBlock") === -1) {
  const fn = String.raw`  function asciiText(v) { return String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 .\-]/g, "").toUpperCase(); }
  function payBlock(o) {
    if (o.status === "zaplaceno" || o.status === "zdarma" || bucket(o.status) === "closed" || !o.amount) return "";
    if (!o.vs) return '<div class="paybox"><b>Platba</b><p class="muted">Tenhle nákup nemá variabilní symbol, takže banka platbu sama nespáruje. Po zaplacení ho označ ručně.</p></div>';
    var cfg = window.PLES_CONFIG || {}, svg = "";
    var msg = ("PLES 4FH " + asciiText(o.buyer)).slice(0, 60);
    try {
      var qr = qrcode(0, "M");
      qr.addData("SPD*1.0*ACC:" + cfg.iban + "*AM:" + Number(o.amount).toFixed(2) + "*CC:CZK*X-VS:" + o.vs + "*MSG:" + msg);
      qr.make();
      svg = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
    } catch (e) { svg = ""; }
    var text = "Účet: " + cfg.account + "\nVariabilní symbol: " + o.vs + "\nČástka: " + o.amount + " Kč\nZpráva: " + msg;
    return '<div class="paybox"><b>Platba QR kódem</b>' + (svg ? '<div class="qr">' + svg + "</div>" : "") +
      '<dl class="dl"><dt>Účet</dt><dd>' + esc(cfg.account) + "</dd><dt>VS</dt><dd><b>" + esc(o.vs) + "</b></dd><dt>Částka</dt><dd><b>" + kc(o.amount) + "</b></dd></dl>" +
      '<p class="muted">Když se zaplatí s tímhle variabilním symbolem, systém platbu do pár minut sám spáruje a označí jako zaplacenou.</p>' +
      '<button class="btn ghost" data-copy="' + esc(text) + '">Zkopírovat platební údaje</button></div>';
  }
`;
  s = s.replace("  function openDetail(key) {", fn + "  function openDetail(key) {");
  s = s.replace('"</dl>" +\n      \'<div class="actions">\'', '"</dl>" + payBlock(o) +\n      \'<div class="actions">\'');
  s = s.replace('  $("drawer-body").addEventListener("click", function (e) {\n',
    '  $("drawer-body").addEventListener("click", function (e) {\n    var cp = e.target.closest("[data-copy]");\n    if (cp) { var t = cp.getAttribute("data-copy"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast("Platební údaje zkopírované ✓"); }, function () { window.prompt("Zkopíruj:", t); }); return; }\n');
  fs.writeFileSync("admin.js", s);
}
let c = fs.readFileSync("admin.css", "utf8");
if (c.indexOf(".paybox") === -1) {
  c += "\n.paybox{margin:18px 0 4px;padding:16px;border:1px solid rgba(212,175,55,.35);border-radius:12px;background:rgba(212,175,55,.06)}\n.paybox .qr{background:#fff;border-radius:10px;padding:10px;width:200px;max-width:100%;margin:12px auto}\n.paybox .qr svg{display:block;width:100%;height:auto}\n.paybox .btn{margin-top:8px}\n";
  fs.writeFileSync("admin.css", c);
}
let h = fs.readFileSync("admin.html", "utf8");
if (h.indexOf("qrcode-generator") === -1) h = h.replace('<script src="config.js', '<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>\n<script src="config.js');
h = h.replace(/admin\.js\?v=\d+/, "admin.js?v=3").replace(/admin\.css\?v=\d+/, "admin.css?v=2");
fs.writeFileSync("admin.html", h);
console.log("adminqr:", s.indexOf("payBlock(o) +") !== -1, s.indexOf("data-copy") !== -1, h.indexOf("qrcode-generator") !== -1);
