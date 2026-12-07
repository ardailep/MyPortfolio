// faces.js içindeki resimleri üreten kod (node tools/make-faces.mjs).
// Yüzler elle çizilmedi: ekran kartında 3 boyutlu olarak hesaplanıyor
// (şekil, alttan ışık, gölge, deri dokusu, damarlar, dişler).
const Faces = (() => {
  const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';

  const FRAG = `
precision highp float;
uniform vec2 res;
uniform float mouth, wide, eyes, seed, blood;

float hash(vec3 p) {
  p = fract(p * .3183099 + seed * .0173);
  p *= 17.;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                 mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                 mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= .5; }
  return v;
}

float ell(vec3 p, vec3 r) {
  float a = length(p / r), b = length(p / (r * r));
  return a * (a - 1.) / b;
}
float cap(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float smin(float a, float b, float k) {
  float h = clamp(.5 + .5 * (b - a) / k, 0., 1.);
  return mix(b, a, h) - k * h * (1. - h);
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

float mouthW() { return .21 + wide * .24; }
float mouthH() { return .022 + mouth * .33 + wide * .045; }
float mouthY() { return -.5 - mouth * .15; }
float curve(float x) { return wide * 1.05 * x * x; }

float mouthHole(vec3 p) {
  return ell(vec3(p.x, p.y - mouthY() - curve(p.x), p.z - .84), vec3(mouthW(), mouthH(), .44));
}

float skin(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = ell(p - vec3(0., .18, 0.), vec3(.7, .92, .76));
  d = smin(d, ell(p - vec3(0., -.44 - mouth * .2, .15), vec3(.42, .52 + mouth * .15, .55)), .24);
  d = smin(d, cap(q, vec3(0., .25, .7), vec3(.45, .28, .57), .08, .11), .13);
  d = smin(d, length(q - vec3(.42, -.13, .53)) - .16, .17);
  d = smax(d, -(length(q - vec3(.53, -.47, .73)) - .21), .2);
  d = smax(d, -(length(q - vec3(.76, .3, .5)) - .2), .2);
  if (eyes < 1.5) {
    float side = p.x > 0. ? 1. : -.8;
    d = smax(d, -ell(q - vec3(.29, .06 + side * .012, .8), vec3(.215, .18 + side * .014, .31)), .08);
  }
  d = smin(d, cap(p, vec3(0., .14, .71), vec3(0., -.2, .89), .028, .042), .09);
  d = smin(d, length(q - vec3(.046, -.215, .815)) - .024, .045);
  d = smax(d, -(length(q - vec3(.034, -.25, .885)) - .026), .012);
  d = smin(d, cap(p, vec3(0., -1.8, -.2), vec3(0., -.6, -.02), .3, .27), .2);
  return smax(d, -mouthHole(p), .045);
}

float teeth(vec3 p) {
  float cell = .058;
  float n = floor(mouthW() * .82 / cell);
  float id = clamp(floor(p.x / cell + .5), -n, n);
  float x = id * cell;
  float e = mouthH() * sqrt(max(0., 1. - x * x / (mouthW() * mouthW())));
  float y = mouthY() + curve(x);
  float z = .75 - x * x * 1.15;
  float lean = (hash(vec3(id, 3., 9.)) - .5) * .5;
  vec3 q = vec3(p.x - x - (p.y - y - e) * lean, p.y, p.z);
  vec3 s = vec3(p.x - x + (p.y - y + e) * lean, p.y, p.z);
  float h1 = hash(vec3(id, 1., 2.)), h2 = hash(vec3(id, 7., 4.));
  float top = min(e * 1.15, h1 < .2 ? .012 : .035 + .13 * h1 * h1);
  float low = min(e * 1.15, h2 < .25 ? .01 : .03 + .11 * h2 * h2);
  float a = cap(q, vec3(0., y + e + .015, z), vec3(0., y + e - top, z + .025), .017 + .012 * h2, .004);
  float b = cap(s, vec3(0., y - e - .015, z - .02), vec3(0., y - e + low, z), .015 + .012 * h1, .004);
  return min(a, b) * .85;
}

vec2 map(vec3 p) {
  vec2 r = vec2(skin(p), 1.);
  if (eyes < 1.5) {
    float e = length(vec3(abs(p.x), p.y, p.z) - vec3(.29, .06, .48)) - .13;
    if (e < r.x) r = vec2(e, 2.);
  }
  if (r.x < .5 && p.z > .3 && p.y < .1) {
    float t = teeth(p);
    if (t < r.x) r = vec2(t, 3.);
  }
  return r;
}

vec3 normal(vec3 p) {
  vec2 e = vec2(1., -1.) * .0022;
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x +
                   e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}

float shadow(vec3 p, vec3 l) {
  float s = 1., t = .03;
  for (int i = 0; i < 28; i++) {
    float h = map(p + l * t).x;
    s = min(s, 9. * h / t);
    t += clamp(h, .025, .12);
    if (s < .01 || t > 1.6) break;
  }
  return clamp(s, 0., 1.);
}

float occlusion(vec3 p, vec3 n) {
  float o = 0., w = 1.;
  for (int i = 1; i <= 5; i++) {
    float h = .035 * float(i);
    o += (h - map(p + n * h).x) * w;
    w *= .7;
  }
  return clamp(1. - 3.2 * o, 0., 1.);
}

void main() {
  vec2 uv = (gl_FragCoord.xy / res * 2. - 1.) * vec2(1.12, 1.4) - vec2(0., .1);
  vec3 ro = vec3(0., -.1, 4.2);
  vec3 rd = normalize(vec3(uv, 0.) - ro);
  float t = 2.4, mat = 0.;
  for (int i = 0; i < 110; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < .0012) { mat = h.y; break; }
    t += h.x * .7;
    if (t > 6.) break;
  }
  if (mat < .5) { gl_FragColor = vec4(0.); return; }

  vec3 p = ro + rd * t;
  vec3 n = normal(p);
  vec3 col;
  float gloss = .12, glow = 0.;

  if (mat < 1.5) {
    // gözenek ve kırışık pürüzü
    vec2 e = vec2(.006, 0.);
    float f0 = fbm(p * 22.);
    vec3 grad = vec3(fbm((p + e.xyy) * 22.), fbm((p + e.yxy) * 22.), fbm((p + e.yyx) * 22.)) - f0;
    n = normalize(n - grad * 1.35);

    float m = fbm(p * 3.6);
    col = mix(vec3(.62, .58, .52), vec3(.34, .33, .34), smoothstep(.32, .68, m));
    col *= .82 + .36 * fbm(p * 13.);
    float vein = 1. - smoothstep(0., .028, abs(fbm(p * 3. + fbm(p * 6.)) - .5));
    col = mix(col, vec3(.17, .17, .25), vein * .6 * smoothstep(.1, .7, abs(p.x) + p.y * .45));

    float ring = length((vec2(abs(p.x), p.y) - vec2(.29, .05)) * vec2(1., 1.15));
    if (eyes < 1.5) col = mix(col, vec3(.1, .045, .06), smoothstep(.36, .13, ring));

    float lips = length(vec2(p.x / (mouthW() + .02), (p.y - mouthY() - curve(p.x)) / (mouthH() + .055)));
    col = mix(col, vec3(.17, .045, .045), smoothstep(1.3, .92, lips));
    if (mouthHole(p) < .035 && p.z < .95) { col = vec3(.075, .004, .004); gloss = .35; }

    float streak = fbm(vec3(p.x * 30., p.y * 2.2, seed));
    float tear = smoothstep(.5, .6, streak) * smoothstep(.13, .05, abs(abs(p.x) - .29))
               * smoothstep(-.05, -.13, p.y) * smoothstep(-.8, -.3, p.y);
    float drool = smoothstep(.52, .62, streak) * smoothstep(mouthW() * .8, 0., abs(p.x))
               * smoothstep(0., -.05, p.y - mouthY() + mouthH()) * smoothstep(-1.15, -.7, p.y);
    float wet = clamp(tear + drool, 0., 1.) * blood;
    col = mix(col, vec3(.09, .0, .0), wet);
    gloss = mix(gloss, .8, wet);
  } else if (mat < 2.5) {
    vec2 c = vec2(p.x > 0. ? .29 : -.29, .06);
    float r = length(p.xy - c - vec2(p.x > 0. ? -.012 : .016, -.004));
    gloss = 1.;
    if (eyes < .5) {            // kapkara göz, iğne ucu gibi ışık
      col = vec3(.008);
      glow = smoothstep(.024, .012, r);
    } else {                    // süt beyazı göz, küçücük bebek
      float v = 1. - smoothstep(0., .03, abs(fbm(p * 24.) - .5));
      col = mix(vec3(.55, .51, .43), vec3(.3, .02, .02), v * smoothstep(.02, .09, r));
      col = mix(col, vec3(.22, .02, .02), smoothstep(.05, .115, r));
      col = mix(vec3(.01), col, smoothstep(.016, .027, r));
      glow = .12 * smoothstep(.022, .04, r) * smoothstep(.1, .05, r);
    }
  } else {
    col = mix(vec3(.5, .43, .27), vec3(.2, .12, .07), fbm(p * 20.));
    gloss = .6;
  }

  vec3 key = normalize(vec3(.22, -.72, .66));
  float sh = shadow(p + n * .004, key);
  float ao = occlusion(p, n);
  float diff = max(dot(n, key), 0.);
  float side = max(dot(n, normalize(vec3(-.95, .3, -.05))), 0.);
  float rim = pow(1. - max(dot(n, -rd), 0.), 3.);

  vec3 lit = col * (diff * sh * vec3(1.35, 1.22, 1.08) + vec3(.045, .05, .065) * ao);
  lit += col * side * vec3(.34, .03, .02) * ao;
  lit += vec3(.07, .09, .12) * rim * ao;
  lit += pow(max(dot(reflect(rd, n), key), 0.), 42.) * gloss * sh * .8;
  lit *= .35 + .65 * ao;
  lit = mix(lit, col, glow);
  lit = pow(max(lit, 0.), vec3(.82));

  float alpha = smoothstep(-.12, .5, p.z) * smoothstep(-1.4, -.65, p.y);
  alpha *= smoothstep(0., .42, max(dot(n, -rd), 0.) + .08);
  gl_FragColor = vec4(lit * alpha, alpha);
}`;

  const W = 1536, H = 1920;
  let gl, program, canvas;

  function setup() {
    canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
    if (!gl) return false;
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        return false;
      }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return false;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    return true;
  }

  // Bir yüzü hesaplayıp normal bir resim olarak döndürür; WebGL yoksa null.
  function render(options) {
    if (!gl && !setup()) return null;
    gl.uniform2f(gl.getUniformLocation(program, 'res'), W, H);
    for (const [name, value] of Object.entries(options)) {
      gl.uniform1f(gl.getUniformLocation(program, name), value);
    }
    gl.enable(gl.SCISSOR_TEST); // tek seferde çizersek ekran kartı zaman aşımına düşebilir
    for (let y = 0; y < H; y += 192) {
      gl.scissor(0, y, W, 192);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
    }
    const copy = document.createElement('canvas');
    copy.width = W / 2;
    copy.height = H / 2;
    const g = copy.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(canvas, 0, 0, W / 2, H / 2);
    return copy;
  }

  return { render };
})();
