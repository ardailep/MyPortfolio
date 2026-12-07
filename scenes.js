// Hikâyenin mekânları. Sabit kısım bir kez çizilip saklanır, hareket edenler her karede eklenir.
const Scenes = (() => {
  const rand = (a, b) => a + Math.random() * (b - a);

  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  function gradient(g, y0, y1, stops) {
    const fill = g.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([at, color]) => fill.addColorStop(at, color));
    return fill;
  }

  function glow(g, x, y, r, color, alpha = 1) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, `rgba(${color},${alpha})`);
    fill.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = fill;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function poly(g, color, points) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(...points[0]);
    points.slice(1).forEach(p => g.lineTo(...p));
    g.closePath();
    g.fill();
  }

  function ridge(g, W, color, base, height, step) {
    const points = [[0, base]];
    for (let x = 0; x <= W + step; x += step) points.push([x, base - rand(height * 0.35, height)]);
    points.push([W + step, base]);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i], [nx, ny] = points[i + 1];
      g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    g.lineTo(W, base);
    g.fill();
  }

  function stars(g, W, H, count) {
    for (let i = 0; i < count; i++) {
      g.fillStyle = `rgba(215,225,240,${rand(0.15, 0.8)})`;
      g.fillRect(rand(0, W), rand(0, H), rand(0.6, 1.7), rand(0.6, 1.7));
    }
  }

  function tree(g, x, y, size, color) {
    g.strokeStyle = color;
    g.lineCap = 'round';
    (function branch(bx, by, angle, length, width, depth) {
      const nx = bx + Math.cos(angle) * length, ny = by + Math.sin(angle) * length;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(nx, ny);
      g.stroke();
      if (!depth) { // yaprak kümesi
        g.fillStyle = color;
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          g.ellipse(nx + rand(-1, 1) * size * 0.09, ny + rand(-1, 1) * size * 0.06, size * rand(0.02, 0.055), size * rand(0.015, 0.035), rand(0, 3), 0, Math.PI * 2);
          g.fill();
        }
        return;
      }
      branch(nx, ny, angle - rand(0.35, 0.8), length * 0.75, width * 0.65, depth - 1);
      branch(nx, ny, angle + rand(0.35, 0.8), length * 0.72, width * 0.65, depth - 1);
    })(x, y, -Math.PI / 2 + rand(-0.15, 0.15), size * 0.34, size * 0.08, 4);
  }

  // 1960'ların uzun kasalı arabası; (x, y) tekerleklerin yere değdiği orta nokta
  function car(g, x, y, w, { body = '#07080a', dir = 1, heads = 0, taxi = false } = {}) {
    g.save();
    g.translate(x, y);
    g.scale(dir * w / 200, w / 200);
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-100, -14);
    g.lineTo(-98, -34);
    g.lineTo(-62, -37);
    g.quadraticCurveTo(-46, -62, -24, -63);
    g.lineTo(24, -63);
    g.quadraticCurveTo(40, -58, 52, -39);
    g.lineTo(96, -33);
    g.quadraticCurveTo(102, -26, 100, -14);
    g.lineTo(78, -12);
    g.arc(60, -12, 18, 0, Math.PI, true);
    g.lineTo(-42, -12);
    g.arc(-60, -12, 18, 0, Math.PI, true);
    g.fill();
    g.fillStyle = 'rgba(95,115,140,.35)';
    poly(g, g.fillStyle, [[-52, -39], [-36, -56], [-22, -57], [-6, -57], [-6, -39]]);
    poly(g, g.fillStyle, [[0, -57], [24, -57], [34, -52], [43, -39], [0, -39]]);
    g.fillStyle = '#030303';
    for (let i = 0; i < heads; i++) {
      g.beginPath();
      g.arc(-24 + i * 38, -47, 7.5, 0, Math.PI * 2);
      g.fill();
      g.fillRect(-33 + i * 38, -42, 18, 4);
    }
    for (const wheel of [-60, 60]) {
      g.fillStyle = '#020202';
      g.beginPath();
      g.arc(wheel, -13, 14, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3a3d42';
      g.beginPath();
      g.arc(wheel, -13, 6, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(180,190,205,.3)';
    g.fillRect(-98, -24, 196, 1.5);
    g.fillStyle = '#6d1410';
    g.fillRect(-101, -31, 4, 9);
    if (taxi) {
      g.fillStyle = '#d9c46a';
      g.fillRect(-12, -73, 26, 10);
      g.fillStyle = '#161207';
      g.font = 'bold 8px Arial';
      g.textAlign = 'center';
      g.scale(dir, 1);
      g.fillText('TAXI', dir, -65);
    }
    g.restore();
  }

  function ground(g, W, H, y, color) {
    g.fillStyle = color;
    g.fillRect(0, y, W, H - y);
    for (let i = 0; i < W * 4; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(170,170,160,.09)' : 'rgba(0,0,0,.3)';
      g.fillRect(rand(0, W), y + Math.pow(Math.random(), 1.6) * (H - y), rand(1, 4), rand(1, 2));
    }
  }

  /* ---------- sabit çizimler ---------- */

  const PAINT = {
    road(g, W, H, u) {
      g.fillStyle = gradient(g, 0, H * 0.7, [[0, '#04060c'], [1, '#1b2740']]);
      g.fillRect(0, 0, W, H);
      stars(g, W, H * 0.55, W / 5);
      glow(g, W * 0.82, H * 0.17, u * 150, '170,190,225', 0.35);
      g.fillStyle = '#dfe4ee';
      g.beginPath();
      g.arc(W * 0.82, H * 0.17, u * 24, 0, Math.PI * 2);
      g.fill();
      ridge(g, W, '#131a2a', H * 0.68, H * 0.24, W / 5);
      ridge(g, W, '#090d16', H * 0.74, H * 0.16, W / 7);
      ground(g, W, H, H * 0.72, '#13151a');
      poly(g, '#1d2027', [[0, H * 0.83], [W, H * 0.79], [W, H], [0, H]]);
      g.strokeStyle = 'rgba(190,170,90,.45)';
      g.lineWidth = u * 5;
      g.setLineDash([u * 50, u * 40]);
      g.beginPath();
      g.moveTo(0, H * 0.93);
      g.lineTo(W, H * 0.89);
      g.stroke();
      g.setLineDash([]);
      for (let x = W * 0.02; x < W; x += W * 0.055) { // çit direkleri
        g.fillStyle = '#05070b';
        g.fillRect(x, H * 0.7, u * 5, H * 0.045);
      }
      tree(g, W * 0.08, H * 0.75, H * 0.36, '#04060a');
    },

    park(g, W, H, u) {
      g.fillStyle = gradient(g, 0, H * 0.7, [[0, '#05060b'], [1, '#211d2c']]);
      g.fillRect(0, 0, W, H);
      stars(g, W, H * 0.4, W / 9);
      ridge(g, W, '#100f18', H * 0.66, H * 0.18, W / 6);
      for (let i = 0; i < 9; i++) tree(g, W * (i / 8) + rand(-30, 30), H * 0.69, H * rand(0.22, 0.34), '#07070c');
      ground(g, W, H, H * 0.68, '#17181d');
      g.strokeStyle = 'rgba(210,210,200,.22)';
      g.lineWidth = u * 4;
      for (let x = -W * 0.2; x < W * 1.2; x += W * 0.16) {
        g.beginPath();
        g.moveTo(x + W * 0.05, H * 0.72);
        g.lineTo(x - W * 0.05, H * 0.92);
        g.stroke();
      }
      g.fillStyle = '#0a0b0e'; // sokak lambası
      g.fillRect(W * 0.2, H * 0.18, u * 9, H * 0.56);
      g.fillRect(W * 0.2, H * 0.18, u * 52, u * 8);
    },

    booth(g, W, H, u) {
      g.fillStyle = gradient(g, 0, H, [[0, '#05070c'], [1, '#161a22']]);
      g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += W / 6) { // karanlık dükkân cepheleri
        const top = H * rand(0.22, 0.42);
        g.fillStyle = '#0b0d13';
        g.fillRect(x, top, W / 6 - u * 6, H * 0.82 - top);
        g.fillStyle = 'rgba(120,140,170,.12)';
        for (let i = 0; i < 3; i++) g.fillRect(x + u * 16 + i * W * 0.045, top + u * 30, W * 0.028, H * 0.07);
      }
      ground(g, W, H, H * 0.82, '#14161b');
      const bw = Math.min(W * 0.32, H * 0.34), bh = H * 0.6, x = W * 0.5 - bw / 2, y = H * 0.24;
      glow(g, W * 0.5, y + bh * 0.4, bh * 1.1, '190,215,200', 0.28);
      g.fillStyle = 'rgba(150,190,175,.2)';
      g.fillRect(x, y, bw, bh);
      g.strokeStyle = '#1b2321';
      g.lineWidth = u * 10;
      g.strokeRect(x, y, bw, bh);
      g.lineWidth = u * 5;
      for (const k of [0.33, 0.66]) {
        g.beginPath();
        g.moveTo(x + bw * k, y);
        g.lineTo(x + bw * k, y + bh);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(x, y + bh * 0.55);
      g.lineTo(x + bw, y + bh * 0.55);
      g.stroke();
      g.fillStyle = '#e9efdf';
      g.fillRect(x, y - bh * 0.1, bw, bh * 0.09);
      g.fillStyle = '#17201c';
      g.font = `bold ${bh * 0.058}px Arial`;
      g.textAlign = 'center';
      g.fillText('TELEPHONE', W * 0.5, y - bh * 0.035);
      g.fillStyle = '#101514'; // ankesörlü telefon
      g.fillRect(W * 0.5 - bw * 0.17, y + bh * 0.2, bw * 0.34, bh * 0.27);
      g.fillStyle = '#5d6864';
      g.beginPath();
      g.arc(W * 0.5, y + bh * 0.36, bw * 0.08, 0, Math.PI * 2);
      g.fill();
    },

    desk(g, W, H, u) {
      g.fillStyle = '#0b0807';
      g.fillRect(0, 0, W, H);
      const wx = W * 0.62, wy = H * 0.06, ww = W * 0.26, wh = H * 0.42;
      g.fillStyle = gradient(g, wy, wy + wh, [[0, '#0c1424'], [1, '#243252']]); // gece penceresi
      g.fillRect(wx, wy, ww, wh);
      g.fillStyle = '#0b0807';
      for (const k of [0.5]) g.fillRect(wx + ww * k - u * 3, wy, u * 6, wh);
      g.fillRect(wx, wy + wh * 0.5 - u * 3, ww, u * 6);
      poly(g, '#2a1a10', [[0, H * 0.62], [W, H * 0.62], [W, H], [0, H]]);
      g.strokeStyle = 'rgba(0,0,0,.35)';
      g.lineWidth = u * 2;
      for (let y = H * 0.65; y < H; y += H * 0.045) {
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(W * 0.3, y + rand(-8, 8), W * 0.7, y + rand(-8, 8), W, y);
        g.stroke();
      }
      const tx = W * 0.3, ty = H * 0.66, s = Math.min(W, H * 1.6) / 1000; // daktilo
      g.fillStyle = '#d8d0bb';
      g.fillRect(tx - 70 * s, ty - 175 * s, 140 * s, 130 * s);
      g.fillStyle = 'rgba(30,25,20,.6)';
      for (let y = ty - 155 * s; y < ty - 70 * s; y += 14 * s) g.fillRect(tx - 55 * s, y, rand(60, 110) * s, 3 * s);
      poly(g, '#15171a', [[tx - 120 * s, ty - 62 * s], [tx + 120 * s, ty - 62 * s], [tx + 150 * s, ty + 45 * s], [tx - 150 * s, ty + 45 * s]]);
      g.fillStyle = '#9aa0a6';
      for (let r = 0; r < 4; r++) {
        for (let i = 0; i < 11; i++) {
          g.beginPath();
          g.arc(tx + (i - 5) * (20 + r) * s + r * 4 * s, ty - 30 * s + r * 20 * s, 6 * s, 0, Math.PI * 2);
          g.fill();
        }
      }
      for (const [x, y, a] of [[0.55, 0.72, -0.2], [0.66, 0.8, 0.14], [0.12, 0.82, 0.3]]) { // zarflar
        g.save();
        g.translate(W * x, H * y);
        g.rotate(a);
        g.fillStyle = '#c9bd9f';
        g.fillRect(-90 * s, -55 * s, 180 * s, 110 * s);
        g.strokeStyle = '#7b6f58';
        g.lineWidth = 2 * s;
        g.beginPath();
        g.moveTo(-90 * s, -55 * s);
        g.lineTo(0, 10 * s);
        g.lineTo(90 * s, -55 * s);
        g.stroke();
        g.restore();
      }
    },

    lake(g, W, H, u) {
      g.fillStyle = gradient(g, 0, H * 0.52, [[0, '#1c2440'], [0.6, '#8a4f4a'], [1, '#e0995c']]);
      g.fillRect(0, 0, W, H * 0.55);
      glow(g, W * 0.32, H * 0.46, u * 260, '255,195,120', 0.75);
      ridge(g, W, '#4a2f3c', H * 0.54, H * 0.2, W / 5);
      ridge(g, W, '#2a1d29', H * 0.55, H * 0.1, W / 8);
      g.fillStyle = gradient(g, H * 0.55, H * 0.76, [[0, '#9a6350'], [1, '#1d2236']]);
      g.fillRect(0, H * 0.55, W, H * 0.22);
      ground(g, W, H, H * 0.75, '#2b2116');
      for (let i = 0; i < W / 3; i++) { // kuru otlar
        const x = rand(0, W), y = rand(H * 0.76, H);
        g.strokeStyle = `rgba(${150 + rand(-30, 40)},120,70,.35)`;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + rand(-5, 5), y - rand(5, 18) * u);
        g.stroke();
      }
      poly(g, '#612a24', [[W * 0.38, H * 0.84], [W * 0.54, H * 0.83], [W * 0.58, H * 0.89], [W * 0.36, H * 0.9]]); // piknik örtüsü
      tree(g, W * 0.1, H * 0.78, H * 0.55, '#100b10');
      tree(g, W * 0.9, H * 0.8, H * 0.62, '#0d090e');
    },

    city(g, W, H, u) {
      g.fillStyle = gradient(g, 0, H * 0.7, [[0, '#090b13'], [1, '#2c2f3b']]);
      g.fillRect(0, 0, W, H);
      for (let x = -20; x < W;) { // bitişik eski evler
        const w = rand(0.11, 0.17) * W, top = H * rand(0.2, 0.34);
        g.fillStyle = `hsl(${rand(205, 260)},16%,${rand(7, 12)}%)`;
        g.fillRect(x, top, w, H * 0.72 - top);
        poly(g, g.fillStyle, [[x, top], [x + w / 2, top - H * 0.07], [x + w, top]]);
        for (let wy = top + H * 0.04; wy < H * 0.62; wy += H * 0.11) {
          for (let wx = x + w * 0.14; wx < x + w * 0.8; wx += w * 0.32) {
            g.fillStyle = Math.random() < 0.14 ? 'rgba(235,190,110,.75)' : 'rgba(110,130,165,.14)';
            g.fillRect(wx, wy, w * 0.18, H * 0.065);
          }
        }
        x += w + 3;
      }
      ground(g, W, H, H * 0.72, '#15161c');
      g.fillStyle = '#23252d';
      g.fillRect(0, H * 0.72, W, H * 0.03);
      g.fillStyle = '#090a0d';
      g.fillRect(W * 0.78, H * 0.22, u * 9, H * 0.55);
    },
  };

  const cache = new Map();

  // car: arabanın gelişi (0 yok → 1 durdu); flash: far parlaklığı
  function draw(ctx, name, W, H, time, state) {
    const paint = PAINT[name];
    if (!paint) {
      ctx.fillStyle = '#030303';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const u = Math.max(0.5, Math.min(W, H) / 800);
    const key = `${name} ${W}x${H}`;
    if (!cache.has(key)) {
      const [c, g] = layer(W, H);
      paint(g, W, H, u);
      cache.set(key, c);
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(cache.get(key), 0, 0);
    const cw = Math.min(W * 0.3, H * 0.52);
    const arrive = state.car;
    const ease = 1 - Math.pow(1 - arrive, 3);

    if (name === 'road' || name === 'park') {
      const gy = name === 'road' ? H * 0.8 : H * 0.79;
      car(ctx, W * 0.64, gy, cw, { heads: 2 });
      if (arrive > 0) { // yan taraftan gelen ikinci araba, farları açık
        const x = -cw + (W * 0.24 + cw) * ease;
        const beam = ctx.createLinearGradient(x + cw * 0.5, 0, x + cw * 3, 0);
        beam.addColorStop(0, 'rgba(255,240,200,.5)');
        beam.addColorStop(1, 'rgba(255,240,200,0)');
        poly(ctx, beam, [[x + cw * 0.48, gy - cw * 0.14], [x + cw * 3, gy - cw * 0.55], [x + cw * 3, gy + cw * 0.12]]);
        car(ctx, x, gy + H * 0.012, cw, {});
        glow(ctx, x + cw * 0.49, gy - cw * 0.12, cw * 0.28, '255,245,215', 0.95);
      }
    }
    if (name === 'park') {
      const on = Math.sin(time * 1.3) + Math.sin(time * 7.7) > -1.4 ? 1 : 0.35;
      const x = W * 0.2 + u * 50, y = H * 0.19;
      const cone = ctx.createLinearGradient(0, y, 0, H * 0.82);
      cone.addColorStop(0, `rgba(255,205,130,${0.38 * on})`);
      cone.addColorStop(1, 'rgba(255,205,130,0)');
      poly(ctx, cone, [[x - u * 10, y], [x + u * 10, y], [x + H * 0.22, H * 0.82], [x - H * 0.22, H * 0.82]]);
      glow(ctx, x, y + u * 8, u * 46, '255,225,170', on);
    }
    if (name === 'booth') { // sallanan ahize
      const bh = H * 0.6, sway = Math.sin(time * 2.1) * 0.22;
      ctx.save();
      ctx.translate(W * 0.5 - bh * 0.09, H * 0.24 + bh * 0.4);
      ctx.rotate(sway);
      ctx.strokeStyle = '#0c100f';
      ctx.lineWidth = u * 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-bh * 0.07, bh * 0.14, 0, bh * 0.26);
      ctx.stroke();
      ctx.lineWidth = u * 15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-bh * 0.012, bh * 0.27);
      ctx.quadraticCurveTo(bh * 0.04, bh * 0.32, -bh * 0.012, bh * 0.38);
      ctx.stroke();
      ctx.restore();
    }
    if (name === 'desk') {
      glow(ctx, W * 0.42, H * 0.56, H * 0.62, '255,190,100', 0.27 + Math.sin(time * 13) * 0.008);
      ctx.strokeStyle = 'rgba(170,195,235,.28)'; // camdaki yağmur
      ctx.lineWidth = 1;
      for (let i = 0; i < 45; i++) {
        const x = W * 0.62 + ((i * 73.7) % (W * 0.26));
        const y = H * 0.06 + ((i * 131 + time * 420) % (H * 0.39));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 2, y + H * 0.025);
        ctx.stroke();
      }
    }
    if (name === 'lake') {
      for (let i = 0; i < 70; i++) { // sudaki pırıltılar
        const k = (i * 37) % 100 / 100;
        const y = H * 0.56 + k * H * 0.18;
        const x = W * 0.32 + Math.sin(i * 12.9) * W * (0.05 + k * 0.28);
        const a = Math.max(0, Math.sin(time * 2 + i * 1.7)) * (0.6 - k * 0.4);
        ctx.fillStyle = `rgba(255,205,140,${a})`;
        ctx.fillRect(x, y, u * (8 + k * 30), u * 2);
      }
    }
    if (name === 'city') {
      glow(ctx, W * 0.78, H * 0.23, u * 130, '255,215,150', 0.65);
      if (arrive > 0) {
        const x = W + cw - (W * 0.4 + cw) * ease;
        car(ctx, x, H * 0.82, cw, { body: '#8d7420', dir: -1, taxi: true, heads: 2 });
        glow(ctx, x - cw * 0.49, H * 0.82 - cw * 0.12, cw * 0.2, '255,245,215', 0.8);
      }
      for (let i = 0; i < 6; i++) { // sis
        const x = ((i * W * 0.29 + time * (12 + i * 4)) % (W * 1.5)) - W * 0.25;
        glow(ctx, x, H * (0.62 + (i % 3) * 0.08), H * 0.3, '140,150,170', 0.13);
      }
    }
  }

  return { draw, ground: name => (name === 'lake' ? 0.9 : name === 'city' ? 0.84 : 0.86) };
})();
