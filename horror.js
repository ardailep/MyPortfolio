// Sahne ve hikâye motoru: aşağı akan yazılar, karanlıktan bakan yüzler,
// el feneri, ipuçları ve korkutmalar. Hikâyenin kendisi story.js'de.
(() => {
  const screen = document.getElementById('void');
  const gate = document.getElementById('gate');
  const nameInput = document.getElementById('player');
  let player = '';      // oyuncunun girişte yazdığı ad
  let shout = '';       // aynı adın BÜYÜK harflisi

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const clamp = v => Math.max(0, Math.min(1, v));

  function layer(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    return [c, c.getContext('2d')];
  }

  // Her şey önce gizli bir tuvale çizilir, sonra bozuk kamera süzgecinden geçer.
  const [scene, ctx] = layer(2, 2);
  let W = 0, H = 0, unit = 1;

  /* ---------- bozuk kamera süzgeci ---------- */

  const POST = `
precision mediump float;
uniform sampler2D tex;
uniform vec2 res, light;
uniform float time, glitch, dim, radius, red;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = gl_FragCoord.xy / res;
  vec2 c = uv - .5;
  uv = .5 + c * (1. + dot(c, c) * .09) * .965;
  float row = floor(uv.y * 34.);
  float torn = step(1. - glitch * .5, h(vec2(row, floor(time * 12.))));
  uv.x += torn * (h(vec2(row, floor(time * 12.) + 3.)) - .5) * .13 * glitch;
  uv.x += sin(uv.y * 8. + time * 1.1) * .0013;
  float split = .0012 + glitch * .004;
  vec3 col = vec3(texture2D(tex, uv + vec2(split, 0.)).r,
                  texture2D(tex, uv).g,
                  texture2D(tex, uv - vec2(split, 0.)).b);
  float torch = smoothstep(radius, radius * .1, length((gl_FragCoord.xy - light) / res.y));
  col *= mix(.62, 1.5, torch);
  col += vec3(.02, .018, .015) * torch;
  col *= smoothstep(1.02, .22, length(c * vec2(1.05, 1.15)));
  col = mix(col, col * vec3(1.35, .45, .4), red);
  col *= dim;
  col += (h(gl_FragCoord.xy + fract(time) * 91.) - .5) * .075;
  gl_FragColor = vec4(col, 1.);
}`;

  const gl = screen.getContext('webgl', { antialias: false, alpha: false });
  const flat = gl ? null : screen.getContext('2d');
  const uniforms = {};

  if (gl) {
    const program = gl.createProgram();
    const sources = [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'],
      [gl.FRAGMENT_SHADER, POST]];
    for (const [type, source] of sources) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    for (const name of ['res', 'light', 'time', 'glitch', 'dim', 'radius', 'red']) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
  }

  const mouse = { x: 0, y: 0, movedAt: -10 };
  const torch = { x: 0, y: 0 };

  function resize() {
    const scale = Math.min(1, 1440 / window.innerWidth);
    W = Math.round(window.innerWidth * scale);
    H = Math.round(window.innerHeight * scale);
    unit = Math.max(0.55, Math.min(W, H) / 800);
    scene.width = screen.width = W;
    scene.height = screen.height = H;
    if (gl) gl.viewport(0, 0, W, H);
    mouse.x = torch.x = W / 2;
    mouse.y = torch.y = H / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  let clock = 0;
  window.addEventListener('pointermove', e => {
    mouse.x = e.clientX / window.innerWidth * W;
    mouse.y = e.clientY / window.innerHeight * H;
    mouse.movedAt = clock;
  });
  window.addEventListener('pointerdown', e => {
    mouse.x = e.clientX / window.innerWidth * W;
    mouse.y = e.clientY / window.innerHeight * H;
    mouse.movedAt = clock;
  });

  /* ---------- duvar ---------- */

  // Sürekli aşağı kayan lekeli, çizik bir duvar
  const [wall, wallCtx] = layer(512, 512);
  (() => {
    wallCtx.fillStyle = '#0b0908';
    wallCtx.fillRect(0, 0, 512, 512);
    const wrap = draw => {
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        wallCtx.save();
        wallCtx.translate(dx, dy);
        draw();
        wallCtx.restore();
      }
    };
    for (let i = 0; i < 170; i++) {
      const x = rand(0, 512), y = rand(0, 512), r = rand(12, 90);
      const shade = pick(['rgba(0,0,0,.3)', 'rgba(70,60,48,.11)', 'rgba(48,20,14,.12)']);
      wrap(() => {
        const g = wallCtx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, shade);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        wallCtx.fillStyle = g;
        wallCtx.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 90; i++) {
      const x = rand(0, 512), y = rand(0, 512), dx = rand(-9, 9), len = rand(8, 90);
      const stroke = Math.random() < 0.5 ? 'rgba(150,135,115,.13)' : 'rgba(0,0,0,.5)';
      wrap(() => {
        wallCtx.strokeStyle = stroke;
        wallCtx.lineWidth = 0.8;
        wallCtx.beginPath();
        wallCtx.moveTo(x, y);
        wallCtx.lineTo(x + dx, y + len);
        wallCtx.stroke();
      });
    }
  })();
  const wallPattern = ctx.createPattern(wall, 'repeat');
  let fall = 0;

  /* ---------- okunmaz yazılar ---------- */

  const LETTERS = 'ABCDEFGHJKMNPRSTVWXZabdefghkmnqrstyz0147?!&§¶ØÞßÆ';
  const INKS = ['#d6d0c4', '#b0aa9e', '#8a847c', '#a30c0c', '#c81616'];

  function corrupt(length, source) {
    let output = '';
    for (let i = 0; i < length; i++) {
      if (!source && Math.random() < 0.12) { output += ' '; continue; }
      output += source ? source[i] : pick(LETTERS);
      const marks = Math.floor(source ? rand(0, 2.4) : rand(2, 9));
      for (let m = 0; m < marks; m++) output += String.fromCharCode(Math.floor(rand(0x300, 0x36f)));
    }
    return output;
  }

  function typedText(size, ink) {
    const text = corrupt(Math.floor(rand(5, 18)));
    const [c, g] = layer(size * text.length * 0.2 + size * 6, size * 4);
    g.font = `${size}px "Times New Roman", serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillStyle = g.shadowColor = ink;
    g.shadowBlur = 5;
    g.fillText(text, c.width / 2, c.height / 2);
    g.globalAlpha = 0.3;
    g.fillText(text, c.width / 2 + rand(-7, 7), c.height / 2 + rand(-7, 7));
    return c;
  }

  // Hiçbir alfabeye ait olmayan, tırnakla kazınmış gibi işaretler
  function scratchedText(size, ink) {
    const count = Math.floor(rand(4, 14));
    const [c, g] = layer(count * size * 0.7 + size, size * 2.6);
    g.strokeStyle = ink;
    g.lineCap = 'round';
    let x = size * 0.5;
    for (let i = 0; i < count; i++) {
      if (Math.random() < 0.15) { x += size * 0.5; continue; }
      const mid = c.height / 2 + rand(-4, 4);
      for (let s = Math.floor(rand(2, 5)); s > 0; s--) {
        g.lineWidth = rand(0.5, size / 12);
        g.beginPath();
        g.moveTo(x + rand(0, size * 0.6), mid + rand(-size, size) * 0.55);
        g.quadraticCurveTo(
          x + rand(-size * 0.3, size * 0.9), mid + rand(-size, size) * 0.7,
          x + rand(0, size * 0.6), mid + rand(-size, size) * 0.55);
        g.stroke();
      }
      if (Math.random() < 0.08) {
        g.lineWidth = 1.1;
        g.beginPath();
        g.moveTo(x + size * 0.3, mid);
        g.lineTo(x + size * 0.3 + rand(-2, 2), c.height - rand(0, size * 0.4));
        g.stroke();
      }
      x += size * 0.7;
    }
    return c;
  }

  const words = [];

  function spawnWord(anywhere) {
    const depth = Math.random();
    const size = Math.round((11 + depth * depth * 36) * unit);
    const ink = pick(INKS);
    const img = Math.random() < 0.35 ? typedText(size, ink) : scratchedText(size, ink);
    const from = pick(['top', 'top', 'left', 'right']);
    const w = {
      img,
      x: rand(-img.width * 0.3, W - img.width * 0.7),
      y: -img.height,
      vx: rand(-8, 8),
      vy: 18 + depth * 70,
      alpha: 0.4 + depth * 0.55,
      tilt: rand(-0.22, 0.22),
      shake: Math.random() < 0.2 ? rand(1, 3) : 0.3,
    };
    if (from !== 'top') {
      w.x = from === 'left' ? -img.width : W;
      w.y = rand(-img.height, H * 0.7);
      w.vx = (from === 'left' ? 1 : -1) * rand(25, 90);
    }
    if (anywhere) {
      w.x = rand(-img.width * 0.3, W - img.width * 0.7);
      w.y = rand(0, H);
    }
    words.push(w);
  }

  /* ---------- yüzler ---------- */

  const faces = [];   // karanlıktan bakanlar
  const screamers = []; // üstüne atlayanlar

  function load(list, name) {
    const image = new Image();
    image.onload = () => list.push(image);
    image.src = FACE_IMAGES[name];
  }
  for (const name of ['stare', 'grin', 'white', 'eyeless', 'gape']) load(faces, name);
  for (const name of ['scream1', 'scream2']) load(screamers, name);

  const apparitions = [];

  function spawnApparition() {
    if (!faces.length) return;
    const huge = Math.random() < 0.15; // bütün ekran kadar, zor seçilen
    const h = huge ? H * rand(1.15, 1.5) : H * rand(0.26, 0.55);
    let x, y;
    for (let i = 0; i < 12; i++) { // fenerin dışında bir yer seç
      x = huge ? W / 2 + rand(-W, W) * 0.12 : rand(W * 0.1, W * 0.9);
      y = huge ? H / 2 : rand(H * 0.18, H * 0.72);
      if (Math.hypot(x - torch.x, y - torch.y) > h * 0.7) break;
    }
    apparitions.push({
      img: pick(faces),
      x, y, h,
      huge,
      age: 0,
      life: rand(7, 13),
      peak: huge ? rand(0.16, 0.28) : rand(0.55, 0.95),
      tilt: rand(-0.2, 0.2),
      twitch: rand(2, 6),
      fled: 0,
    });
  }

  // Karanlıkta yanıp sönen göz çiftleri
  const watchers = [];

  function spawnWatcher() {
    const edge = Math.random() < 0.5 ? rand(0.03, 0.22) : rand(0.78, 0.97);
    watchers.push({ x: W * edge, y: H * rand(0.1, 0.85), size: rand(1.6, 3.6) * unit, age: 0, life: rand(4, 10) });
  }

  /* ---------- arada beliren okunabilir şeyler ---------- */

  const MESSAGES = ['ARKANA BAKMA', 'SENİ GÖRÜYORUM', 'YALNIZ DEĞİLSİN', 'UYUMA', 'NEDEN HÂLÂ BURADASIN', 'ARKANDA'];
  let message = null;

  function showMessage(life) {
    const text = pick(shout ? [...MESSAGES, `${shout}, ARKANA BAKMA`, `SENİ GÖRÜYORUM ${shout}`, shout] : MESSAGES);
    message = { text: corrupt(text.length, text), x: W * rand(0.35, 0.65), y: H * rand(0.18, 0.55), age: 0, life };
  }

  function drawMessage(dt) {
    if (!message) return;
    message.age += dt;
    if (message.age > message.life) { message = null; return; }
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(message.age / 0.5, (message.life - message.age) / 0.3)) * 0.85;
    ctx.font = `${Math.round(Math.min(40 * unit, W / 18))}px "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b31212';
    ctx.fillText(message.text, message.x + rand(-1.5, 1.5), message.y + rand(-1.5, 1.5));
    ctx.restore();
  }

  /* ---------- hikâyenin sahneleri ---------- */

  const cameos = [];   // Misafir, göz, mühür, televizyon
  let clue = null;     // fenerle aranan şey
  let holding = null;  // "kıpırdama" anı

  function show(type, options = {}) {
    cameos.push({ type, x: 0.5, y: 0.5, size: 0.4, time: 5, peak: 1, age: 0, ...options });
  }

  function drawGuest(x, height, alpha) {
    const w = height * 420 / 900;
    const cy = H - height * 0.58;
    // arkasında soluk bir ışık, yoksa karanlıkta seçilmez
    const glow = ctx.createRadialGradient(x, cy, 0, x, cy, height * 0.68);
    glow.addColorStop(0, `rgba(118,108,92,${0.55 * alpha})`);
    glow.addColorStop(1, 'rgba(118,108,92,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = alpha;
    ctx.drawImage(Props.guest, x - w / 2, H - height * 0.98, w, height);
    ctx.globalAlpha = 1;
  }

  function drawCameos(dt) {
    for (let i = cameos.length - 1; i >= 0; i--) {
      const c = cameos[i];
      c.age += dt;
      if (c.age >= c.time) { cameos.splice(i, 1); continue; }
      const alpha = clamp(Math.min(c.age / 1.1, (c.time - c.age) / 0.2)) * c.peak;
      const size = c.size * H;
      if (c.type === 'guest') {
        drawGuest(c.x * W + rand(-0.8, 0.8), size, alpha);
      } else if (c.type === 'eye') {
        const blink = c.age % 4.3 > 4.1 ? 0.1 : 1;
        const open = c.close ? clamp(1.4 - c.age / c.time * 1.6) : Math.min(blink, clamp(c.age / 1.6));
        Props.eye(ctx, c.x * W, c.y * H, Math.min(size, W * 0.45), torch, open, alpha, clock);
      } else if (c.type === 'sigil') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.65;
        ctx.translate(c.x * W, c.y * H);
        ctx.rotate(c.age * 0.07);
        ctx.drawImage(Props.sigil, -size / 2, -size / 2, size, size);
        ctx.restore();
      } else {
        Props.tv(ctx, c.x * W, c.y * H, Math.min(size, W * 0.7), clock, alpha);
      }
    }
  }

  function drawClue(dt) {
    if (!clue) return;
    clue.age += dt;
    const baseH = Math.min(H * 0.34, W * 0.5);
    let x = clue.x * W, y = clue.y * H, h = baseH, alpha;
    if (clue.found) { // bulununca ekranın ortasına gelir
      clue.zoom = Math.min(1, clue.zoom + dt * 2);
      const k = clue.zoom * clue.zoom * (3 - 2 * clue.zoom);
      x += (W / 2 - x) * k;
      y += (H * 0.43 - y) * k;
      h += (Math.min(H * 0.7, W * 1.05) - baseH) * k;
      alpha = 1;
    } else {
      const near = clamp(1.5 - Math.hypot(torch.x - x, torch.y - y) / (H * 0.3));
      alpha = clamp(clue.age) * ((clue.name === 'tv' ? 0.3 : 0.13) + near * 0.7);
    }
    if (clue.name === 'tv') {
      Props.tv(ctx, x, y, h * 1.05, clock, alpha);
    } else {
      const img = clue.img;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(clue.found ? 0.015 : clue.tilt);
      ctx.drawImage(img, -h * 0.39, -h / 2, h * 0.781, h);
      ctx.restore();
    }
  }

  function drawHolding(dt) {
    if (!holding) return;
    holding.age += dt;
    // Misafir yavaşça önünden geçiyor
    const p = clamp(holding.age / holding.length);
    drawGuest(W * (-0.1 + p * 1.2), H * (0.9 + Math.sin(p * Math.PI) * 0.1), 0.95);
  }

  /* ---------- hikâye motoru ---------- */

  const caption = document.getElementById('caption');
  const card = document.getElementById('card');
  const tasks = [];

  // step her karede çağrılır; true dönünce iş biter. Sekme gizliyken zaman durur.
  const until = step => new Promise(done => tasks.push({ step, done }));

  function wait(seconds) {
    let left = seconds;
    return until(dt => (left -= dt) <= 0);
  }

  function runTasks(dt) {
    for (let i = tasks.length - 1; i >= 0; i--) {
      if (tasks[i].step(dt)) tasks.splice(i, 1)[0].done();
    }
  }

  function write(text, kind = '') {
    caption.textContent = text;
    caption.className = kind;
  }

  async function say(text) {
    let shown = 0, typed = 0;
    write('');
    await until(dt => {
      shown += dt * 26;
      const next = Math.min(text.length, Math.floor(shown));
      if (next !== typed) {
        typed = next;
        caption.textContent = text.slice(0, typed);
        if (typed % 3 === 1) Sound.tick();
      }
      return typed >= text.length;
    });
    await wait(1.5 + text.length * 0.03);
    write('');
    await wait(0.35);
  }

  async function find(name, prompt) {
    const img = name === 'tv' ? null : Props.clue(name, shout);
    clue = { name, img, x: pick([rand(0.13, 0.3), rand(0.7, 0.87)]), y: rand(0.25, 0.5), tilt: rand(-0.12, 0.12), age: 0, zoom: 0, found: false };
    write(prompt, 'hint');
    let held = 0;
    await until(dt => {
      const close = clock - mouse.movedAt < 3 &&
        Math.hypot(torch.x - clue.x * W, torch.y - clue.y * H) < H * 0.16;
      held = close ? held + dt : Math.max(0, held - dt);
      return held > 0.8 || clue.age > 30; // bulamazsan kendisi gelir
    });
    clue.found = true;
    write('');
    Sound.sting();
    spike = 0.5;
    await wait(name === 'tv' ? 5 : 7);
    clue = null;
    await wait(0.4);
  }

  async function still(seconds) {
    apparitions.length = 0;
    message = null;
    Sound.hush();
    write('KIPIRDAMA.', 'warn');
    await wait(1.8); // elini çekmen için süre
    const start = { x: mouse.x, y: mouse.y };
    let moved = false, breath = 1;
    const press = () => { moved = true; };
    window.addEventListener('pointerdown', press);
    window.addEventListener('keydown', press);
    holding = { age: 0, length: seconds };
    await until(dt => {
      if ((breath -= dt) <= 0) { Sound.closeBreath(); breath = 3; }
      if (Math.hypot(mouse.x - start.x, mouse.y - start.y) > 14) moved = true;
      return moved || holding.age >= seconds;
    });
    window.removeEventListener('pointerdown', press);
    window.removeEventListener('keydown', press);
    holding = null;
    write('');
    if (moved) {
      await scare(true);
    } else {
      Sound.restore();
      await say('...geçti.');
    }
    return !moved;
  }

  function scare(instant) {
    write('');
    message = null;
    clue = null;
    cameos.length = 0;
    Sound.hush();
    setPhase('hush');
    breathed = instant;
    if (instant) phaseTime = 3.3; // yakalandın: bekleme yok
    return until(() => phase === 'run');
  }

  let dreadLevel = 0.1;
  function dread(level) {
    dreadLevel = level;
    Sound.setTension(level);
  }

  const story = { say, wait, find, still, show, scare, dread, sound: name => Sound.cue(name), get name() { return player; } };

  async function showCard(big, small, seconds) {
    card.querySelector('h1').textContent = big;
    card.querySelector('h2').textContent = small;
    card.querySelector('button').hidden = true;
    card.hidden = false;
    await wait(seconds);
    card.hidden = true;
  }

  function save(index) {
    try { localStorage.setItem('asagida-bolum', index); } catch {}
  }

  function saved() {
    const asked = Number(new URLSearchParams(location.search).get('bolum')); // ?bolum=2
    if (asked >= 1 && asked <= EPISODES.length) return asked - 1;
    try { return Number(localStorage.getItem('asagida-bolum')) || 0; } catch { return 0; }
  }

  async function playEpisode(index) {
    const again = index >= EPISODES.length; // bütün bölümleri bitirip geri dönmüş
    if (again) index = 0;
    const episode = EPISODES[index];
    save(index);
    apparitions.length = watchers.length = cameos.length = 0;
    dread(0.1);
    nextFace = 6;
    nextWatcher = 9;
    nextCameo = rand(18, 28);
    nextMessage = rand(25, 40);
    await showCard(`BÖLÜM ${index + 1}`, episode.name, 3.5);
    if (again) await say(`Yine mi geldin, ${player}?`);
    await episode.play(story);

    save(index + 1);
    dread(0.1);
    const last = index + 1 >= EPISODES.length;
    card.querySelector('h1').textContent = last ? 'DEVAM EDECEK' : `BÖLÜM ${index + 1} SONU`;
    card.querySelector('h2').textContent = last ? NEXT_TITLE : `sırada: ${EPISODES[index + 1].name}`;
    const button = card.querySelector('button');
    button.textContent = last ? 'baştan' : 'devam';
    button.hidden = false;
    button.onclick = () => {
      card.hidden = true;
      playEpisode(last ? 0 : index + 1);
    };
    card.hidden = false;
  }

  /* ---------- yönetmen: arka plandaki korkular ---------- */

  let entered = false;
  let phase = 'run';     // run → hush → scare → black → run
  let phaseTime = 0;
  let nextFace = 0, nextWatcher = 0, nextCameo = 0, nextMessage = 0;
  let breathed = false, scareCount = 0, screamFace = null;
  let flicker = 0, spike = 0;

  try { nameInput.value = localStorage.getItem('asagida-ad') || ''; } catch {}

  gate.addEventListener('submit', event => {
    event.preventDefault();
    const typed = nameInput.value.trim().replace(/s+/g, ' ');
    if (!typed) { nameInput.value = ''; nameInput.focus(); return; }
    player = typed.charAt(0).toLocaleUpperCase('tr-TR') + typed.slice(1);
    shout = player.toLocaleUpperCase('tr-TR');
    try { // başka bir isim yeni bir oyuncu demek: hikâye baştan başlar
      const before = localStorage.getItem('asagida-ad') || '';
      if (before.toLocaleUpperCase('tr-TR') !== shout) save(0);
      localStorage.setItem('asagida-ad', player);
    } catch {}
    nameInput.blur();
    Sound.start();
    gate.hidden = true;
    const root = document.documentElement;
    if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
    entered = true;
    playEpisode(saved());
  });

  const title = document.title;
  document.addEventListener('visibilitychange', () => {
    document.title = document.hidden && entered ? `geri dön ${player}` : title;
  });

  function setPhase(next) {
    phase = next;
    phaseTime = 0;
  }

  function direct(dt) {
    phaseTime += dt;
    if (phase === 'run') {
      if (!card.hidden || clue || holding) return; // hikâye anında dikkat dağıtma
      if ((nextFace -= dt) <= 0) {
        if (dreadLevel > 0.25 && !cameos.length && apparitions.length < (dreadLevel > 0.65 ? 3 : 1)) spawnApparition();
        nextFace = rand(4, 8) - dreadLevel * 2;
      }
      if ((nextWatcher -= dt) <= 0) { spawnWatcher(); nextWatcher = rand(4, 9); }
      if ((nextCameo -= dt) <= 0) { // bazen bir anlığına bir şeyler görünür
        if (!cameos.length) {
          const type = pick(['eye', 'eye', 'guest', 'guest', 'sigil', 'tv']);
          show(type, {
            x: pick([rand(0.12, 0.3), rand(0.7, 0.88)]),
            y: rand(0.25, 0.55),
            size: type === 'guest' ? rand(0.3, 0.6) : type === 'tv' ? 0.28 : rand(0.18, 0.32),
            time: rand(1.6, 3.5),
            peak: 0.75,
          });
        }
        nextCameo = rand(14, 28);
      }
      if ((nextMessage -= dt) <= 0) {
        if (!caption.textContent) showMessage(rand(1.2, 2.2));
        nextMessage = rand(30, 55);
      }
      if (Math.random() < dt * 0.08) flicker = rand(0.2, 0.5); // ışık gidip geliyor
    } else if (phase === 'hush') {
      if (!breathed && phaseTime > 1.1) { breathed = true; Sound.closeBreath(); }
      if (phaseTime > 3.4) {
        if (!screamers.length) { Sound.restore(); setPhase('run'); return; }
        screamFace = screamers[scareCount % screamers.length];
        scareCount++;
        setPhase('scare');
        Sound.scream();
      }
    } else if (phase === 'scare') {
      if (phaseTime > 1.35) {
        setPhase('black');
        apparitions.length = 0;
        watchers.length = 0;
      }
    } else if (phaseTime > 3) { // black
      Sound.restore();
      setPhase('run');
      nextFace = 4;
    } else if (!message && phaseTime > 1.3 && phaseTime < 1.4) {
      showMessage(1.4);
      message.x = W / 2;
      message.y = H / 2;
    }
  }

  /* ---------- çizim ---------- */

  function drawScene(dt) {
    const frozen = phase === 'hush' || holding !== null; // sessizlikte her şey donar
    const step = frozen ? 0 : dt;

    fall = (fall + step * 34) % 512;
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(0, fall - 512);
    ctx.fillStyle = wallPattern;
    ctx.fillRect(0, 0, W, H + 512);
    ctx.restore();

    drawCameos(step);

    for (let i = apparitions.length - 1; i >= 0; i--) {
      const a = apparitions[i];
      a.age += step;
      a.y += step * 5;
      a.twitch -= step;
      if (a.twitch <= 0) { // kafasını bir anda yana yatırır
        a.tilt = rand(-0.45, 0.45);
        a.twitch = rand(2.5, 7);
      }
      let alpha = clamp(Math.min(a.age / 3.5, (a.life - a.age) / 1.5)) * a.peak;
      const caught = !a.huge && alpha > 0.25 && clock - mouse.movedAt < 1 &&
        Math.hypot(torch.x - a.x, torch.y - a.y) < a.h * 0.22;
      if (caught && !a.fled) {
        a.fled = 0.001;
        spike = 0.8;
        Sound.sting();
      }
      let grow = 1;
      if (a.fled) { // fenere yakalanınca üstüne sıçrayıp yok olur
        a.fled += dt;
        grow = 1 + a.fled * 1.6;
        alpha = clamp(1 - a.fled / 0.28);
        if (a.fled > 0.28) { apparitions.splice(i, 1); continue; }
      } else if (a.age > a.life) { apparitions.splice(i, 1); continue; }
      const h = a.h * grow;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(a.x + rand(-0.6, 0.6), a.y + Math.sin(a.age * 1.4) * 3);
      ctx.rotate(a.tilt);
      ctx.drawImage(a.img, -h * 0.4, -h / 2, h * 0.8, h);
      ctx.restore();
    }

    for (let i = watchers.length - 1; i >= 0; i--) {
      const e = watchers[i];
      e.age += step;
      if (e.age > e.life) { watchers.splice(i, 1); continue; }
      if (e.age % 2.7 > 2.55) continue; // göz kırpma
      ctx.save();
      ctx.globalAlpha = clamp(Math.min(e.age, e.life - e.age)) * 0.9;
      ctx.fillStyle = ctx.shadowColor = '#e8e0cc';
      ctx.shadowBlur = e.size * 5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(e.x + side * e.size * 4.5, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const base = Math.max(16, Math.min(44, W * H / 38000));
    const wanted = Math.round(base * (entered ? 0.35 + 0.65 * dreadLevel : 0.9));
    while (words.length < wanted && !frozen) spawnWord(!entered);
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i];
      w.x += w.vx * step;
      w.y += w.vy * step;
      w.vx *= 1 - 0.15 * step;
      if (w.y > H + 20 || w.x < -w.img.width - 20 || w.x > W + 20) { words.splice(i, 1); continue; }
      const shake = frozen ? 0 : w.shake;
      ctx.save();
      ctx.globalAlpha = clue && clue.found ? w.alpha * 0.25 : w.alpha;
      ctx.translate(w.x + w.img.width / 2 + rand(-shake, shake), w.y + w.img.height / 2 + rand(-shake, shake));
      ctx.rotate(w.tilt);
      ctx.drawImage(w.img, -w.img.width / 2, -w.img.height / 2);
      ctx.restore();
    }

    drawHolding(dt);
    drawClue(dt);
    drawMessage(dt);
  }

  function drawScare() {
    const lunge = clamp(phaseTime / 0.11);
    const h = H * (0.5 + lunge * lunge * 0.62 + phaseTime * 0.1);
    const jolt = 30 * unit * (1 - phaseTime * 0.4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#050000';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2 + rand(-jolt, jolt), H * 0.5 + rand(-jolt, jolt));
    ctx.rotate(rand(-0.05, 0.05));
    ctx.drawImage(screamFace, -h * 0.4, -h / 2, h * 0.8, h);
    ctx.globalCompositeOperation = 'lighter'; // yüzü patlat
    ctx.globalAlpha = 0.18;
    ctx.drawImage(screamFace, -h * 0.4, -h / 2, h * 0.8, h);
    ctx.restore();
  }

  function present(dt) {
    if (!gl) { flat.drawImage(scene, 0, 0); return; }

    // fare oynamazsa fener kendi kendine gezinir
    const idle = clock - mouse.movedAt > 4;
    const tx = idle ? W * (0.5 + Math.sin(clock * 0.23) * 0.3) : mouse.x;
    const ty = idle ? H * (0.5 + Math.sin(clock * 0.37) * 0.22) : mouse.y;
    const ease = Math.min(1, dt * (idle ? 1.5 : 9));
    torch.x += (tx - torch.x) * ease;
    torch.y += (ty - torch.y) * ease;

    flicker = Math.max(0, flicker - dt);
    spike = Math.max(0, spike - dt * 2.5);

    // titreme saniyede 3'ten yavaş: hızlı yanıp sönme nöbet tetikleyebilir
    let dim = flicker && Math.sin(clock * 16) > 0.2 ? 0.5 : 1;
    let glitch = spike + (Math.random() < 0.012 ? 0.45 : 0.04);
    let radius = 0.52 + Math.sin(clock * 2.1) * 0.012;
    let red = 0;
    if (phase === 'hush') {
      dim = Math.max(0.2, 1 - phaseTime * 0.9);
      radius = Math.max(0.2, radius - phaseTime * 0.13);
      glitch = 0;
    } else if (phase === 'scare') {
      dim = 1.1;
      radius = 6;
      glitch = 0.35;
      red = 0.25;
    } else if (phase === 'black') {
      dim = message ? 1 : 0;
      radius = 6;
    } else if (clue && clue.found) {
      radius = 1.4;
      glitch = spike;
    }

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    gl.uniform2f(uniforms.res, W, H);
    gl.uniform2f(uniforms.light, torch.x, H - torch.y);
    gl.uniform1f(uniforms.time, clock % 100);
    gl.uniform1f(uniforms.glitch, glitch);
    gl.uniform1f(uniforms.dim, dim);
    gl.uniform1f(uniforms.radius, radius);
    gl.uniform1f(uniforms.red, red);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let last = performance.now();

  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    clock += dt;

    if (entered) {
      direct(dt);
      runTasks(dt);
    }

    if (phase === 'scare') {
      drawScare();
    } else if (phase === 'black') {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      drawMessage(dt);
    } else {
      drawScene(dt);
    }
    present(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
