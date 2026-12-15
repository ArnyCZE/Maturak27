// schody otočené o 90°: od konce galerie podél zadní zdi směrem k podiu
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
if (s.indexOf("/* schody podél zdi */") === -1 && s.indexOf("/* schody s podestou */") === -1) {
  const A = s.indexOf("  /* schody od galerie */");
  const E = s.indexOf("\n  });", A) + "\n  });".length;
  const NEW = `  /* schody podél zdi */
  ["left", "right"].forEach((k) => {
    const b = bounds[k]; if (!b) return;
    const pod = zonesOf("solid")[0], podX = pod ? px(pod.x + pod.w / 2) : 0;
    const N = 12, len = 10, w = 3.6, x0 = (b.x0 + b.x1) / 2, dir = Math.sign(podX - x0) || 1;
    const sz = b.z0 - w / 2 - 0.3;                       // hned za koncem galerie, podél zadní zdi
    for (let i = 0; i < N; i++) {
      const h = GY * (N - i) / N, x = x0 + dir * (i + 0.5) * len / N;
      scene.add(box(len / N + 0.02, h, w, mat(0x34302a, { roughness: 0.6 }), x, h / 2, sz));
      scene.add(box(0.12, 0.06, w, mat(GOLD, { metalness: 0.7, roughness: 0.3 }), x - dir * (len / N / 2 - 0.06), h + 0.03, sz));
    }
    [-1, 1].forEach((sd) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, Math.hypot(len, GY), 6), mat(GOLD, { metalness: 0.8, roughness: 0.25 }));
      rail.position.set(x0 + dir * len / 2, GY / 2 + 1.2, sz + sd * (w / 2));
      rail.rotation.z = dir * Math.atan2(len, GY);
      scene.add(rail);
    });
    label("Schody na galerii", x0 + dir * len / 2, GY + 3, sz, 0.5);
    for (let j = 0; j < 2; j++) {
      const p = person(Math.random() < 0.6, j === 1);
      p.scale.setScalar(0.75);
      crowd.add(p);
      anim.push({ type: "stairs2", p, x0, dir, z: sz + (j ? 0.8 : -0.8), len, ph: j * 3.1 + (k === "right" ? 1.5 : 0) });
    }
  });`;
  s = s.slice(0, A) + NEW + s.slice(E);
  s = s.replace('} else if (d.type === "stairs") {', `} else if (d.type === "stairs2") {
          const k = (Math.sin(t * 0.25 + d.ph) + 1) / 2, up = Math.cos(t * 0.25 + d.ph) > 0;
          d.p.position.set(d.x0 + d.dir * k * d.len, GY * (1 - k) + 0.1, d.z);
          d.p.rotation.y = (up ? -1 : 1) * d.dir * Math.PI / 2;
        } else if (d.type === "stairs") {`);
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=5"); fs.writeFileSync(f, h); });
const a = s.indexOf("/* schody podél zdi */");
console.log("3d6:", a !== -1, s.indexOf("/* schody od galerie */") === -1, a > s.indexOf("const anim = [];"), s.indexOf('"stairs2"') !== -1);
