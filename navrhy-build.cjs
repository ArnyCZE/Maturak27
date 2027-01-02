// Podklady pro neveřejné návrhy webů: písma, loga a fotky uložené přímo u nich (nic se nenačítá z cizích serverů)
const fs = require("fs"), path = require("path"), sharp = require("sharp"), O = "navrhy/";
const mk = (d) => fs.mkdirSync(d, { recursive: true });
const get = async (u) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); try { const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0" }, signal: c.signal }); if (!r.ok) throw new Error(r.status + " " + u); return Buffer.from(await r.arrayBuffer()); } finally { clearTimeout(t); } };
(async () => {
  ["pisma", "maturak/loga", "hokej", "anatomie", "arnost"].forEach((d) => mk(O + d));
  const LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD", EXT = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0,U+2C60-2C7F,U+A720-A7FF";
  for (const [fam, pkg, v, w] of [["Montserrat", "@fontsource-variable/montserrat", "wght", "100 900"], ["Cinzel", "@fontsource-variable/cinzel", "wght", "400 900"], ["Inter", "@fontsource-variable/inter", "wght", "100 900"], ["Roboto Mono", "@fontsource-variable/roboto-mono", "wght", "100 700"], ["Bebas Neue", "@fontsource/bebas-neue", "400", "400"]]) {
    const id = pkg.split("/")[1]; let css = "";
    for (const [s, r] of [["latin-ext", EXT], ["latin", LAT]]) { const f = id + "-" + s + "-" + v + "-normal.woff2"; fs.copyFileSync("node_modules/" + pkg + "/files/" + f, O + "pisma/" + f); css += `@font-face{font-family:"${fam}";font-style:normal;font-weight:${w};font-display:swap;src:url(${f}) format("woff2");unicode-range:${r}}\n`; }
    fs.writeFileSync(O + "pisma/" + id + ".css", css);
  }
  // sponzoři
  const src = fs.readFileSync("sponzori.js", "utf8"), i = src.indexOf("var DATA = {"), j = src.indexOf("\n  };", i), fb = (p) => "https://graph.facebook.com/" + p + "/picture?type=large", DATA = new Function("fb", "return " + src.slice(i + 11, j + 4))(fb);
  const key = (n) => n.toLowerCase().replace(/[.,]+/g, " ").replace(/\s+/g, " ").trim(); let names = ["Ploty Dobrý", "2VV s.r.o.", "Pivovar Svijany"];
  const csv = (await get("https://docs.google.com/spreadsheets/d/18tbTqbiRGQaAFtXcp2peYWdz93SIBP-x7r0L-sKOW_0/gviz/tq?tqx=out:csv&sheet=Web&range=H2:H300")).toString();
  names = csv.split(/\r?\n/).map((l) => l.replace(/^"|"$/g, "").replace(/""/g, '"').trim()).filter((n) => n && n[0] !== "#").concat(names);
  const seen = new Set(), list = [];
  for (const n of names) { const d = DATA[key(n)] || {}, full = d.name || n; if (seen.has(full)) continue; seen.add(full); const e = { n: full + (d.partner ? " (partner plesu)" : ""), u: d.url || "" };
    if (d.logo) try { const f = key(full).normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".webp", b = /^https?:/.test(d.logo) ? await get(d.logo) : fs.readFileSync(d.logo); await sharp(b, { density: 200 }).resize(320, 160, { fit: "inside", withoutEnlargement: false }).webp({ quality: 86 }).toFile(O + "maturak/loga/" + f); e.l = f; if (d.dark) e.d = 1; } catch (x) { console.log("logo chybi:", full, String(x.message).slice(0, 80)); }
    list.push(e); }
  list.sort((a, b) => a.n.localeCompare(b.n, "cs")); fs.writeFileSync(O + "maturak/sponzori.json", JSON.stringify(list)); console.log("sponzoru", list.length, "s logem", list.filter((e) => e.l).length);
  // hokej
  const H = "https://hokej.gypce.cz/"; const im = sharp(await get(H + "hraci-hero.png")).ensureAlpha(), md = await im.metadata(), sx = md.width / 1200, sy = md.height / 1250;
  const clr = (x, y, w, h) => ({ input: { create: { width: Math.round(w * sx), height: Math.round(h * sy), channels: 4, background: "#000" } }, left: Math.round(x * sx), top: Math.round(y * sy), blend: "dest-out" });
  const cut = await im.composite([clr(0, 0, 200, 440), clr(1085, 0, 115, 720), clr(530, 0, 420, 180), clr(200, 0, 130, 230)]).png().toBuffer();
  await sharp(cut).extract({ left: 0, top: 0, width: md.width, height: Math.round(1090 * sy) }).resize({ width: 1100 }).webp({ quality: 84 }).toFile(O + "hokej/hraci.webp");
  await sharp(await get(H + "hraci.jpg")).webp({ quality: 82 }).toFile(O + "hokej/soupiska.webp"); await sharp(await get(H + "ucitele.jpg")).webp({ quality: 82 }).toFile(O + "hokej/ucitele.webp");
  const html = (await get(H)).toString(), team = (id) => { const a = html.indexOf('id="' + id + '"'), part = html.slice(a, html.indexOf("</article>", a)), out = []; part.split('<div class="rink">').slice(1).forEach((r, k) => { for (const m of r.matchAll(/<span class="ph( uc| q)?"(?: style="background-position:([^"]+)")?>[^<]*<\/span>(?:<b class="jn">([^<]*)<\/b>)?<span class="tagname">([^<]+)</g)) out.push({ f: k + 1, t: (m[1] || "").trim(), p: m[2] || "", c: m[3] || "", n: m[4].trim() }); }); const tr = part.match(/team-extra">([\s\S]*?)<\/div>/); return { hraci: out, treneri: tr ? tr[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "" }; };
  const T = { ab: team("tym-8ab"), fh: team("tym-4fh") }; fs.writeFileSync(O + "hokej/soupisky.json", JSON.stringify(T)); console.log("hraci", T.ab.hraci.length, T.fh.hraci.length, T.ab.treneri, "|", T.fh.treneri);
  // anatomie: stejná data a logika jako na současném webu
  const A = "https://arnycze.github.io/Anatomy-26/"; for (const f of ["bones.js", "bones_extra.js", "muscles.js", "muscles_extra.js", "app3d.js"]) fs.writeFileSync(O + "anatomie/" + (f === "app3d.js" ? "puvodni-app3d.txt" : f), await get(A + f));
  console.log("NAVRHY podklady OK");
})().catch((e) => { console.error("NAVRHY CHYBA", e); process.exit(1); });
