// v24: měkké počítané stíny i na mobilu, kontaktní stíny, světlo na hranách postav, filmové barvy
const fs = require("fs");
let m = fs.readFileSync("lide.mjs", "utf8"), s = fs.readFileSync("pohled.mjs", "utf8"), bad = 0;
if (s.includes("/* FILM v24 */")) { console.log("real6: uz hotovo"); return; }
const mk = (get, set) => (a, b) => { const t = get(), n = t.split(a).length - 1; if (n !== 1) { bad++; console.log("REAL6 NENALEZENO/VICKRAT:", n, a.slice(0, 100)); return; } set(t.replace(a, () => b)); };
const L = mk(() => m, (v) => { m = v; }), P = mk(() => s, (v) => { s = v; });
P("/* ---------- základ ---------- */", `/* FILM v24 */
(() => {                                  // filmové barvy: kontrast, teplá světla, chladnější stíny
  const C = THREE.ShaderChunk, k = C.tonemapping_pars_fragment, i = k.indexOf("vec3 ACESFilmicToneMapping"), j = k.indexOf("return saturate( color );", i); if (i < 0 || j < 0) return;
  C.tonemapping_pars_fragment = k.slice(0, j) + "color = saturate( color ); float lumF = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ); color = mix( vec3( lumF ), color, 1.1 ); color *= mix( vec3( 0.93, 0.98, 1.1 ), vec3( 1.035, 1.0, 0.955 ), smoothstep( 0.0, 0.45, lumF ) ); color = mix( color, color * color * ( 3.0 - 2.0 * color ), 0.22 ); return saturate( color );" + k.slice(j + 25);
})();
/* ---------- základ ---------- */`);
P("renderer.shadowMap.type = THREE.PCFSoftShadowMap;", "renderer.shadowMap.type = THREE.PCFShadowMap;");
P("const DYN = { on: HI && SHOWY,", "const DYN = { on: !LOWQ && SHOWY,");
P("[[stageL, 1024], [danceL[2], 1024], [DYN.me, 512]].forEach(", "const dl = danceL[danceL.length - 1]; (HI ? [[stageL, 1024], [dl, 2048], [DYN.me, 1024]] : [[dl, 1024], [DYN.me, 512]]).forEach(");
P("l.shadow.radius = 3; l.shadow.camera.near", "l.shadow.radius = HI ? 4 : 2.5; l.shadow.camera.near");
P("danceL[2].intensity = 62; danceL[2].angle = 0.66; danceL[2].position.set(X(606), 7.2, Z(374));", "dl.intensity = HI ? 92 : 80; dl.angle = 0.7; dl.color.set(0xffd2a0); dl.position.set(X(606), 7.2, Z(374)); key.shadow.radius = 2.5;");
P("DYN.me.intensity = fr ? 15 : 0;", "DYN.me.intensity = fr ? 20 : 0;");
P("const l = fr ? [stageL, DYN.me, danceL[2], DYN.me] : [stageL, danceL[2]];", "const dl = danceL[danceL.length - 1], l = HI ? (fr ? [stageL, DYN.me, dl, DYN.me] : [stageL, dl]) : (fr ? [DYN.me, dl] : [dl]);");
P("  LIDE = L;\n}", `  // měkký stín přímo pod nohama
  blobM.alphaMap = softT; blobM.opacity = 0.85; blobM.needsUpdate = true;
  figs.forEach((f) => { let b = f.g.children.find((c) => c.geometry === blobG); if (!b) { blob(f.g); b = f.g.children[f.g.children.length - 1]; } b.scale.setScalar(f.lady ? 2 : 1.7); b.position.y = 0.014; });
  LIDE = L;
}`);
L("  const silk = (c) =>", `  // tenké světlo na hranách těla, jako když svítí reflektory zezadu
  const rim = (n, k) => { n.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\\n float rimK = pow( 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ), 3.0 ) * " + k + "; totalEmissiveRadiance += vec3( 1.0, 0.74, 0.46 ) * rimK * ( diffuseColor.rgb * 0.9 + 0.035 );"); }; n.customProgramCacheKey = () => "rim" + k; };
  const silk = (c) =>`);
L("n.metalness = 0; }", "n.metalness = 0; rim(n, hair ? \"0.9\" : \"0.6\"); }");
P("./lide.mjs?v=23", "./lide.mjs?v=24");
if (bad) { process.exitCode = 1; return; }
fs.writeFileSync("lide.mjs", m); fs.writeFileSync("pohled.mjs", s);
["hra.html", "vyber.html"].forEach((f) => fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/pohled\.mjs\?v=\d+/, "pohled.mjs?v=24")));
console.log("REAL6 v24 OK");
