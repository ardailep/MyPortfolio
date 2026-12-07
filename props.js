// Hikâyedeki çizimler: Misafir, üçgendeki göz, fenerli yabancı ve ipuçları.
const Props = (() => {
  const rand = (a, b) => a + Math.random() * (b - a);

  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  function stroke(g, width, points) {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(...points[0]);
    points.slice(1).forEach(p => g.lineTo(...p));
    g.stroke();
  }

  /* ---------- Misafir ---------- */

  const guest = (() => {
    const [c, g] = layer(420, 900);
    g.lineCap = g.lineJoin = 'round';
    g.fillStyle = g.strokeStyle = g.shadowColor = '#020202';
    g.shadowBlur = 12;

    // sırtından çıkan kuru dallar
    (function branch(x, y, angle, length, width, depth) {
      const nx = x + Math.cos(angle) * length, ny = y + Math.sin(angle) * length;
      stroke(g, width, [[x, y], [nx, ny]]);
      if (!depth) return;
      branch(nx, ny, angle - rand(0.3, 0.8), length * 0.74, width * 0.65, depth - 1);
      branch(nx, ny, angle + rand(0.3, 0.8), length * 0.68, width * 0.65, depth - 1);
    })(185, 300, -2.05, 82, 10, 4);

    // yere kadar yırtık, ıslak bir örtü
    g.beginPath();
    g.moveTo(165, 250);
    g.bezierCurveTo(105, 280, 140, 520, 105, 790);
    for (let x = 105; x < 300; x += 15) g.lineTo(x + 7, rand(690, 760)), g.lineTo(x + 15, rand(780, 850));
    g.bezierCurveTo(268, 520, 312, 285, 255, 250);
    g.quadraticCurveTo(210, 215, 165, 250);
    g.fill();

    stroke(g, 17, [[162, 270], [92, 440], [112, 650], [78, 800]]);
    stroke(g, 17, [[258, 270], [330, 430], [305, 640], [345, 815]]);
    for (const [x, y] of [[78, 800], [345, 815]]) {
      for (let i = -2; i <= 2; i++) stroke(g, 5, [[x, y], [x + i * 13, y + 40], [x + i * 17, y + 88 - Math.abs(i) * 7]]);
    }
    stroke(g, 16, [[175, 760], [168, 890]]);
    stroke(g, 16, [[245, 760], [256, 890]]);

    // yana kırılmış boyun
    g.lineWidth = 24;
    g.beginPath();
    g.moveTo(210, 250);
    g.bezierCurveTo(205, 120, 215, 80, 285, 125);
    g.stroke();

    // yatık kafa: göz yok, sadece dikilmiş bir yarık
    g.save();
    g.translate(305, 152);
    g.rotate(1.75);
    g.shadowBlur = 8;
    const skin = g.createRadialGradient(-8, -10, 4, 0, 0, 58);
    skin.addColorStop(0, '#d2cbbc');
    skin.addColorStop(0.7, '#8c857a');
    skin.addColorStop(1, '#262320');
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(0, 0, 40, 56, 0, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#2a0404';
    stroke(g, 6, [[1, -30], [-3, -5], [3, 18], [0, 42]]);
    g.strokeStyle = '#0c0a09';
    for (let y = -24; y < 40; y += 9) stroke(g, 2, [[-9, y + rand(-3, 3)], [9, y + rand(-3, 3)]]);
    g.restore();
    return c;
  })();

  /* ---------- üçgendeki göz ---------- */

  // look: gözün baktığı nokta, open: 0 kapalı, 1 açık
  function eye(g, x, y, size, look, open, alpha, time) {
    const top = [x, y - size * 0.62];
    const left = [x - size * 0.6, y + size * 0.42];
    const right = [x + size * 0.6, y + size * 0.42];
    g.save();
    g.globalAlpha = alpha;
    g.lineCap = 'round';
    g.strokeStyle = '#8d7a3f';
    g.shadowColor = '#c9a94d';
    g.shadowBlur = 18;

    for (let i = 0; i < 28; i++) { // ışınlar
      const a = i / 28 * Math.PI * 2 + time * 0.03;
      const from = size * (0.74 + (i % 2) * 0.05);
      stroke(g, 1.2, [[x + Math.cos(a) * from, y + Math.sin(a) * from], [x + Math.cos(a) * size * 1.02, y + Math.sin(a) * size * 1.02]]);
    }
    g.fillStyle = 'rgba(8,6,3,.75)';
    g.beginPath();
    g.moveTo(...top);
    g.lineTo(...left);
    g.lineTo(...right);
    g.closePath();
    g.fill();
    g.lineWidth = size * 0.022;
    g.stroke();
    g.shadowBlur = 0;
    for (let i = 1; i <= 4; i++) { // taş sıraları
      const row = y + size * (0.42 - i * 0.06);
      const half = size * 0.6 * (row - top[1]) / (size * 1.04);
      stroke(g, 1, [[x - half, row], [x + half, row]]);
    }

    const w = size * 0.28, h = size * 0.16 * open, cy = y - size * 0.02;
    g.beginPath();
    g.moveTo(x - w, cy);
    g.quadraticCurveTo(x, cy - h * 2, x + w, cy);
    g.quadraticCurveTo(x, cy + h * 2, x - w, cy);
    g.save();
    g.clip();
    g.fillStyle = '#cfc5a8';
    g.fillRect(x - w, cy - w, w * 2, w * 2);
    const dx = look.x - x, dy = look.y - cy, far = Math.hypot(dx, dy) || 1;
    const ix = x + dx / far * Math.min(far, w * 0.35), iy = cy + dy / far * Math.min(far, size * 0.05);
    g.fillStyle = '#5d0d08';
    g.beginPath();
    g.arc(ix, iy, size * 0.1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#000';
    g.beginPath();
    g.ellipse(ix, iy, size * 0.022, size * 0.07, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.lineWidth = size * 0.016;
    g.stroke();
    g.restore();
  }

  /* ---------- fenerli yabancı ---------- */

  const stranger = (() => {
    const [c, g] = layer(420, 900);
    g.lineCap = g.lineJoin = 'round';
    g.fillStyle = g.strokeStyle = g.shadowColor = '#030303';
    g.shadowBlur = 12;
    g.beginPath(); // şapka
    g.ellipse(205, 178, 82, 17, -0.05, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(165, 175);
    g.quadraticCurveTo(168, 100, 207, 112);
    g.quadraticCurveTo(250, 104, 246, 172);
    g.fill();
    g.beginPath(); // kafa
    g.ellipse(206, 215, 40, 46, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath(); // uzun palto
    g.moveTo(150, 265);
    g.quadraticCurveTo(206, 235, 262, 265);
    g.quadraticCurveTo(292, 420, 312, 700);
    g.lineTo(100, 700);
    g.quadraticCurveTo(122, 420, 150, 265);
    g.fill();
    stroke(g, 52, [[172, 690], [166, 890]]);
    stroke(g, 52, [[244, 690], [254, 890]]);
    stroke(g, 34, [[155, 285], [112, 430], [118, 555]]);
    stroke(g, 34, [[258, 285], [322, 390], [338, 478]]);
    // elindeki gaz lambası
    const glow = g.createRadialGradient(342, 545, 4, 342, 545, 78);
    glow.addColorStop(0, 'rgba(255,214,130,1)');
    glow.addColorStop(0.2, 'rgba(235,160,60,.75)');
    glow.addColorStop(1, 'rgba(235,160,60,0)');
    g.shadowBlur = 0;
    g.fillStyle = glow;
    g.fillRect(264, 467, 156, 156);
    stroke(g, 4, [[338, 480], [318, 520], [366, 520], [338, 480]]);
    stroke(g, 5, [[320, 520], [320, 575], [364, 575], [364, 520]]);
    return c;
  })();

  /* ---------- ipuçları ---------- */

  function paper(color) {
    const [c, g] = layer(500, 640);
    g.fillStyle = color;
    g.fillRect(0, 0, 500, 640);
    for (let i = 0; i < 40; i++) {
      const x = rand(0, 500), y = rand(0, 640), r = rand(10, 90);
      const stain = g.createRadialGradient(x, y, 0, x, y, r);
      stain.addColorStop(0, 'rgba(80,55,25,.16)');
      stain.addColorStop(1, 'rgba(80,55,25,0)');
      g.fillStyle = stain;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.textAlign = 'center';
    g.fillStyle = g.strokeStyle = '#171310';
    return [c, g];
  }

  // Gerçek belge sanılmasın diye hepsinin köşesine "temsilî" yazılır.
  function mark(g) {
    g.textAlign = 'right';
    g.fillStyle = '#6e0a0a';
    g.font = 'italic 20px "Times New Roman", serif';
    g.fillText('temsilî', 482, 624);
  }

  function newspaper() {
    const [c, g] = paper('#b9ad90');
    g.font = 'bold 66px "Times New Roman", serif';
    g.fillText('MÜNCHEN', 250, 82);
    stroke(g, 4, [[24, 102], [476, 102]]);
    g.font = '22px "Times New Roman", serif';
    g.fillText('März 1922', 250, 132);
    stroke(g, 2, [[24, 146], [476, 146]]);
    g.fillStyle = '#565044';
    g.fillRect(262, 172, 208, 150);
    g.fillStyle = 'rgba(30,24,18,.65)';
    for (const x of [30, 262]) {
      for (let y = x === 30 ? 176 : 350; y < 592; y += 14) {
        let at = x;
        while (at < x + 200) {
          const w = Math.min(rand(8, 34), x + 208 - at);
          g.fillRect(at, y, w, 5);
          at += w + 6;
        }
      }
    }
    mark(g);
    return c;
  }

  // kardaki izler: ormandan kapıya, geri dönüşü yok (eski bir gece fotoğrafı gibi)
  function tracks() {
    const [c, g] = paper('#8f979c');
    for (let i = 0; i < 9000; i++) { // karın pürüzü
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(40,50,60,.14)';
      g.fillRect(rand(0, 500), rand(150, 640), rand(1, 4), rand(1, 3));
    }
    const sky = g.createLinearGradient(0, 0, 0, 220);
    sky.addColorStop(0, '#10161c');
    sky.addColorStop(1, '#4a535a');
    g.fillStyle = sky;
    g.fillRect(0, 0, 500, 190);
    for (const [shade, base, tall] of [['#222b2e', 188, 120], ['#0b0f0f', 215, 150]]) { // iki sıra çam
      g.fillStyle = shade;
      for (let x = -30; x < 520; x += rand(16, 32)) {
        const height = rand(tall * 0.55, tall);
        for (let k = 0; k < 4; k++) {
          const y = base - height + k * height * 0.22;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x - 8 - k * 5, y + height * 0.34);
          g.lineTo(x + 8 + k * 5, y + height * 0.34);
          g.fill();
        }
      }
    }
    for (let i = 0; i < 15; i++) { // uzaktan yakına büyüyen bot izleri
      const t = i / 14;
      const size = 0.45 + t * 0.75;
      g.save();
      g.translate(110 + t * 150 + (i % 2 ? 15 : -15) * size, 222 + t * t * 120 + t * 175);
      g.rotate(-0.4 + rand(-0.1, 0.1));
      g.scale(size, size);
      for (const [dy, rx, ry, color] of [[-6, 10, 15, '#2c343c'], [17, 8, 8, '#2c343c'], [-9, 7, 11, '#3f4a53']]) {
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(0, dy, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
    g.fillStyle = '#231b15'; // ahşap duvar ve kilidi kırık kapı
    g.fillRect(190, 505, 270, 135);
    g.strokeStyle = '#100c09';
    for (let x = 200; x < 460; x += 22) stroke(g, 3, [[x, 505], [x + rand(-3, 3), 640]]);
    g.fillStyle = '#050403';
    g.fillRect(235, 522, 76, 118);
    g.strokeStyle = '#9c9488';
    stroke(g, 4, [[318, 575], [330, 584], [322, 600]]);
    const shade = g.createRadialGradient(250, 330, 120, 250, 330, 440);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,.65)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 500, 640);
    mark(g);
    return c;
  }

  function school() {
    const [c, g] = paper('#c4bca4');
    g.font = 'bold 36px "Times New Roman", serif';
    g.fillText('SINIF YOKLAMASI', 250, 74);
    g.font = '24px "Times New Roman", serif';
    g.fillText('Nisan 1922', 250, 112);
    g.strokeStyle = 'rgba(60,50,35,.55)';
    for (let y = 160; y <= 560; y += 50) stroke(g, 1, [[30, y], [470, y]]);
    stroke(g, 1, [[300, 130], [300, 560]]);
    stroke(g, 1, [[385, 130], [385, 560]]);
    g.strokeStyle = '#3a3128';
    for (let y = 148; y < 550; y += 50) {
      if (y === 348) continue;
      stroke(g, 2, Array.from({ length: 18 }, (_, i) => [48 + i * rand(8, 11), y + rand(-7, 5)]));
      for (const x of [336, 421]) stroke(g, 3, [[x - 8, y - 2], [x - 2, y + 6], [x + 12, y - 12]]);
    }
    g.textAlign = 'left';
    g.fillStyle = '#171310';
    g.font = '27px "Courier New", monospace';
    g.fillText('Cäzilia G.', 48, 350);
    g.textAlign = 'center';
    g.fillStyle = '#8c0b0b';
    g.font = 'bold 24px "Courier New", monospace';
    for (const x of [343, 428]) g.fillText('yok', x, 349);
    mark(g);
    return c;
  }

  const clue = kind => ({ newspaper, tracks, school })[kind]();

  return { guest, stranger, eye, clue };
})();
