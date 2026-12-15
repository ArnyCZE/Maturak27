// schody navázané na galerii: z konce galerie se vyjde na podestu, z ní schody podél zdi k podiu; lidé jdou z galerie přes podestu dolů
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
if (s.indexOf("/* schody s podestou */") === -1) {
  const A = s.indexOf("  /* schody podél zdi */");
  const E = s.indexOf("\n  });", A) + "\n  });".length;
  const NEW = `  /* schody s podestou */
  ["left", "right"].forEach((k) => {
    const b = bounds[k]; if (!b) return;
    const pod = zonesOf("solid")[0], podX = pod ? px(pod.x + pod.w / 2) : 0;
    const N = 12, len = 10, w = 3.6, wx = (b.x0 + b.x1) / 2, dir = Math.sign(podX - wx) || 1;
    const sz = b.z0 - w / 2 - 0.3;                         // osa schodů podél zadní zdi
    const lx0 = Math.min(b.x0, b.x1), lx1 = Math.max(b.x0, b.x1);
    const xs = dir > 0 ? lx1 : lx0;                         // schody začínají u kraje podesty a jdou k podiu
    // podesta: navazuje přímo na konec galerie, žádná mezera
    const lw = lx1 - lx0, ld = b.z0 - (sz - w / 2), lz = (b.z0 + sz - w / 2) / 2;
    galleryGroup.add(box(lw, 0.5, ld + 0.2, slabMat, wx, GY - 0.25, lz + 0.1));
    galleryGroup.add(edges(lw, 1.6, ld + 0.2, wx, GY + 0.8, lz + 0.1, GOLD, 0.55));
    for (let i = 0; i < N; i++) {
      const h = GY * (N - i) / N, x = xs + dir * (i + 0.5) * len / N;
      scene.add(box(len / N + 0.02, h, w, mat(0x34302a, { roughness: 0.6 }), x, h / 2, sz));
      scene.add(box(0.12, 0.06, w, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), x - dir * (len / N / 2 - 0.06), h + 0.03, sz));
    }
    [-1, 1].forEach((sd) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, Math.hypot(len, GY), 6), mat(GOLD, { metalness: 0.8, roughness: 0.25 }));
      rail.position.set(xs + dir * len / 2, GY / 2 + 1.2, sz + sd * (w / 2));
      rail.rotation.z = dir * Math.atan2(len, GY);
      scene.add(rail);
    });
    label("Schody na galerii", xs + dir * len / 2, GY + 3, sz, 0.5);
    for (let j = 0; j < 2; j++) {
      const p = person(Math.random() < 0.6, j === 1);
      p.scale.setScalar(0.75);
      crowd.add(p);
      anim.push({ type: "stairs3", p, gx: wx, gz: b.z0 + 4, lz: sz, xs, dir, z: sz + (j ? 0.8 : -0.8), len, ph: j * 3.1 + (k === "right" ? 1.5 : 0) });
    }
  });`;
  s = s.slice(0, A) + NEW + s.slice(E);
  s = s.replace('} else if (d.type === "stairs2") {', `} else if (d.type === "stairs3") {
          // cesta: galerie → podesta → schody dolů (a zase zpět)
          const u = (Math.sin(t * 0.2 + d.ph) + 1) / 2, back = Math.cos(t * 0.2 + d.ph) < 0;
          let x, y, z, ry;
          if (u < 0.25) { const q = u / 0.25; x = d.gx; z = d.gz + (d.z - d.gz) * q; y = GY + 0.1; ry = 0; }
          else if (u < 0.4) { const q = (u - 0.25) / 0.15; x = d.gx + (d.xs - d.gx) * q; z = d.z; y = GY + 0.1; ry = d.dir * Math.PI / 2; }
          else { const q = (u - 0.4) / 0.6; x = d.xs + d.dir * q * d.len; z = d.z; y = GY * (1 - q) + 0.1; ry = d.dir * Math.PI / 2; }
          d.p.position.set(x, y, z);
          d.p.rotation.y = back ? ry + Math.PI : ry;
        } else if (d.type === "stairs2") {`);
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=7"); fs.writeFileSync(f, h); });
const a = s.indexOf("/* schody s podestou */");
console.log("3d8:", a !== -1, s.indexOf("/* schody podél zdi */") === -1, a > s.indexOf("const anim = [];"), s.indexOf('"stairs3"') !== -1);
