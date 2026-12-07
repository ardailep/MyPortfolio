// Şifre sembolleri ve fenerle bulunan ipuçları. Hepsi canlandırma: köşelerinde "temsilî" yazar.
const Props = (() => {
  const rand = (a, b) => a + Math.random() * (b - a);

  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    return [c, c.getContext('2d')];
  }

  function stroke(g, width, points) {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(...points[0]);
    points.slice(1).forEach(p => g.lineTo(...p));
    g.stroke();
  }

  // Çarpı geçirilmiş daire
  function symbol(g, x, y, r, width) {
    g.lineWidth = width;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
    stroke(g, width, [[x - r * 1.55, y], [x + r * 1.55, y]]);
    stroke(g, width, [[x, y - r * 1.55], [x, y + r * 1.55]]);
  }

  const LETTERS = 'ABCDEFGHJKLMNPRSTUVWYZ';

  // Anlamı olmayan bir şifre işareti: harfler, ters harfler, daireler, üçgenler
  function glyph(g, x, y, size) {
    const r = size * 0.38;
    const width = Math.max(1, size * 0.09);
    g.save();
    g.translate(x + rand(-1, 1), y + rand(-1, 1));
    g.rotate(rand(-0.09, 0.09));
    g.lineWidth = width;
    g.lineCap = 'round';
    const kind = Math.floor(rand(0, 12));
    if (kind < 5) {
      if (kind > 2) g.scale(kind === 3 ? -1 : 1, kind === 4 ? -1 : 1); // aynadaki harfler
      g.font = `${size}px "Courier New", monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(LETTERS[Math.floor(rand(0, LETTERS.length))], 0, 0);
    } else if (kind === 5) {
      symbol(g, 0, 0, r * 0.65, width);
    } else if (kind === 6 || kind === 7) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      if (kind === 6) g.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
      else g.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      g.fill();
    } else if (kind === 8 || kind === 9) {
      g.beginPath();
      g.moveTo(0, -r);
      g.lineTo(r, r);
      g.lineTo(-r, r);
      g.closePath();
      kind === 8 ? g.stroke() : g.fill();
    } else if (kind === 10) {
      g.strokeRect(-r, -r, r * 2, r * 2);
      g.fillRect(-r, -r, r, r * 2);
    } else {
      stroke(g, width, [[-r, r], [0, -r], [r, r]]);
      stroke(g, width, [[-r, 0], [r, 0]]);
    }
    g.restore();
  }

  function paper(color, w = 500, h = 640) {
    const [c, g] = layer(w, h);
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      const x = rand(0, w), y = rand(0, h), r = rand(10, 90);
      const stain = g.createRadialGradient(x, y, 0, x, y, r);
      stain.addColorStop(0, 'rgba(80,55,25,.15)');
      stain.addColorStop(1, 'rgba(80,55,25,0)');
      g.fillStyle = stain;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.textAlign = 'center';
    g.fillStyle = g.strokeStyle = '#171310';
    return [c, g];
  }

  function mark(g) {
    g.textAlign = 'right';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#8a1010';
    g.font = 'italic 20px "Times New Roman", serif';
    g.fillText('temsilî', 484, 626);
  }

  const CLUES = {
    map() {
      const [c, g] = paper('#c2b693');
      g.font = 'bold 30px "Courier New", monospace';
      g.fillText('OLAY YERİ KROKİSİ', 250, 60);
      g.font = '22px "Courier New", monospace';
      g.fillText('Lake Herman Road · 20.12.1968', 250, 94);
      g.lineCap = g.lineJoin = 'round';
      stroke(g, 3, [[30, 470], [150, 420], [260, 380], [360, 290], [480, 250]]);
      stroke(g, 3, [[40, 520], [170, 470], [290, 425], [390, 335], [485, 305]]);
      g.setLineDash([8, 12]);
      stroke(g, 2, [[35, 495], [160, 445], [275, 402], [375, 312], [482, 278]]);
      g.setLineDash([]);
      stroke(g, 2, [[190, 470], [200, 545], [330, 530], [305, 420]]); // çakıllı cep
      g.save();
      g.translate(255, 490);
      g.rotate(-0.3);
      g.strokeRect(-34, -17, 68, 34);
      g.restore();
      g.strokeStyle = '#8a1010';
      stroke(g, 6, [[225, 462], [285, 518]]);
      stroke(g, 6, [[285, 462], [225, 518]]);
      g.fillStyle = '#171310';
      g.fillText('çakıllı cep', 262, 580);
      g.fillText('Benicia →', 400, 220);
      mark(g);
      return c;
    },

    cipher() {
      const [c, g] = paper('#d3cab0');
      for (let row = 0; row < 17; row++) {
        for (let col = 0; col < 17; col++) glyph(g, 50 + col * 25, 62 + row * 29, 22);
      }
      g.strokeStyle = '#171310';
      symbol(g, 250, 590, 17, 3);
      mark(g);
      return c;
    },

    door() {
      const [c, g] = paper('#7d848c');
      g.strokeStyle = 'rgba(20,24,30,.8)';
      g.lineWidth = 6;
      g.strokeRect(30, 40, 440, 560);
      g.fillStyle = '#2b333d';
      g.fillRect(55, 65, 390, 150);
      g.fillStyle = '#b9bec4';
      g.fillRect(360, 250, 66, 18);
      g.strokeStyle = g.fillStyle = '#0b0b0d';
      g.lineCap = 'round';
      symbol(g, 150, 320, 34, 6);
      g.textAlign = 'left';
      g.font = '34px "Segoe Print", "Comic Sans MS", cursive';
      g.fillText('Vallejo', 80, 420);
      g.fillText('12-20-68', 96, 465);
      g.fillText('7-4-69', 96, 510);
      g.fillText('Sept 27-69', 96, 555);
      mark(g);
      return c;
    },

    wanted() {
      const [c, g] = paper('#c9bf9f');
      g.font = 'bold 74px Impact, "Arial Black", sans-serif';
      g.fillText('ARANIYOR', 250, 88);
      g.lineWidth = 3;
      g.strokeRect(110, 110, 280, 350);
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = '#241f19';
      // karakalem robot resim: kısa saç, kalın çerçeveli gözlük, geniş yüz
      g.beginPath();
      g.moveTo(180, 220);
      g.bezierCurveTo(178, 300, 192, 372, 250, 384);
      g.bezierCurveTo(308, 372, 322, 300, 320, 220);
      g.bezierCurveTo(316, 145, 184, 145, 180, 220);
      g.lineWidth = 3;
      g.stroke();
      for (let i = 0; i < 320; i++) {
        const a = rand(Math.PI * 1.02, Math.PI * 1.98);
        const x = 250 + Math.cos(a) * rand(58, 71), y = 215 + Math.sin(a) * rand(45, 62);
        stroke(g, 1, [[x, y], [x + rand(-3, 3), y - rand(3, 9)]]);
      }
      for (const x of [218, 282]) {
        g.lineWidth = 5;
        g.strokeRect(x - 25, 244, 50, 30);
        g.beginPath();
        g.ellipse(x, 259, 8, 4, 0, 0, Math.PI * 2);
        g.fill();
        stroke(g, 4, [[x - 20, 236], [x + 20, 233]]);
      }
      stroke(g, 4, [[243, 254], [257, 254]]);
      stroke(g, 2, [[250, 264], [244, 311], [258, 314]]);
      stroke(g, 3, [[222, 345], [250, 340], [279, 345]]);
      stroke(g, 2, [[232, 355], [268, 355]]);
      stroke(g, 3, [[180, 250], [166, 255], [170, 292], [186, 295]]);
      stroke(g, 3, [[320, 250], [334, 255], [330, 292], [314, 295]]);
      stroke(g, 3, [[216, 372], [212, 410], [132, 458]]);
      stroke(g, 3, [[284, 372], [288, 410], [368, 458]]);
      g.font = 'bold 30px "Courier New", monospace';
      g.fillText('KİMLİĞİ BELİRSİZ', 250, 512);
      g.font = '22px "Courier New", monospace';
      g.fillText('kısa saç · gözlük · iri yapı', 250, 550);
      g.fillText('San Francisco · Ekim 1969', 250, 580);
      mark(g);
      return c;
    },
  };

  return { glyph, symbol, clue: name => CLUES[name]() };
})();
