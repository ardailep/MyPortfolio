// Mekân sesleri ve efektler tarayıcıda üretiliyor; fısıltı, çığlık ve korku efekti sounds.js'den.
const Sound = (() => {
  const AMBIENT = 0.6; // arka plan kısık, çığlık patlasın
  let ac, out, ambient, echo, noiseBuffer;
  let tension = 0;
  let quiet = false;
  let current = null;      // çalan mekân: { name, bus, nodes, timers }
  let wantedPlace = 'dark';
  const clips = {};
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- yapı taşları ---------- */

  function gain(value, ...targets) {
    const g = ac.createGain();
    g.gain.value = value;
    targets.forEach(t => g.connect(t));
    return g;
  }

  function filter(type, freq, q, target) {
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(target);
    return f;
  }

  function osc(type, freq, target, start, stop) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(target);
    o.start(start);
    if (stop) o.stop(stop);
    return o;
  }

  function noise(target, start, stop) {
    const n = ac.createBufferSource();
    n.buffer = noiseBuffer;
    n.loop = true;
    n.connect(target);
    n.start(start, rand(0, 1.5));
    if (stop) n.stop(stop);
    return n;
  }

  // Hızlı yükselip sönen vuruş
  function envelope(target, t, peak, attack, length) {
    const g = gain(0, target);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    return g;
  }

  // Sesi sağa/sola koyup biraz da yankıya yollar.
  function place_(pan, wet, bus = ambient) {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    p.connect(bus);
    p.connect(gain(wet, echo));
    return p;
  }

  const anySide = () => (Math.random() < 0.5 ? -1 : 1) * rand(0.35, 0.9);

  function play(name, target, volume, length) {
    if (!clips[name]) return false;
    const t = ac.currentTime;
    const source = ac.createBufferSource();
    source.buffer = clips[name];
    const level = gain(volume, target);
    const end = Math.min(length || source.buffer.duration, source.buffer.duration);
    level.gain.setValueAtTime(volume, t + Math.max(0, end - 0.25));
    level.gain.linearRampToValueAtTime(0, t + end);
    source.connect(level);
    source.start(t);
    source.stop(t + end);
    return true;
  }

  /* ---------- mekân ortamları ---------- */

  // Her mekân: sürekli katmanlar (keep) ve aralıklı sesler (every)
  function chirp(bus) { // cırcır böceği
    const t = ac.currentTime;
    const side = place_(anySide(), 0.15, bus);
    const f = rand(4000, 4700);
    for (let i = 0; i < 5; i++) osc('sine', f, envelope(side, t + i * 0.055, 0.045, 0.008, 0.035), t + i * 0.055, t + i * 0.055 + 0.04);
  }

  function owl(bus) {
    const side = place_(anySide(), 1, bus);
    for (const [delay, length] of [[0, 0.3], [0.45, 0.2], [0.72, 0.55]]) {
      const t = ac.currentTime + delay;
      const o = osc('sine', 390, envelope(side, t, 0.11, 0.06, length), t, t + length + 0.05);
      o.frequency.linearRampToValueAtTime(350, t + length);
    }
  }

  function bird(bus) {
    const side = place_(anySide(), 0.6, bus);
    let t = ac.currentTime;
    for (let i = Math.floor(rand(2, 6)); i > 0; i--) {
      const f = rand(2200, 3800);
      const o = osc('sine', f, envelope(side, t, 0.07, 0.01, 0.11), t, t + 0.13);
      o.frequency.exponentialRampToValueAtTime(f * rand(0.7, 1.4), t + 0.1);
      t += rand(0.12, 0.22);
    }
  }

  function clockTick(bus) {
    const t = ac.currentTime;
    noise(filter('bandpass', 2200, 9, envelope(bus, t, 0.35, 0.002, 0.04)), t, t + 0.05);
  }

  function wind(bus, keep, freq, level) {
    const f = filter('bandpass', freq, 2, gain(level, bus));
    keep.push(noise(f, 0), osc('sine', 0.09, gain(freq * 0.5, f.frequency), 0));
  }

  function hum(bus, keep, freqs, level) {
    const low = filter('lowpass', 900, 1, gain(level, bus));
    freqs.forEach(f => keep.push(osc('sawtooth', f, low, 0)));
  }

  const PLACES = {
    dark: () => {},
    road: (bus, keep, every) => {
      wind(bus, keep, 320, 0.12);
      every(() => chirp(bus), 0.5, 1.1);
      every(() => chirp(bus), 0.7, 1.8);
      every(() => owl(bus), 9, 18);
    },
    park: (bus, keep, every) => {
      wind(bus, keep, 260, 0.07);
      hum(bus, keep, [120, 240.6], 0.025); // sokak lambasının cızırtısı
      every(() => chirp(bus), 0.8, 2);
      every(() => passing(bus), 11, 20);
    },
    booth: (bus, keep, every) => {
      wind(bus, keep, 220, 0.1);
      hum(bus, keep, [100, 200.7], 0.02);
      every(() => passing(bus), 6, 12);
      every(() => chirp(bus), 1.5, 4);
    },
    desk: (bus, keep, every) => {
      const rain = filter('highpass', 1900, 0.6, gain(0.05, bus));
      keep.push(noise(rain, 0));
      hum(bus, keep, [60, 90.3], 0.025);
      every(() => clockTick(bus), 1, 1);
      every(typewriter, 9, 17);
    },
    lake: (bus, keep, every) => {
      const water = filter('lowpass', 520, 1, gain(0.12, bus));
      const swell = gain(0.55, water); // kıyıya vuran dalgacıklar
      keep.push(noise(swell, 0), osc('sine', 0.31, gain(0.45, swell.gain), 0));
      wind(bus, keep, 480, 0.05);
      every(() => bird(bus), 2.5, 7);
    },
    city: (bus, keep, every) => {
      const traffic = filter('lowpass', 170, 0.8, gain(0.3, bus));
      keep.push(noise(traffic, 0));
      keep.push(noise(filter('highpass', 3200, 0.6, gain(0.018, bus)), 0));
      every(foghorn, 10, 19);
      every(() => passing(bus), 7, 15);
    },
  };

  function setPlace(name) {
    wantedPlace = name;
    if (!ac || (current && current.name === name)) return;
    const t = ac.currentTime;
    if (current) { // eskisini yavaşça kıs, sonra kapat
      const old = current;
      old.timers.forEach(clearTimeout);
      old.dead = true;
      old.bus.gain.setTargetAtTime(0.0001, t, 0.4);
      setTimeout(() => { old.nodes.forEach(n => n.stop()); old.bus.disconnect(); }, 2200);
    }
    const here = { name, bus: gain(0.0001, ambient), nodes: [], timers: [], dead: false };
    here.bus.gain.setTargetAtTime(1, t, 0.6);
    const every = (sound, min, max) => {
      const index = here.timers.push(0) - 1;
      const next = () => {
        here.timers[index] = setTimeout(() => {
          if (here.dead) return;
          if (ac.state === 'running' && !quiet) sound();
          next();
        }, rand(min, max) * 1000);
      };
      next();
    };
    current = here;
    PLACES[name](here.bus, here.nodes, every);
  }

  /* ---------- hikâye efektleri ---------- */

  function engine(t, length, from, to, level) {
    const side = place_(from, 0.2);
    side.pan.linearRampToValueAtTime(to, t + length);
    const g = gain(0, side);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + length * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + length);
    const low = filter('lowpass', 240, 3, g);
    for (const f of [41, 62, 83]) {
      const o = osc('sawtooth', f, low, t, t + length);
      o.frequency.linearRampToValueAtTime(f * 0.7, t + length);
    }
    noise(filter('bandpass', 700, 1, gain(0.35, g)), t, t + length); // çakılda lastik
  }

  function passing(bus) {
    const t = ac.currentTime;
    const side = place_(-0.9, 0.5, bus);
    side.pan.linearRampToValueAtTime(0.9, t + 4);
    const g = gain(0, side);
    g.gain.linearRampToValueAtTime(0.22, t + 2);
    g.gain.linearRampToValueAtTime(0, t + 4);
    noise(filter('lowpass', 420, 1, g), t, t + 4);
  }

  function carArrive() { engine(ac.currentTime, 3.8, -0.95, -0.35, 0.55); }
  function carLeave() { engine(ac.currentTime, 4, -0.2, 0.95, 0.5); }

  function carDoor() {
    const side = place_(-0.4, 0.5);
    const t = ac.currentTime;
    noise(filter('bandpass', 1500, 4, envelope(side, t, 0.5, 0.002, 0.07)), t, t + 0.1);
    for (const delay of [0.55, 0.57]) {
      const at = t + delay;
      noise(filter('lowpass', 500, 1, envelope(side, at, 1, 0.003, 0.18)), at, at + 0.2);
      osc('sine', 85, envelope(side, at, 0.6, 0.003, 0.2), at, at + 0.22);
    }
  }

  // Çakılda ağır ağır yaklaşan botlar
  function gravel() {
    const from = anySide();
    for (let i = 0; i < 7; i++) {
      const t = ac.currentTime + i * 0.62;
      const side = place_(from * (1 - i / 8), 0.4 - i * 0.04);
      const level = 0.18 + i * 0.11;
      noise(filter('bandpass', rand(1300, 2100), 1.2, envelope(side, t, level, 0.02, 0.16)), t, t + 0.2);
      noise(filter('lowpass', 180, 1, envelope(side, t, level * 2, 0.005, 0.14)), t, t + 0.18);
    }
  }

  function phoneRing() {
    const side = place_(0.15, 0.7);
    for (const start of [0, 2.2]) {
      const t = ac.currentTime + start;
      const bell = gain(0, side);
      for (let i = 0; i < 28; i++) { // çekicin zile vuruşu
        bell.gain.setValueAtTime(0.16, t + i * 0.042);
        bell.gain.setValueAtTime(0.03, t + i * 0.042 + 0.024);
      }
      bell.gain.setTargetAtTime(0, t + 1.18, 0.12);
      for (const f of [1050, 1320, 2140]) osc('sine', f, bell, t, t + 1.7);
    }
  }

  // Hattın öbür ucunda biri nefes alıyor
  function phoneBreath() {
    const t = ac.currentTime;
    const line = filter('bandpass', 1100, 1.4, gain(1, out));
    noise(gain(0.025, line), t, t + 8);
    for (let i = 0; i < 3; i++) {
      const at = t + 0.4 + i * 2.5;
      const g = gain(0, line);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.28, at + 0.8);
      g.gain.linearRampToValueAtTime(0.02, at + 1.1);
      g.gain.linearRampToValueAtTime(0.36, at + 1.4);
      g.gain.linearRampToValueAtTime(0, at + 2.3);
      noise(g, at, at + 2.4);
    }
  }

  function hangUp() {
    const t = ac.currentTime;
    noise(filter('bandpass', 900, 3, envelope(out, t, 0.9, 0.002, 0.09)), t, t + 0.1);
    for (let i = 0; i < 4; i++) {
      const at = t + 0.5 + i * 0.55;
      const g = gain(0, out);
      g.gain.setValueAtTime(0.07, at);
      g.gain.setValueAtTime(0, at + 0.28);
      for (const f of [480, 620]) osc('sine', f, g, at, at + 0.3);
    }
  }

  function typewriter() {
    let t = ac.currentTime;
    const side = place_(-0.3, 0.3);
    for (let i = Math.floor(rand(14, 26)); i > 0; i--) {
      noise(filter('bandpass', rand(1700, 3200), 3, envelope(side, t, rand(0.35, 0.6), 0.001, 0.035)), t, t + 0.04);
      t += Math.random() < 0.12 ? rand(0.3, 0.5) : rand(0.08, 0.16);
    }
    osc('sine', 2090, envelope(side, t, 0.13, 0.002, 0.9), t, t + 1);
  }

  function paper() {
    const t = ac.currentTime;
    const side = place_(0.3, 0.2);
    for (let i = 0; i < 9; i++) {
      const at = t + i * 0.07 + rand(0, 0.03);
      noise(filter('highpass', rand(2500, 5000), 0.8, envelope(side, at, rand(0.08, 0.25), 0.01, 0.09)), at, at + 0.1);
    }
  }

  function siren() {
    const t = ac.currentTime;
    const g = gain(0, place_(0.6, 1.4));
    g.gain.linearRampToValueAtTime(0.09, t + 2.5);
    g.gain.linearRampToValueAtTime(0, t + 7);
    const o = osc('triangle', 650, filter('lowpass', 1500, 1, g), t, t + 7);
    for (let i = 0; i < 6; i++) {
      o.frequency.linearRampToValueAtTime(920, t + i * 1.2 + 0.6);
      o.frequency.linearRampToValueAtTime(640, t + i * 1.2 + 1.2);
    }
  }

  function foghorn() {
    const t = ac.currentTime;
    const g = gain(0, place_(-0.7, 1.5));
    g.gain.linearRampToValueAtTime(0.16, t + 0.4);
    g.gain.setValueAtTime(0.16, t + 2.2);
    g.gain.linearRampToValueAtTime(0, t + 3);
    const low = filter('lowpass', 300, 2, g);
    for (const f of [98, 98.9, 147]) osc('sawtooth', f, low, t, t + 3.1);
  }

  function morse() {
    let t = ac.currentTime;
    const side = place_(anySide(), 0.4);
    for (let i = 0; i < 22; i++) {
      const length = Math.random() < 0.4 ? 0.2 : 0.07;
      const g = gain(0, side);
      g.gain.setValueAtTime(0.07, t);
      g.gain.setValueAtTime(0, t + length);
      osc('square', 700, filter('bandpass', 700, 6, g), t, t + length + 0.02);
      t += length + (Math.random() < 0.2 ? 0.25 : 0.07);
    }
  }

  function knock() {
    const side = place_(anySide(), 1);
    for (let i = 0; i < 3; i++) {
      const t = ac.currentTime + i * 0.42 + rand(0, 0.05);
      const o = osc('sine', 150, envelope(side, t, 0.7, 0.004, 0.16), t, t + 0.2);
      o.frequency.exponentialRampToValueAtTime(65, t + 0.12);
      noise(filter('lowpass', 900, 1, envelope(side, t, 0.35, 0.003, 0.08)), t, t + 0.1);
    }
  }

  function whisper() { play('whisper', place_(anySide(), 0.4), 1.8); }
  function horror() { play('horror', ambient, 0.7); }

  const CUES = { carArrive, carLeave, carDoor, gravel, phoneRing, phoneBreath, hangUp, typewriter, paper, siren, foghorn, morse, knock, whisper, horror };

  /* ---------- gerilim ---------- */

  function beat() {
    setTimeout(beat, 1350 - tension * 700);
    if (ac.state !== 'running' || quiet) return;
    for (const [delay, peak] of [[0, 0.55], [0.23, 0.35]]) {
      const t = ac.currentTime + delay;
      const o = osc('sine', 105, envelope(ambient, t, peak * (0.1 + tension), 0.015, 0.22), t, t + 0.25);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.2);
    }
  }

  // Ara sıra, gerilim yüksekken: fısıltı ve korku efekti
  let horrorUntil = 0;
  function lurk() {
    setTimeout(() => {
      if (ac.state === 'running' && !quiet && tension > 0.35) {
        if (Math.random() < 0.65) whisper();
        else if (ac.currentTime > horrorUntil) { horrorUntil = ac.currentTime + 60; horror(); }
      }
      lurk();
    }, rand(9, 17) * 1000);
  }

  /* ---------- dışarıya açılanlar ---------- */

  // Yalnızca bir tıklama içinden çağrılmalı, yoksa tarayıcı sesi engeller.
  function start() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (ac || !AudioContext) return;
    ac = new AudioContext();
    ac.resume();

    const limiter = ac.createDynamicsCompressor(); // kulağa zarar vermesin
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.connect(ac.destination);
    out = gain(0.85, limiter);
    ambient = gain(AMBIENT, out);

    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const impulse = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
    }
    const reverb = ac.createConvolver();
    reverb.buffer = impulse;
    reverb.connect(ambient);
    echo = gain(0.45, reverb);

    for (const [name, base64] of Object.entries(typeof SOUND_FILES === 'object' ? SOUND_FILES : {})) {
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      ac.decodeAudioData(bytes.buffer, buffer => { clips[name] = buffer; });
    }

    // her yerde alttan gelen ince bir gerilim
    const low = filter('lowpass', 190, 4, gain(0.07, ambient));
    for (const f of [41.2, 41.65, 61.9]) osc('sawtooth', f, low, 0);
    osc('sine', 0.05, gain(80, low.frequency), 0);

    setPlace(wantedPlace);
    beat();
    lurk();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ac.suspend(); else ac.resume();
    });
  }

  function cue(name) {
    if (ac && CUES[name]) CUES[name]();
  }

  // Altyazı yazılırken daktilo tıkırtısı
  function tick() {
    if (!ac) return;
    const t = ac.currentTime;
    noise(filter('bandpass', rand(1800, 2600), 6, envelope(out, t, 0.14, 0.002, 0.035)), t, t + 0.04);
  }

  function setTension(value) { tension = value; }

  // Jumpscare öncesi: her şey birden susar.
  function hush() {
    if (!ac) return;
    quiet = true;
    ambient.gain.setTargetAtTime(0.0001, ac.currentTime, 0.12);
  }

  function restore() {
    if (!ac) return;
    quiet = false;
    ambient.gain.cancelScheduledValues(ac.currentTime);
    ambient.gain.setTargetAtTime(AMBIENT, ac.currentTime, 1.2);
  }

  // Sessizliğin içinde kumaşın altından tek bir nefes
  function closeBreath() {
    if (!ac) return;
    const t = ac.currentTime;
    const g = gain(0, out);
    const air = filter('lowpass', 1100, 1, g);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.7);
    g.gain.linearRampToValueAtTime(0.01, t + 1.05);
    g.gain.linearRampToValueAtTime(0.3, t + 1.4);
    g.gain.linearRampToValueAtTime(0, t + 2.4);
    noise(air, t, t + 2.5);
  }

  // Fenerle bir şey bulununca
  function sting() {
    if (!ac) return;
    const t = ac.currentTime;
    const level = envelope(place_(0, 1), t, 0.14, 0.01, 0.8);
    for (const f of [740, 784, 1109]) osc('sawtooth', f, level, t, t + 0.85);
  }

  let screams = 0;
  function scream() {
    if (!ac) return;
    const t = ac.currentTime;
    const end = t + 1.5;

    const boom = osc('sine', 150, envelope(out, t, 0.9, 0.006, 1.3), t, end);
    boom.frequency.exponentialRampToValueAtTime(28, t + 1);
    noise(filter('highpass', 1800, 0.7, envelope(out, t, 0.5, 0.004, 0.5)), t, end);
    const brass = envelope(out, t, 0.28, 0.02, 1.4); // gergin yaylı patlaması
    for (const f of [233, 247, 466, 494, 932]) osc('sawtooth', f, brass, t, end);

    play(screams++ % 2 ? 'scream2' : 'scream1', out, 1.2, 1.6);
  }

  return { start, cue, tick, setPlace, setTension, hush, restore, closeBreath, sting, scream };
})();
