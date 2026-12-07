// Hikâyedeki çizimler: Misafir, üçgendeki göz, mühür, televizyon ve ipuçları.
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

  /* ---------- yerdeki mühür ---------- */

  const sigil = (() => {
    const [c, g] = layer(600, 600);
    g.translate(300, 300);
    g.strokeStyle = g.shadowColor = '#8a0d0d';
    g.shadowBlur = 10;
    g.lineCap = 'round';
    for (const r of [280, 245, 150]) {
      g.lineWidth = 3;
      g.beginPath();
      g.arc(rand(-3, 3), rand(-3, 3), r, 0, Math.PI * 2);
      g.stroke();
    }
    const points = Array.from({ length: 7 }, (_, i) => {
      const a = i / 7 * Math.PI * 2 - Math.PI / 2;
      return [Math.cos(a) * 245, Math.sin(a) * 245];
    });
    for (let i = 0; i <= 7; i++) stroke(g, 2.5, [points[(i * 3) % 7], points[((i + 1) * 3) % 7]]);
    for (let i = 0; i < 30; i++) {
      g.save();
      g.rotate(i / 30 * Math.PI * 2);
      for (let s = 0; s < 3; s++) stroke(g, 2, [[rand(-11, 11), -rand(250, 275)], [rand(-11, 11), -rand(250, 275)]]);
      g.restore();
    }
    return c;
  })();

  /* ---------- fişi olmayan televizyon ---------- */

  const [static_, staticCtx] = layer(160, 120);
  const pixels = staticCtx.createImageData(160, 120);

  function tv(g, x, y, w, time, alpha) {
    const h = w * 0.78;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x - w / 2, y - h / 2);
    g.strokeStyle = '#1b1612';
    g.lineCap = 'round';
    stroke(g, w * 0.012, [[w * 0.32, -w * 0.2], [w * 0.47, 0], [w * 0.68, -w * 0.24]]);
    g.fillStyle = '#1d140e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = Math.random() * 170;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v;
      pixels.data[i + 3] = 255;
    }
    staticCtx.putImageData(pixels, 0, 0);
    const sx = w * 0.07, sy = h * 0.09, sw = w * 0.68, sh = h * 0.8;
    g.drawImage(static_, sx, sy, sw, sh);
    g.save();
    g.beginPath();
    g.rect(sx, sy, sw, sh);
    g.clip();
    // karıncaların arasında yaklaşan Misafir
    const near = 0.9 + (time % 9) / 9;
    g.globalAlpha = alpha * (0.55 + 0.35 * Math.sin(time * 1.7));
    g.drawImage(guest, sx + sw * 0.5 - sh * near * 0.23, sy + sh * 0.12, sh * near * 0.467, sh * near);
    g.fillStyle = 'rgba(0,0,0,.35)';
    for (let row = sy + (time * 60) % 7; row < sy + sh; row += 7) g.fillRect(sx, row, sw, 2);
    g.restore();
    g.fillStyle = '#6b5a45';
    for (const k of [0.25, 0.45]) {
      g.beginPath();
      g.arc(w * 0.875, h * k, w * 0.035, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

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

  function poster(who) {
    const [c, g] = paper('#bfb497');
    g.font = 'bold 92px Impact, "Arial Black", sans-serif';
    g.fillText('KAYIP', 250, 108);
    g.fillStyle = '#4b463c';
    g.fillRect(120, 135, 260, 290);
    g.fillStyle = '#15130f';
    g.shadowColor = '#15130f';
    g.shadowBlur = 22;
    g.beginPath();
    g.ellipse(250, 255, 66, 82, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(250, 425, 118, 80, 0, Math.PI, 0);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#d9d2c0';
    for (let i = 0; i < 70; i++) stroke(g, 1.5, [[rand(195, 305), rand(228, 254)], [rand(195, 305), rand(228, 254)]]);
    g.fillStyle = '#171310';
    g.font = 'bold 40px "Courier New", monospace';
    g.fillText(who, 250, 482, 440);
    g.font = '23px "Courier New", monospace';
    g.fillText('En son bodrum kapısında', 250, 530);
    g.fillText('görüldü. 17 Kasım.', 250, 560);
    g.fillStyle = '#6e0a0a';
    g.font = 'bold 27px "Courier New", monospace';
    g.fillText('ARAMAYIN', 250, 612);
    return c;
  }

  function ledger(who) {
    const [c, g] = paper('#b8ac8c');
    eye(g, 250, 78, 56, { x: 250, y: 78 }, 1, 1, 0);
    g.textAlign = 'center';
    g.fillStyle = '#171310';
    g.font = 'bold 30px "Times New Roman", serif';
    g.fillText('BEKÇİLER DEFTERİ', 250, 160);
    g.strokeStyle = 'rgba(60,50,35,.5)';
    for (let y = 218; y < 620; y += 48) stroke(g, 1, [[30, y], [470, y]]);
    g.textAlign = 'left';
    g.font = '28px "Courier New", monospace';
    const names = ['1987  N. Taşkın', '1994  H. Demirel', '2003  S. Akgün', '2011  B. Yalçın', '2019  E. Soylu', '2025  K. Aral'];
    names.forEach((name, i) => {
      const y = 208 + i * 48;
      g.fillStyle = '#171310';
      g.fillText(name, 56, y);
      g.strokeStyle = '#6e0a0a';
      stroke(g, 3, [[50, y - 8 + rand(-4, 4)], [390, y - 10 + rand(-4, 4)]]);
    });
    g.fillStyle = '#8c0b0b';
    g.font = 'bold 44px "Courier New", monospace';
    g.fillText(`2026  ${who}`, 56, 502, 400);
    return c;
  }

  function drawing() {
    const [c, g] = paper('#cfc9b6');
    g.lineCap = g.lineJoin = 'round';
    const crayon = (color, width, points) => {
      g.strokeStyle = color;
      for (let pass = 0; pass < 3; pass++) {
        stroke(g, width / 2, points.map(([x, y]) => [x + rand(-4, 4), y + rand(-4, 4)]));
      }
    };
    crayon('#3a2a1c', 6, [[20, 90], [480, 90]]); // tavan
    crayon('#111', 12, [[300, 520], [305, 230], [290, 135], [370, 125]]);
    crayon('#111', 12, [[305, 520], [270, 590]]);
    crayon('#111', 12, [[305, 520], [345, 590]]);
    crayon('#111', 9, [[305, 260], [215, 420], [225, 560]]);
    crayon('#111', 9, [[305, 260], [400, 420], [390, 560]]);
    g.strokeStyle = '#111';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(400, 130, 34, 44, 1.5, 0, Math.PI * 2);
    g.stroke();
    crayon('#9a1111', 5, [[372, 132], [432, 128]]);
    crayon('#2440a0', 7, [[120, 480], [120, 550], [100, 590]]); // küçük çocuk
    crayon('#2440a0', 7, [[120, 550], [142, 590]]);
    crayon('#2440a0', 7, [[88, 520], [152, 512]]);
    g.beginPath();
    g.arc(120, 455, 25, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#7a0d0d';
    g.font = '30px "Comic Sans MS", "Segoe Print", cursive';
    g.fillText('boynu hiç düzelmiyor', 250, 625);
    return c;
  }

  // İpuçları oyuncunun adıyla, gerektiği anda çizilir.
  const clue = (kind, who) => ({ poster, ledger, drawing })[kind](who);

  return { guest, eye, sigil, tv, clue };
})();
