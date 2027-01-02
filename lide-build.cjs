// Připraví postavy do hry: Microsoft Rocketbox (MIT), převod do glTF github.com/ch-bas/rocketbox-threejs (MIT).
// Spouští se při npm install (má internet). Výstup: složka lide/
const fs = require("fs"), path = require("path");
const VER = "2", OUT = "lide", BASE = "https://github.com/ch-bas/rocketbox-threejs/releases/download/v0.3.1/";
const MEN = ["Business_Male_01", "Business_Male_02", "Business_Male_03", "Business_Male_04", "Business_Male_05", "Business_Male_06"];
const WOMEN = ["Female_Adult_03", "Female_Adult_02", "Female_Adult_15", "Female_Adult_17", "Female_Party_01", "Female_Party_02", "Business_Female_01", "Business_Female_03"];
const CLIPS = ["idle", "idle_breathe", "walk", "stroll", "talk", "listen", "sit_chair_idle", "drink", "wave"];
(async () => {
  if (fs.existsSync(OUT + "/verze.txt") && fs.readFileSync(OUT + "/verze.txt", "utf8") === VER) return console.log("lide: hotovo drive");
  const { unzipSync } = require("fflate"), { NodeIO } = await import("@gltf-transform/core"), { ALL_EXTENSIONS } = await import("@gltf-transform/extensions");
  const F = await import("@gltf-transform/functions"), { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await import("meshoptimizer"), sharp = require("sharp");
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
  const get = async (n) => { const r = await fetch(BASE + n); if (!r.ok) throw new Error(n + " " + r.status); return new Uint8Array(await r.arrayBuffer()); };
  const all = MEN.concat(WOMEN);
  const zip = unzipSync(await get("rocketbox-threejs-low.zip"), { filter: (f) => all.some((a) => f.name.endsWith(a + ".low.glb")) || /LICENSE|CREDITS/.test(f.name) });
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync("show-lide", { recursive: true });
  const tris = (d) => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((q, p) => q + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute("POSITION").getCount()) / 3, 0), 0);
  const strip = (d) => { d.getRoot().listMeshes().forEach((m) => m.listPrimitives().forEach((p) => { p.listTargets().forEach((t) => p.removeTarget(t)); })); d.getRoot().listMeshes().forEach((m) => { m.setWeights([]); m.setExtras({}); }); d.getRoot().listNodes().forEach((n) => n.setWeights([])); };
  for (const [name, bytes] of Object.entries(zip)) {
    if (!name.endsWith(".glb")) { fs.writeFileSync(OUT + "/" + path.basename(name), bytes); continue; }
    const id = path.basename(name, ".low.glb");
    for (const [suffix, ratio, tex] of [["", 1, 512], ["-dav", 0.16, 256]]) {
      const d = await io.readBinary(bytes); strip(d);
      if (ratio < 1) {
        // pro dav u stolů: jen barva, málo trojúhelníků
        d.getRoot().listMaterials().forEach((m) => { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setRoughnessFactor(0.75); });
        await d.transform(F.weld(), F.simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.03, lockBorder: false }));
      }
      await d.transform(F.prune(), F.dedup(), F.textureCompress({ encoder: sharp, targetFormat: "webp", resize: [tex, tex], quality: 82 }), F.meshopt({ encoder: MeshoptEncoder, level: "medium" }));
      const o = await io.writeBinary(d); fs.writeFileSync(OUT + "/" + id + suffix + ".glb", o);
      console.log("lide", id + suffix, Math.round(tris(d)) + " troj.", Math.round(o.length / 1024) + " kB", d.getRoot().listMaterials().map((m) => m.getName() + ":" + m.getAlphaMode()).join(","));
    }
  }
  const az = unzipSync(await get("rocketbox-threejs-animations.zip"));
  for (const [name, bytes] of Object.entries(az)) {
    if (/index\.json$/.test(name)) { const j = JSON.parse(Buffer.from(bytes).toString()); fs.writeFileSync("show-lide/anim-index.txt", JSON.stringify(j, null, 1).slice(0, 30000)); continue; }
    if (!name.endsWith(".glb")) continue;
    const d = await io.readBinary(bytes); d.getRoot().listAnimations().forEach((a) => { if (!CLIPS.includes(a.getName())) a.dispose(); });
    await d.transform(F.prune({ keepLeaves: true, keepExtras: true }), F.meshopt({ encoder: MeshoptEncoder, level: "medium" }));
    const o = await io.writeBinary(d), f = /female/.test(name) ? "pohyb-zena.glb" : "pohyb-muz.glb"; fs.writeFileSync(OUT + "/" + f, o);
    console.log("pohyb", f, Math.round(o.length / 1024) + " kB", d.getRoot().listAnimations().map((a) => a.getName() + "(" + a.listChannels().length + ") " + JSON.stringify(a.getExtras())).join(" | ").slice(0, 1500));
  }
  const tz = unzipSync(await get("rocketbox-threejs-thumbs.zip"), { filter: (f) => all.some((a) => f.name.includes(a)) });
  const th = []; let i = 0;
  for (const [n, b] of Object.entries(tz)) { th.push({ input: await sharp(Buffer.from(b)).resize(360, 400, { fit: "cover" }).png().toBuffer(), left: (i % 7) * 260, top: Math.floor(i / 7) * 400 }); console.log("nahled", i, path.basename(n)); i++; }
  await sharp({ create: { width: 1920, height: 820, channels: 3, background: "#777" } }).composite(th.map((t) => t)).jpeg({ quality: 88 }).toFile("show-lide/prehled.jpg");
  fs.writeFileSync(OUT + "/verze.txt", VER); console.log("lide OK");
})().catch((e) => { console.error("LIDE CHYBA", e); process.exit(1); });
