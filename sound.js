// Bütün sesler tarayıcıda üretiliyor; hiç ses dosyası yok.
const Sound = (() => {
  const AMBIENT = 0.45; // arka plan kısık, çığlık patlasın
  let ac, out, ambient, noiseBuffer;
  const rand = (a, b) => a + Math.random() * (b - a);

  function gainNode(value, target) {
    const g = ac.createGain();
    g.gain.value = value;
    g.connect(target);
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
    n.start(start);
    n.stop(stop);
  }

  // Hızlı yükselip sönen vuruş
  function envelope(target, t, peak, attack, length) {
    const g = gainNode(0, target);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    return g;
  }

  // Sürekli alttan gelen uğultu
  function drone() {
    const low = filter('lowpass', 260, 4, gainNode(0.16, ambient));
    for (const f of [55, 55.7, 82.6]) osc('sawtooth', f, low, 0);
    const sway = gainNode(120, low.frequency);
    osc('sine', 0.07, sway, 0);

    const high = gainNode(0.008, ambient);
    for (const f of [622, 659.5]) osc('sine', f, high, 0);
    osc('sine', 0.11, gainNode(0.007, high.gain), 0);
  }

  function heartbeat() {
    for (const [delay, peak] of [[0, 0.7], [0.24, 0.45]]) {
      const t = ac.currentTime + delay;
      const o = osc('sine', 110, envelope(ambient, t, peak, 0.015, 0.22), t, t + 0.25);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.2);
    }
  }

  // Kulağının dibinde anlaşılmayan bir fısıltı
  function whisper() {
    const t = ac.currentTime;
    const pan = ac.createStereoPanner();
    pan.pan.value = Math.random() < 0.5 ? rand(-1, -0.5) : rand(0.5, 1);
    pan.connect(ambient);
    const level = gainNode(0, pan);
    const mouth = filter('bandpass', 2000, 5, level);
    let at = t;
    for (let i = Math.floor(rand(5, 13)); i > 0; i--) {
      const length = rand(0.07, 0.28);
      mouth.frequency.setValueAtTime(rand(900, 3800), at);
      level.gain.setValueAtTime(0, at);
      level.gain.linearRampToValueAtTime(rand(0.15, 0.4), at + length * 0.4);
      level.gain.linearRampToValueAtTime(0, at + length);
      at += length + rand(0, 0.09);
    }
    noise(mouth, t, at);
  }

  // Gıcırdayan kapı
  function creak() {
    const t = ac.currentTime;
    const length = rand(0.8, 2);
    const wood = filter('bandpass', rand(700, 1300), 14, envelope(ambient, t, 0.35, 0.3, length));
    const o = osc('sawtooth', rand(45, 70), wood, t, t + length);
    o.frequency.linearRampToValueAtTime(rand(75, 130), t + length);
  }

  function repeat(sound, min, max) {
    setTimeout(() => {
      if (ac.state === 'running') sound();
      repeat(sound, min, max);
    }, rand(min, max) * 1000);
  }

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
    out = gainNode(0.85, limiter);
    ambient = gainNode(AMBIENT, out);

    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    drone();
    repeat(heartbeat, 1.1, 1.5);
    repeat(whisper, 3, 9);
    repeat(creak, 8, 20);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ac.suspend(); else ac.resume();
    });
  }

  // Jumpscare çığlığı; ardından ortalık bir an tamamen susar.
  function scream() {
    if (!ac) return;
    const t = ac.currentTime;
    const end = t + 1.3;

    ambient.gain.cancelScheduledValues(t);
    ambient.gain.setValueAtTime(0, t);
    ambient.gain.setValueAtTime(0, end + 1.2);
    ambient.gain.linearRampToValueAtTime(AMBIENT, end + 4);

    const body = envelope(out, t, 0.9, 0.02, 1.3);
    const distort = ac.createWaveShaper();
    const curve = new Float32Array(512);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 256 - 1) * 8);
    distort.curve = curve;
    distort.connect(filter('highpass', 300, 0.7, body));

    const shake = ac.createGain(); // sesi titretir
    shake.gain.value = 70;
    osc('square', 27, shake, t, end);

    const throat = gainNode(0.35, distort);
    for (const f of [520, 553, 790]) {
      const o = osc('sawtooth', f, throat, t, end);
      o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.25);
      o.frequency.exponentialRampToValueAtTime(f * 0.8, end);
      shake.connect(o.frequency);
    }

    noise(filter('bandpass', 2600, 0.8, envelope(out, t, 0.8, 0.01, 0.9)), t, end);
    const boom = osc('sine', 140, envelope(out, t, 1, 0.01, 1), t, end);
    boom.frequency.exponentialRampToValueAtTime(32, t + 0.8);
  }

  return { start, scream };
})();
