// Stáhne povrchy z polyhaven.com (CC0) přímo k webu, aby hra nezávisela na cizí adrese. Spouští se při npm install.
const fs = require("fs");
const L = [["herringbone_parquet", "diff"], ["herringbone_parquet", "nor_gl"], ["herringbone_parquet", "rough"], ["dirty_carpet", "diff"], ["dirty_carpet", "nor_gl"], ["oak_veneer_01", "diff"], ["beige_wall_001", "nor_gl"], ["book_pattern", "nor_gl"]];
(async () => { fs.mkdirSync("textury", { recursive: true }); const sharp = require("sharp");
  for (const [n, k] of L) { const f = "textury/" + n + "_" + k + ".jpg"; if (fs.existsSync(f)) continue; const r = await fetch("https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/" + n + "/" + n + "_" + k + "_1k.jpg", { headers: { "user-agent": "Mozilla/5.0" } }); if (!r.ok) throw new Error(f + " " + r.status); await sharp(Buffer.from(await r.arrayBuffer())).jpeg({ quality: 84 }).toFile(f); console.log(f, fs.statSync(f).size); }
})().catch((e) => { console.error("TEXTURY CHYBA", e); process.exit(1); });
