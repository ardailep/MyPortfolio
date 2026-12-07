// Sahne ve hikâye motoru: mekânlar, aşağı akan şifreler, kukuletalı figür,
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

  /* ---------- figür ---------- */

  const art = {};
  for (const name of Object.keys(ART)) {
    art[name] = new Image();
    art[name].src = ART[name];
  }

  /* ---------- aşağı akan şifreler ---------- */

  const INKS = ['#d6d0c4', '#b0aa9e', '#8a847c', '#a30c0c', '#c81616'];

  function cipherStrip(size, ink) {
    const count = Math.floor(rand(4, 13));
    const [c, g] = layer((count + 1) * size * 0.9, size * 1.8);
    g.fillStyle = g.strokeStyle = ink;
    g.shadowColor = '#000';
    g.shadowBlur = 4;
    for (let i = 0; i < count; i++) Props.glyph(g, size * (0.9 + i * 0.9), size * 0.9, size);
    return c;
  }

  const words = [];

  function spawnWord(anywhere) {
    const depth = Math.random();
    const size = Math.round((11 + depth * depth * 24) * unit);
    const img = cipherStrip(size, pick(INKS));
    const from = pick(['top', 'top', 'left', 'right']);
    const w = {
      img,
      x: rand(-img.width * 0.3, W - img.width * 0.7),
      y: -img.height,
      vx: rand(-8, 8),
      vy: 18 + depth * 70,
      alpha: 0.18 + depth * 0.5,
      tilt: rand(-0.2, 0.2),
    };
    if (from !== 'top') {
      w.x = from === 'left' ? -img.width : W;
      w.y = rand(-img.height, H * 0.6);
      w.vx = (from === 'left' ? 1 : -1) * rand(25, 90);
    }
    if (anywhere) {
      w.x = rand(-img.width * 0.3, W - img.width * 0.7);
      w.y = rand(0, H);
    }
    words.push(w);
  }

  // Karanlıkta parlayan güneş gözlüğü camları
  const glints = [];

  function spawnGlint() {
    const edge = Math.random() < 0.5 ? rand(0.04, 0.2) : rand(0.8, 0.96);
    glints.push({ x: W * edge, y: H * rand(0.12, 0.7), size: rand(7, 15) * unit, age: 0, life: rand(2.5, 6) });
  }

  /* ---------- arada beliren okunabilir şeyler ---------- */

  const MESSAGES = ['BU ZODIAC KONUŞUYOR', 'ARKANA BAKMA', 'SENİ GÖRÜYORUM', 'BENİ HİÇ BULAMADILAR', 'NEDEN HÂLÂ BURADASIN'];
  let message = null;

  function showMessage(life) {
    const text = pick(shout ? [...MESSAGES, `${shout}, ARKANA BAKMA`, `SIRADAKİ: ${shout}`] : MESSAGES);
    message = { text, x: W * rand(0.35, 0.65), y: H * rand(0.18, 0.5), age: 0, life };
  }

  function drawMessage(dt) {
    if (!message) return;
    message.age += dt;
    if (message.age > message.life) { message = null; return; }
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(message.age / 0.5, (message.life - message.age) / 0.3)) * 0.9;
    ctx.font = `${Math.round(Math.min(40 * unit, W / 18))}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c11313';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 8;
    ctx.fillText(message.text, message.x + rand(-1.5, 1.5), message.y + rand(-1.5, 1.5), W * 0.92);
    ctx.restore();
  }

  /* ---------- mekân, figür, ipuçları ---------- */

  let place = 'dark', nextPlace = 'dark', placeFade = 1;
  let carOn = false;
  const setting = { car: 0 };
  const cameos = [];   // figür ve işaret
  let clue = null;     // fenerle aranan şey
  let holding = null;  // "kıpırdama" anı

  // Mekân değişirken ekran bir an kararır.
  function goTo(name) {
    if (name === nextPlace) return;
    nextPlace = name;
    cameos.length = 0;
    Sound.setPlace(name);
  }

  function drawPlace(dt) {
    if (place !== nextPlace) {
      placeFade = Math.max(0, placeFade - dt * 2.4);
      if (!placeFade) {
        place = nextPlace;
        carOn = false;
        setting.car = 0;
      }
    } else {
      placeFade = Math.min(1, placeFade + dt * 1.1);
    }
    setting.car = clamp(setting.car + (carOn ? dt / 3.6 : -dt / 3));
    Scenes.draw(ctx, place, W, H, clock, setting);
    if (placeFade < 1) {
      ctx.fillStyle = `rgba(0,0,0,${1 - placeFade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function show(type, options = {}) {
    if (type === 'zodiac') { // aynı anda tek figür
      for (let i = cameos.length - 1; i >= 0; i--) if (cameos[i].type === 'zodiac') cameos.splice(i, 1);
    }
    cameos.push({ type, x: 0.5, y: Scenes.ground(nextPlace), size: 0.5, time: 5, peak: 1, age: 0, ...options });
  }

  // (x, y) figürün bastığı nokta, height boyu
  function drawFigure(x, y, height, alpha) {
    const w = height / 2;
    const cy = y - height * 0.6;
    const glow = ctx.createRadialGradient(x, cy, 0, x, cy, height * 0.62);
    glow.addColorStop(0, `rgba(150,165,190,${0.3 * alpha})`);
    glow.addColorStop(1, 'rgba(150,165,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - height, cy - height, height * 2, height * 2);
    const shade = ctx.createRadialGradient(x, y, 0, x, y, w * 0.6);
    shade.addColorStop(0, `rgba(0,0,0,${0.7 * alpha})`);
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(x - w, y - w * 0.15, w * 2, w * 0.3);
    ctx.globalAlpha = alpha;
    ctx.drawImage(art.full, x - w / 2, y - height * 0.97, w, height);
    ctx.globalAlpha = 1;
  }

  // Elindeki fenerin gözünü alan ışığı
  function drawBeam(x, y, strength) {
    const reach = Math.max(W, H);
    const cone = ctx.createRadialGradient(x, y, 0, x, y, reach * 0.75);
    cone.addColorStop(0, `rgba(255,244,205,${0.55 * strength})`);
    cone.addColorStop(1, 'rgba(255,244,205,0)');
    const aim = Math.atan2(torch.y - y, torch.x - x);
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, reach, aim - 0.19, aim + 0.19);
    ctx.fill();
    const lamp = ctx.createRadialGradient(x, y, 0, x, y, H * 0.07);
    lamp.addColorStop(0, `rgba(255,255,240,${strength})`);
    lamp.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(x - H * 0.07, y - H * 0.07, H * 0.14, H * 0.14);
  }

  function drawCameos(dt) {
    for (let i = cameos.length - 1; i >= 0; i--) {
      const c = cameos[i];
      c.age += dt;
      if (c.age >= c.time) { cameos.splice(i, 1); continue; }
      const alpha = clamp(Math.min(c.age / 1.1, (c.time - c.age) / 0.2)) * c.peak;
      const size = c.size * H;
      if (c.type === 'zodiac') {
        const x = c.x * W + Math.sin(c.age * 1.1) * 1.5;
        drawFigure(x, c.y * H, size, alpha);
        if (c.torch) drawBeam(x + size * 0.17, c.y * H - size * 0.41, alpha);
      } else {
        ctx.save();
        ctx.globalAlpha = alpha * 0.8;
        ctx.strokeStyle = ctx.shadowColor = '#b30f0f';
        ctx.shadowBlur = 24;
        Props.symbol(ctx, c.x * W + rand(-1, 1), c.y * H + rand(-1, 1), size * 0.32, size * 0.04);
        ctx.restore();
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
      alpha = clamp(clue.age) * (0.1 + near * 0.9);
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(clue.found ? 0.015 : clue.tilt);
    ctx.drawImage(clue.img, -h * 0.39, -h / 2, h * 0.781, h);
    ctx.restore();
  }

  function drawHolding(dt) {
    if (!holding) return;
    holding.age += dt;
    // fenerini tutarak yavaşça önünden geçiyor
    const p = clamp(holding.age / holding.length);
    const x = W * (-0.1 + p * 1.2), height = H * (0.86 + Math.sin(p * Math.PI) * 0.12);
    drawFigure(x, H * 0.99, height, 0.97);
    drawBeam(x + height * 0.17, H * 0.99 - height * 0.41, 0.8);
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
    const img = Props.clue(name);
    clue = { img, x: pick([rand(0.13, 0.3), rand(0.7, 0.87)]), y: rand(0.25, 0.5), tilt: rand(-0.12, 0.12), age: 0, zoom: 0, found: false };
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
    await wait(6);
    clue = null;
    await wait(0.4);
  }

  async function still(seconds) {
    cameos.length = 0;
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

  const story = {
    say, wait, find, still, show, scare, dread,
    place: goTo,
    car: on => { carOn = on; },
    sound: name => Sound.cue(name),
    get name() { return player; },
  };

  function fillCard(big, small, note) {
    card.querySelector('h1').textContent = big;
    card.querySelector('h2').textContent = small;
    card.querySelector('p').textContent = note;
    card.querySelector('button').hidden = true;
    card.hidden = false;
  }

  function save(index) {
    try { localStorage.setItem('zodiac-bolum', index); } catch {}
  }

  function saved() {
    const asked = Number(new URLSearchParams(location.search).get('bolum')); // ?bolum=2
    if (asked >= 1 && asked <= EPISODES.length) return asked - 1;
    try { return Number(localStorage.getItem('zodiac-bolum')) || 0; } catch { return 0; }
  }

  async function playEpisode(index) {
    const again = index >= EPISODES.length; // bütün bölümleri bitirip geri dönmüş
    if (again) index = 0;
    const episode = EPISODES[index];
    save(index);
    cameos.length = glints.length = 0;
    goTo('dark');
    dread(0.1);
    nextGlint = 8;
    nextCameo = rand(20, 32);
    nextMessage = rand(25, 40);
    fillCard(`BÖLÜM ${index + 1}`, episode.name, episode.where);
    await wait(4);
    card.hidden = true;
    if (again) await say(`Yine mi geldin, ${player}?`);
    await episode.play(story);

    save(index + 1);
    dread(0.1);
    goTo('dark');
    const last = index + 1 >= EPISODES.length;
    fillCard(last ? 'SON' : `BÖLÜM ${index + 1} SONU`, last ? NEXT_TITLE : `sırada: ${EPISODES[index + 1].name}`, last ? TRUE_NOTE : '');
    const button = card.querySelector('button');
    button.textContent = last ? 'baştan' : 'devam';
    button.hidden = false;
    button.onclick = () => {
      card.hidden = true;
      playEpisode(last ? 0 : index + 1);
    };
  }

  /* ---------- yönetmen: arka plandaki korkular ---------- */

  let entered = false;
  let phase = 'run';     // run → hush → scare → black → run
  let phaseTime = 0;
  let nextGlint = 0, nextCameo = 0, nextMessage = 0;
  let breathed = false, scareCount = 0, screamFace = null;
  let flicker = 0, spike = 0;

  try { nameInput.value = localStorage.getItem('asagida-ad') || ''; } catch {}

  gate.addEventListener('submit', event => {
    event.preventDefault();
    const typed = nameInput.value.trim().replace(/\s+/g, ' ');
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
      if ((nextGlint -= dt) <= 0) {
        if (dreadLevel > 0.25 && place === 'dark') spawnGlint();
        nextGlint = rand(3, 7);
      }
      if ((nextCameo -= dt) <= 0) { // bazen uzakta bir an görünür
        if (!cameos.length && dreadLevel > 0.25) {
          if (Math.random() < 0.7) show('zodiac', { x: pick([rand(0.06, 0.2), rand(0.8, 0.94)]), size: rand(0.22, 0.4), time: rand(1.6, 3), peak: 0.85 });
          else show('symbol', { x: rand(0.2, 0.8), y: rand(0.2, 0.5), size: rand(0.18, 0.3), time: rand(1.4, 2.4) });
        }
        nextCameo = rand(16, 30);
      }
      if ((nextMessage -= dt) <= 0) {
        if (!caption.textContent) showMessage(rand(1.2, 2.2));
        nextMessage = rand(30, 55);
      }
      if (Math.random() < dt * 0.06) flicker = rand(0.2, 0.5); // ışık gidip geliyor
    } else if (phase === 'hush') {
      if (!breathed && phaseTime > 1.1) { breathed = true; Sound.closeBreath(); }
      if (phaseTime > 3.4) {
        screamFace = scareCount % 2 ? art.tilted : art.close;
        scareCount++;
        setPhase('scare');
        Sound.scream();
      }
    } else if (phase === 'scare') {
      if (phaseTime > 1.35) {
        setPhase('black');
        glints.length = 0;
      }
    } else if (phaseTime > 3) { // black
      Sound.restore();
      setPhase('run');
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

    ctx.globalAlpha = 1;
    drawPlace(step);
    drawCameos(step);

    for (let i = glints.length - 1; i >= 0; i--) {
      const e = glints[i];
      e.age += step;
      if (e.age > e.life) { glints.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = clamp(Math.min(e.age, e.life - e.age)) * 0.75;
      ctx.fillStyle = ctx.shadowColor = '#c9d6ea';
      ctx.shadowBlur = e.size;
      for (const side of [-1, 1]) {
        ctx.fillRect(e.x + side * e.size * 0.8 - e.size * 0.55, e.y, e.size * 1.1, 1.5);
        ctx.fillRect(e.x + side * e.size * 0.8 - e.size * 0.1, e.y + e.size * 0.2, e.size * 0.18, e.size * 0.18);
      }
      ctx.restore();
    }

    const base = Math.max(12, Math.min(34, W * H / 48000));
    const quietScene = place === 'dark' ? 1 : 0.55; // mekân görünsün diye daha seyrek
    const wanted = Math.round(base * quietScene * (entered ? 0.35 + 0.65 * dreadLevel : 1));
    while (words.length < wanted && !frozen) spawnWord(!entered);
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i];
      w.x += w.vx * step;
      w.y += w.vy * step;
      w.vx *= 1 - 0.15 * step;
      if (w.y > H + 20 || w.x < -w.img.width - 20 || w.x > W + 20) { words.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = clue && clue.found ? w.alpha * 0.2 : w.alpha;
      ctx.translate(w.x + w.img.width / 2, w.y + w.img.height / 2);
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
    const h = H * (0.55 + lunge * lunge * 0.47 + phaseTime * 0.08);
    const jolt = 30 * unit * (1 - phaseTime * 0.4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0a0000';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    // gözlük ve göğüsteki işaret birlikte ekranda kalsın
    ctx.translate(W / 2 + rand(-jolt, jolt), H * 0.24 + rand(-jolt, jolt));
    ctx.rotate(rand(-0.05, 0.05));
    ctx.drawImage(screamFace, -h * 0.4, -h * 0.25, h * 0.8, h);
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
    let dim = flicker && Math.sin(clock * 16) > 0.2 ? 0.6 : 1;
    let glitch = spike + (Math.random() < 0.01 ? 0.4 : 0.03);
    let radius = 0.55 + Math.sin(clock * 2.1) * 0.012;
    let red = 0;
    if (phase === 'hush') {
      dim = Math.max(0.2, 1 - phaseTime * 0.9);
      radius = Math.max(0.2, radius - phaseTime * 0.13);
      glitch = 0;
    } else if (phase === 'scare') {
      dim = 0.82; // fazlası siyah kumaşı ten rengine çeviriyor
      radius = 6;
      glitch = 0.35;
      red = 0.2;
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
