// Ortam sesleri tarayıcıda üretiliyor; fısıltı, çığlık ve efektler sounds.js'den.
const Sound = (() => {
  const AMBIENT = 0.5; // arka plan kısık, çığlık patlasın
  let ac, out, ambient, echo, noiseBuffer, heartTimer;
  let tension = 0;
  let quiet = false;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clips = {};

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
  function place(pan, wet, bus = ambient) {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    p.connect(bus);
    p.connect(gain(wet, echo));
    return p;
  }

  const anySide = () => (Math.random() < 0.5 ? -1 : 1) * rand(0.45, 0.95);

  function loadClips() {
    for (const [name, base64] of Object.entries(typeof SOUND_FILES === 'object' ? SOUND_FILES : {})) {
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      ac.decodeAudioData(bytes.buffer, buffer => { clips[name] = buffer; });
    }
  }

  // Hazır bir kaydı çalar; henüz yüklenmediyse false döner.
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

  /* ---------- sürekli ortam ---------- */

  function drone() {
    const low = filter('lowpass', 210, 5, gain(0.13, ambient));
    for (const f of [41.2, 41.65, 61.9, 87.3]) osc('sawtooth', f, low, 0);
    osc('sine', 0.05, gain(90, low.frequency), 0);

    const wind = filter('bandpass', 380, 3, gain(0.1, ambient, echo));
    noise(wind, 0);
    osc('sine', 0.083, gain(230, wind.frequency), 0);

    const thin = gain(0.006, ambient, echo);
    for (const f of [1244, 1318.5, 1329]) osc('sine', f, thin, 0);
    osc('sine', 0.13, gain(0.005, thin.gain), 0);
  }

  function heartbeat() {
    for (const [delay, peak] of [[0, 0.55], [0.23, 0.35]]) {
      const t = ac.currentTime + delay;
      const o = osc('sine', 105, envelope(ambient, t, peak * (0.35 + tension), 0.015, 0.22), t, t + 0.25);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.2);
    }
  }

  function beat() {
    heartTimer = setTimeout(beat, (1350 - tension * 700));
    if (ac.state === 'running' && !quiet) heartbeat();
  }

  /* ---------- ara sıra gelenler ---------- */

  // Kulağının dibinde anlaşılmayan bir fısıltı
  function whisper(bus) {
    const t = ac.currentTime;
    const side = place(anySide(), 0.5, bus);
    const level = gain(0, side);
    const a = filter('bandpass', 800, 7, level);
    const b = filter('bandpass', 2400, 9, level);
    let at = t;
    for (let i = Math.floor(rand(6, 15)); i > 0; i--) {
      const length = rand(0.07, 0.25);
      a.frequency.setValueAtTime(rand(450, 1100), at);
      b.frequency.setValueAtTime(rand(1700, 4200), at);
      level.gain.setValueAtTime(0, at);
      level.gain.linearRampToValueAtTime(rand(0.5, 1.3), at + length * 0.35);
      level.gain.linearRampToValueAtTime(0, at + length);
      at += length + rand(0, 0.1);
    }
    noise(a, t, at);
    noise(b, t, at);
    side.pan.linearRampToValueAtTime(-side.pan.value, at);
  }

  function iSeeYou() {
    if (!play('whisper', place(anySide(), 0.4), 2)) whisper();
  }

  // Uzun korku efekti: üst üste binmesin
  let horrorUntil = 0;
  function horror() {
    if (!clips.horror || ac.currentTime < horrorUntil) { strings(); return; }
    horrorUntil = ac.currentTime + 60;
    play('horror', ambient, 0.75);
  }

  // Duvarın arkasında biri mırıldanıyor
  function murmur() {
    const t = ac.currentTime;
    const level = gain(0, place(anySide(), 1.1));
    const formants = [[600, 8], [1000, 10], [2300, 12]].map(([f, q]) => filter('bandpass', f, q, level));
    const throat = gain(1);
    formants.forEach(f => throat.connect(f));
    const voice = osc('sawtooth', 95, throat, t, t + 4);
    let at = t;
    while (at < t + 3.6) {
      const length = rand(0.14, 0.4);
      voice.frequency.linearRampToValueAtTime(rand(72, 135), at + length);
      formants[0].frequency.linearRampToValueAtTime(rand(300, 850), at + length);
      formants[1].frequency.linearRampToValueAtTime(rand(800, 1900), at + length);
      level.gain.linearRampToValueAtTime(rand(0.25, 0.65), at + length * 0.5);
      level.gain.linearRampToValueAtTime(0.02, at + length);
      at += length;
    }
    level.gain.linearRampToValueAtTime(0, t + 4);
  }

  function breath(bus = ambient, loud = 0.5) {
    const t = ac.currentTime;
    const level = gain(0, place(anySide() * 0.7, 0.25, bus));
    const air = filter('bandpass', 900, 1.6, level);
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(loud * 0.7, t + 0.7);
    level.gain.linearRampToValueAtTime(0.01, t + 1.05);
    level.gain.linearRampToValueAtTime(loud, t + 1.35);
    level.gain.linearRampToValueAtTime(0, t + 2.5);
    air.frequency.setValueAtTime(1500, t);
    air.frequency.setValueAtTime(620, t + 1.05);
    noise(air, t, t + 2.5);
  }

  function knock() {
    const side = place(anySide(), 1);
    for (let i = 0; i < 3; i++) {
      const t = ac.currentTime + i * 0.42 + rand(0, 0.05);
      const o = osc('sine', 150, envelope(side, t, 0.7, 0.004, 0.16), t, t + 0.2);
      o.frequency.exponentialRampToValueAtTime(65, t + 0.12);
      noise(filter('lowpass', 900, 1, envelope(side, t, 0.35, 0.003, 0.08)), t, t + 0.1);
    }
  }

  // Yavaş yavaş yaklaşan adımlar
  function footsteps() {
    const from = anySide();
    for (let i = 0; i < 7; i++) {
      const t = ac.currentTime + i * 0.68;
      const side = place(from * (1 - i / 8), 0.8 - i * 0.09);
      noise(filter('lowpass', 220 + i * 70, 1, envelope(side, t, 0.2 + i * 0.13, 0.012, 0.2)), t, t + 0.25);
    }
  }

  // Bozuk bir müzik kutusu
  function musicBox() {
    const side = place(anySide(), 1.3);
    const notes = [880, 1046.5, 987.8, 659.3, 698.5, 659.3, 587.3, 622.3, 440];
    let t = ac.currentTime;
    notes.forEach((f, i) => {
      const pitch = f * rand(0.988, 1.012) * (1 - i * 0.004);
      osc('sine', pitch, envelope(side, t, 0.09, 0.004, 1.4), t, t + 1.5);
      osc('sine', pitch * 3.01, envelope(side, t, 0.018, 0.002, 0.5), t, t + 0.6);
      t += 0.42 + i * 0.045;
    });
  }

  function creak() {
    const t = ac.currentTime;
    const length = rand(0.9, 2.2);
    const wood = filter('bandpass', rand(650, 1300), 16, envelope(place(anySide(), 0.8), t, 0.5, 0.3, length));
    const o = osc('sawtooth', rand(38, 65), wood, t, t + length);
    o.frequency.linearRampToValueAtTime(rand(70, 140), t + length);
  }

  // Yükselen akortsuz yaylılar
  function strings() {
    const t = ac.currentTime;
    const level = gain(0, place(0, 0.9));
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(0.09, t + 4);
    level.gain.linearRampToValueAtTime(0, t + 5);
    const soft = filter('lowpass', 2600, 0.7, level);
    for (const f of [466, 494, 523, 698, 740]) {
      const o = osc('sawtooth', f, soft, t, t + 5);
      o.frequency.linearRampToValueAtTime(f * 1.09, t + 5);
    }
  }

  function event() {
    setTimeout(() => {
      if (ac.state === 'running' && !quiet) {
        const list = [whisper, iSeeYou, iSeeYou, murmur, breath, knock, creak, footsteps, musicBox, horror, horror];
        list[Math.floor(Math.random() * list.length)]();
      }
      event();
    }, rand(2.5, 6.5) * 1000);
  }

  /* ---------- dışarıya açılanlar ---------- */

  // Hikâyenin istediği anda çaldığı sesler
  function cue(name) {
    if (!ac) return;
    const list = { knock, footsteps, creak, murmur, musicBox, whisper: iSeeYou, breath: () => breath(), strings };
    if (list[name]) list[name]();
  }

  // Altyazı yazılırken tıkırtı
  function tick() {
    if (!ac) return;
    const t = ac.currentTime;
    noise(filter('bandpass', rand(1800, 2600), 6, envelope(out, t, 0.12, 0.002, 0.035)), t, t + 0.04);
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
    out = gain(0.85, limiter);
    ambient = gain(AMBIENT, out);

    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // büyük, boş bir bina yankısı
    const impulse = ac.createBuffer(2, ac.sampleRate * 4, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
    }
    const reverb = ac.createConvolver();
    reverb.buffer = impulse;
    reverb.connect(ambient);
    echo = gain(0.6, reverb);

    loadClips();
    drone();
    beat();
    event();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ac.suspend(); else ac.resume();
    });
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

  // Sessizliğin içinde tek bir nefes (ortam susukken bile duyulur)
  function closeBreath() {
    if (ac) breath(out, 0.28);
  }

  let screams = 0;

  // Fenerle bir yüzü yakaladığında
  function sting() {
    if (!ac) return;
    const t = ac.currentTime;
    const side = place(anySide(), 1);
    const level = envelope(side, t, 0.2, 0.01, 0.7);
    for (const f of [1480, 1568, 2093]) {
      const o = osc('sawtooth', f, level, t, t + 0.75);
      o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.7);
    }
  }

  function scream() {
    if (!ac) return;
    const t = ac.currentTime;
    const end = t + 1.5;

    // alttan gelen güm
    const boom = osc('sine', 150, envelope(out, t, 0.8, 0.006, 1.3), t, end);
    boom.frequency.exponentialRampToValueAtTime(28, t + 1);

    // iki kayıt sırayla; yoksa aşağıdaki üretilen çığlık
    if (play(screams++ % 2 ? 'scream2' : 'scream1', out, 1.25, 1.6)) return;
    const body = envelope(out, t, 1, 0.012, 1.5);
    body.connect(gain(0.35, echo));

    const distort = ac.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 512 - 1) * 9);
    distort.curve = curve;
    for (const [f, q, level] of [[950, 2.5, 0.9], [1600, 3, 0.8], [3100, 3, 0.7]]) {
      distort.connect(filter('bandpass', f, q, gain(level, body)));
    }
    distort.connect(gain(0.3, body));

    // sesi parçalayan titreme
    const shake = gain(75);
    osc('square', 31, shake, t, end);
    const rasp = gain(260);
    noise(filter('lowpass', 90, 1, rasp), t, end);

    const throat = gain(0.3, distort);
    for (const f of [466, 622, 659, 932]) {
      const o = osc('sawtooth', f, throat, t, end);
      o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.18);
      o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.9);
      o.frequency.exponentialRampToValueAtTime(f * 0.6, end);
      shake.connect(o.frequency);
      rasp.connect(o.frequency);
    }

    noise(filter('highpass', 1800, 0.7, envelope(out, t, 0.7, 0.004, 0.6)), t, end);
  }

  return { start, cue, tick, setTension, hush, restore, closeBreath, sting, scream };
})();
