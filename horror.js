// Aşağı doğru akan okunmaz yazılar ve garip resimler.
// Hiç resim dosyası yok: her şey tarayıcıda o an çiziliyor.
(() => {
  const screen = document.getElementById('void');
  const ctx = screen.getContext('2d');

  let W = 0, H = 0, unit = 1;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    return [c, c.getContext('2d')];
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    unit = Math.max(0.6, Math.min(W, H) / 800);
    screen.width = W * dpr;
    screen.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- okunmaz yazılar ---------- */

  const LETTERS = 'ABCDEFGHJKMNPRSTVWXZabdefghkmnqrstyz0147?!&§¶ØÞßÆ';
  const INKS = ['#d8d4cc', '#d8d4cc', '#9a968e', '#8e0b0b', '#b51414'];

  // Harflerin üstüne ve altına üst üste binen işaretler yığar.
  function corrupt(length) {
    let out = '';
    for (let i = 0; i < length; i++) {
      if (Math.random() < 0.12) { out += ' '; continue; }
      out += pick(LETTERS);
      const marks = Math.floor(rand(2, 9));
      for (let m = 0; m < marks; m++) out += String.fromCharCode(Math.floor(rand(0x300, 0x36f)));
    }
    return out;
  }

  function typedText(size, ink) {
    const text = corrupt(Math.floor(rand(5, 18)));
    const [c, g] = layer(size * text.length * 0.2 + size * 6, size * 4);
    g.font = `${size}px "Times New Roman", serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = ink;
    g.shadowColor = ink;
    g.shadowBlur = 6;
    g.fillText(text, c.width / 2, c.height / 2);
    // aynı yazının kaymış bir hayaleti
    g.globalAlpha = 0.35;
    g.fillText(text, c.width / 2 + rand(-6, 6), c.height / 2 + rand(-6, 6));
    return c;
  }

  // Hiçbir alfabeye ait olmayan, tırnakla kazınmış gibi işaretler.
  function scratchedText(size, ink) {
    const count = Math.floor(rand(4, 14));
    const [c, g] = layer(count * size * 0.7 + size, size * 2.4);
    g.strokeStyle = ink;
    g.lineCap = 'round';
    let x = size * 0.5;
    for (let i = 0; i < count; i++) {
      if (Math.random() < 0.15) { x += size * 0.5; continue; }
      const mid = c.height / 2 + rand(-4, 4);
      const strokes = Math.floor(rand(2, 5));
      for (let s = 0; s < strokes; s++) {
        g.lineWidth = rand(0.6, size / 11);
        g.beginPath();
        g.moveTo(x + rand(0, size * 0.6), mid + rand(-size, size) * 0.55);
        g.quadraticCurveTo(
          x + rand(-size * 0.3, size * 0.9), mid + rand(-size, size) * 0.7,
          x + rand(0, size * 0.6), mid + rand(-size, size) * 0.55);
        g.stroke();
      }
      if (Math.random() < 0.08) { // akan damla
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x + size * 0.3, mid);
        g.lineTo(x + size * 0.3 + rand(-2, 2), c.height - rand(0, size * 0.4));
        g.stroke();
      }
      x += size * 0.7;
    }
    return c;
  }

  /* ---------- garip resimler ---------- */

  function blot(g, x, y, rx, ry, inner, outer) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.65, inner);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function paintFace(g) {
    blot(g, 200, 250, rand(105, 140), rand(170, 215), '#b9b4a8', 'rgba(60,55,50,0)');
    const eyeY = rand(190, 225);
    const gap = rand(45, 70);
    for (const side of [-1, 1]) {
      const x = 200 + side * gap + rand(-8, 8);
      const y = eyeY + rand(-18, 18);
      blot(g, x, y, rand(26, 42), rand(24, 52), '#000', 'rgba(0,0,0,0)');
      if (Math.random() < 0.7) blot(g, x + rand(-5, 5), y + rand(-5, 5), 3.5, 3.5, '#fff', 'rgba(255,255,255,0)');
    }
    // fazla geniş açılmış ağız
    const mouthY = rand(330, 360);
    const mouthW = rand(28, 85);
    const mouthH = rand(16, 70);
    blot(g, 200, mouthY, mouthW, mouthH, '#050000', 'rgba(0,0,0,0)');
    if (Math.random() < 0.6) {
      g.fillStyle = '#a8a294';
      for (let x = 200 - mouthW * 0.6; x < 200 + mouthW * 0.6; x += 11) {
        g.fillRect(x, mouthY - mouthH * 0.55, rand(4, 8), rand(6, mouthH * 0.5));
      }
    }
  }

  function paintEye(g) {
    g.save();
    g.beginPath();
    g.moveTo(30, 250);
    g.quadraticCurveTo(200, rand(90, 160), 370, 250);
    g.quadraticCurveTo(200, rand(340, 410), 30, 250);
    g.clip();
    g.fillStyle = '#c9c2b4';
    g.fillRect(0, 0, 400, 500);
    g.strokeStyle = 'rgba(140,10,10,.8)';
    for (let i = 0; i < 40; i++) { // kan damarları
      let x = Math.random() < 0.5 ? 30 : 370;
      let y = rand(180, 320);
      g.lineWidth = rand(0.5, 2);
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (200 - x) * 0.14 + rand(-9, 9);
        y += (250 - y) * 0.1 + rand(-13, 13);
        g.lineTo(x, y);
      }
      g.stroke();
    }
    blot(g, 200, 250, 78, 78, '#4a0707', '#160000');
    blot(g, 200, 250, rand(14, 42), rand(30, 50), '#000', 'rgba(0,0,0,0)');
    blot(g, 175, 222, 9, 9, '#fff', 'rgba(255,255,255,0)');
    g.restore();
  }

  function paintDoorway(g) {
    g.fillStyle = '#8d887c';
    g.fillRect(105, 70, 190, 390);
    // kapıda duran, kolları fazla uzun biri
    g.fillStyle = g.strokeStyle = '#030303';
    const lean = rand(-25, 25);
    blot(g, 200 + lean, 165, 24, 34, '#030303', 'rgba(3,3,3,0)');
    g.beginPath();
    g.moveTo(185 + lean, 192);
    g.lineTo(215 + lean, 192);
    g.lineTo(232, 330);
    g.lineTo(168, 330);
    g.fill();
    g.lineCap = 'round';
    g.lineWidth = 11;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(200 + lean + side * 16, 205);
      g.quadraticCurveTo(200 + side * rand(55, 90), 300, 200 + side * rand(38, 80), rand(390, 440));
      g.stroke();
      g.beginPath();
      g.moveTo(200 + side * 16, 320);
      g.lineTo(200 + side * 24, 460);
      g.stroke();
    }
    for (const side of [-1, 1]) blot(g, 200 + lean + side * 8, 160, 3, 2, '#fff', 'rgba(255,255,255,0)');
  }

  function paintHand(g) {
    g.strokeStyle = '#a9a396';
    g.lineCap = 'round';
    const fingers = Math.random() < 0.5 ? 6 : 7; // olması gerekenden fazla
    for (let i = 0; i < fingers; i++) {
      const a = -Math.PI * 0.85 + (i / (fingers - 1)) * Math.PI * 0.7;
      let x = 200 + Math.cos(a) * 50;
      let y = 350 + Math.sin(a) * 50;
      let dir = a;
      for (let joint = 0; joint < 3; joint++) {
        const len = rand(45, 75);
        g.lineWidth = 27 - joint * 7;
        g.beginPath();
        g.moveTo(x, y);
        x += Math.cos(dir) * len;
        y += Math.sin(dir) * len;
        g.lineTo(x, y);
        g.stroke();
        dir += rand(-0.35, 0.35);
      }
    }
    blot(g, 200, 375, 72, 85, '#a9a396', 'rgba(80,75,70,0)');
  }

  // Resmi eski, bozuk bir fotoğrafa çevirir: kayan şeritler, kumlanma, çizikler.
  function makeImage() {
    const [clean, g] = layer(400, 500);
    pick([paintFace, paintFace, paintFace, paintEye, paintDoorway, paintHand])(g);

    const [c, d] = layer(400, 500);
    for (let y = 0; y < 500;) {
      const h = Math.floor(rand(3, 26));
      const shift = Math.random() < 0.18 ? rand(-34, 34) : rand(-3, 3);
      d.drawImage(clean, 0, y, 400, h, shift, y, 400, h);
      y += h;
    }
    d.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 7000; i++) {
      d.fillStyle = Math.random() < 0.65 ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.22)';
      d.fillRect(rand(0, 400), rand(0, 500), rand(1, 3), rand(1, 3));
    }
    d.strokeStyle = 'rgba(0,0,0,.6)';
    for (let i = 0; i < 14; i++) {
      const x = rand(0, 400);
      d.lineWidth = rand(0.4, 1.6);
      d.beginPath();
      d.moveTo(x, rand(0, 250));
      d.lineTo(x + rand(-30, 30), rand(250, 500));
      d.stroke();
    }
    return c;
  }

  /* ---------- sahne ---------- */

  const words = [];
  const images = [];

  // anywhere: açılışta ekran boş kalmasın diye her yere serpiştirir.
  function spawnWord(anywhere) {
    const depth = Math.random(); // 0 uzak, 1 yakın
    const size = Math.round((12 + depth * depth * 46) * unit);
    const ink = pick(INKS);
    const img = Math.random() < 0.5 ? typedText(size, ink) : scratchedText(size, ink);
    const from = pick(['top', 'top', 'left', 'right']);
    const w = {
      img,
      x: rand(-img.width * 0.3, W - img.width * 0.7),
      y: -img.height,
      vx: rand(-10, 10),
      vy: 25 + depth * 95,
      alpha: 0.2 + depth * 0.7,
      tilt: rand(-0.25, 0.25),
      shake: Math.random() < 0.25 ? rand(1, 4) : 0.4,
    };
    if (from !== 'top') {
      w.x = from === 'left' ? -img.width : W;
      w.y = rand(-img.height, H * 0.7);
      w.vx = (from === 'left' ? 1 : -1) * rand(30, 110);
    }
    if (anywhere) {
      w.x = rand(-img.width * 0.3, W - img.width * 0.7);
      w.y = rand(0, H);
    }
    words.push(w);
  }

  function spawnImage(anywhere) {
    const close = Math.random() < 0.12; // ara sıra yüzüne kadar gelen biri
    const h = close ? H * rand(1, 1.3) : H * rand(0.28, 0.55);
    const w = h * 0.8;
    images.push({
      img: makeImage(),
      w, h,
      x: close ? (W - w) / 2 : rand(-w * 0.2, W - w * 0.8),
      y: close ? -h * 0.15 : anywhere ? rand(0, H * 0.5) : rand(-h * 0.6, H * 0.4),
      vy: close ? 14 : rand(18, 50),
      age: anywhere ? 2 : 0,
      life: close ? rand(2.5, 4) : rand(5, 10),
      peak: close ? 0.5 : rand(0.45, 0.85),
    });
  }

  const [grain, grainCtx] = layer(256, 256);
  const noise = grainCtx.createImageData(256, 256);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = Math.random() * 255;
    noise.data[i + 3] = 22;
  }
  grainCtx.putImageData(noise, 0, 0);

  /* ---------- jumpscare ---------- */

  function paintScream() {
    const [c, g] = layer(800, 1000);
    blot(g, 400, 500, 340, 490, '#cfc9bb', 'rgba(50,40,35,0)');
    for (const side of [-1, 1]) {
      const x = 400 + side * 140 + rand(-15, 15);
      const y = 360 + rand(-25, 25);
      blot(g, x, y, rand(95, 115), rand(105, 135), '#000', 'rgba(0,0,0,0)');
      blot(g, x - side * 12, y + 8, 13, 13, '#fff', 'rgba(255,255,255,0)');
      g.strokeStyle = 'rgba(90,0,0,.85)'; // gözlerden akanlar
      for (let i = 0; i < 4; i++) {
        let dx = x + rand(-50, 50);
        let dy = y + 80;
        g.lineWidth = rand(3, 10);
        g.beginPath();
        g.moveTo(dx, dy);
        for (let s = 0; s < 5; s++) g.lineTo(dx += rand(-12, 12), dy += rand(20, 55));
        g.stroke();
      }
    }
    blot(g, 400, 720, 170, 230, '#0a0000', 'rgba(10,0,0,0)');
    g.fillStyle = '#d6ceb4';
    for (let x = 270; x < 530; x += 30) {
      const bite = Math.sin(((x - 250) / 300) * Math.PI) * 190;
      for (const [y, dir] of [[720 - bite, 1], [720 + bite, -1]]) { // sivri dişler
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 26, y);
        g.lineTo(x + rand(6, 20), y + dir * rand(35, 80));
        g.fill();
      }
    }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 22000; i++) {
      g.fillStyle = Math.random() < 0.65 ? 'rgba(0,0,0,.5)' : 'rgba(120,0,0,.3)';
      g.fillRect(rand(0, 800), rand(0, 1000), rand(1, 5), rand(1, 5));
    }
    return c;
  }

  const SCARE_LENGTH = 1.3;
  let scareIn = Infinity; // "gir"e basılana kadar korkutma yok
  let scare = null;

  function drawScare(dt) {
    scare.age += dt;
    const lunge = Math.min(1, scare.age / 0.14);
    const h = H * (0.5 + lunge * 0.75 + scare.age * 0.12);
    const w = h * 0.8;
    const jolt = 26 * unit;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#120000';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(scare.img, (W - w) / 2 + rand(-jolt, jolt), (H - h) / 2 + rand(-jolt, jolt), w, h);
    if (scare.age >= SCARE_LENGTH) { // aniden zifiri karanlık
      scare = null;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
    }
  }

  const gate = document.getElementById('gate');
  gate.addEventListener('click', () => {
    Sound.start();
    gate.hidden = true;
    scareIn = rand(9, 20);
  });

  const wanted = () =>Math.max(18, Math.min(55, Math.round(W * H / 32000)));
  while (words.length < wanted()) spawnWord(true);
  spawnImage(true);

  let last = performance.now();
  let nextImage = 2;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    scareIn -= dt;
    if (scareIn <= 0) {
      scare = { img: paintScream(), age: 0 };
      scareIn = rand(25, 55);
      Sound.scream();
    }
    if (scare) {
      drawScare(dt);
      requestAnimationFrame(frame);
      return;
    }

    // tam silmiyoruz; eski kareler iz bırakıyor
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(3,1,2,.5)';
    ctx.fillRect(0, 0, W, H);

    nextImage -= dt;
    if (nextImage <= 0 && images.length < 3) {
      spawnImage(false);
      nextImage = rand(1.5, 4.5);
    }

    for (let i = images.length - 1; i >= 0; i--) {
      const p = images[i];
      p.age += dt;
      p.y += p.vy * dt;
      if (p.age > p.life) { images.splice(i, 1); continue; }
      const fade = Math.min(1, p.age / 1.8, (p.life - p.age) / 1.2);
      const dim = Math.random() < 0.03 ? 0.5 : 1; // seyrek titreme
      ctx.globalAlpha = Math.max(0, fade) * p.peak * dim * 0.7;
      const jump = Math.random() < 0.025 ? rand(-18, 18) : 0;
      ctx.drawImage(p.img, p.x + jump, p.y, p.w, p.h);
    }

    while (words.length < wanted()) spawnWord(false);
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.vx *= 1 - 0.15 * dt;
      if (w.y > H + 20 || w.x < -w.img.width - 20 || w.x > W + 20) { words.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = w.alpha;
      ctx.translate(w.x + w.img.width / 2 + rand(-w.shake, w.shake), w.y + w.img.height / 2 + rand(-w.shake, w.shake));
      ctx.rotate(w.tilt);
      ctx.drawImage(w.img, -w.img.width / 2, -w.img.height / 2);
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    const ox = -Math.floor(rand(0, 256));
    const oy = -Math.floor(rand(0, 256));
    for (let x = ox; x < W; x += 256) {
      for (let y = oy; y < H; y += 256) ctx.drawImage(grain, x, y);
    }

    const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
