// obličej ředitele namapovaný přímo na 3D hlavu (koule), kouká dopředu ke stolu; na stole před ním mlíko, máslo, sůl
const fs = require("fs");
let s = fs.readFileSync("ideon3d.mjs", "utf8");
if (s.indexOf("/* obličej 3d */") === -1) {
  const A = s.indexOf("  /* obličej ředitele */");
  const E = s.indexOf("  })();\n", A) + "  })();\n".length;
  if (A === -1 || E < A) throw new Error("nenalezen blok obličeje");
  const NEW = `  /* obličej ředitele */ /* obličej v2 */ /* obličej 3d */
  (function () {
    const img = new Image();
    img.onload = () => {
      // textura kolem celé hlavy: holá hlava v barvě kůže, obličej vpředu (u = 0.25 míří ke stolu)
      const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d");
      g.fillStyle = "#e6c2a6"; g.fillRect(0, 0, W, H);
      const cw = img.width * 0.74, sx = img.width * 0.12, sy = img.height * 0.07;   // výřez hlavy z fotky
      const fx = W * 0.25, fy = H * 0.52, fw = W * 0.34, fh = H * 0.78;
      g.save(); g.beginPath(); g.ellipse(fx, fy, fw / 2, fh / 2, 0, 0, Math.PI * 2); g.clip();
      g.drawImage(img, sx, sy, cw, cw * (fh / fw), fx - fw / 2, fy - fh / 2, fw, fh);
      g.restore();
      // měkký přechod okraje obličeje do kůže
      const gr = g.createRadialGradient(fx, fy, fw * 0.36, fx, fy, fw * 0.52);
      gr.addColorStop(0, "rgba(230,194,166,0)"); gr.addColorStop(1, "rgba(230,194,166,1)");
      g.save(); g.scale(1, fh / fw); g.fillStyle = gr; g.beginPath(); g.arc(fx, fy * fw / fh, fw * 0.52, 0, Math.PI * 2); g.fill(); g.restore();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
      head.position.y = 2.68;
      head.scale.set(0.95, 1.12, 0.95);
      director.add(head);
      director.children[1].visible = false;           // původní kulatá hlava
    };
    img.src = "reditel.jpg?v=1";
    // na stole před ním: mlíko, máslo, sůl
    const y = 1.22, z = 1.15;
    const milk = box(0.32, 0.6, 0.32, mat(0xf7f7f2), -0.45, y + 0.3, z);
    const milkTop = box(0.32, 0.12, 0.32, mat(0x1d5fbf), -0.45, y + 0.66, z);
    const butter = box(0.42, 0.16, 0.26, mat(0xf3d66b, { roughness: 0.4 }), 0.1, y + 0.08, z + 0.1);
    const butterPack = box(0.44, 0.04, 0.28, mat(0xc9a227, { metalness: 0.5 }), 0.1, y + 0.17, z + 0.1);
    const salt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.32, 12), mat(0xffffff, { roughness: 0.3 }));
    salt.position.set(0.55, y + 0.16, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc0c0c0, { metalness: 0.9, roughness: 0.2 }));
    cap.position.set(0.55, y + 0.32, z);
    director.add(milk, milkTop, butter, butterPack, salt, cap);
  })();
`;
  s = s.slice(0, A) + NEW + s.slice(E);
  fs.writeFileSync("ideon3d.mjs", s);
}
["konzole.html", "index.html"].forEach((f) => { let h = fs.readFileSync(f, "utf8"); h = h.replace(/ideon3d\.mjs\?v=\d+/, "ideon3d.mjs?v=13"); fs.writeFileSync(f, h); });
console.log("3d14:", s.indexOf("/* obličej 3d */") !== -1, s.indexOf("THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }))") === -1);
