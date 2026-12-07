// art.js içindeki resimleri üreten kod (node tools/make-art.mjs).
// Lake Berryessa tanık anlatımına göre kukuletalı figür, ekran kartında 3 boyutlu hesaplanır.
const Figure = (() => {
  const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';

  const FRAG = `
precision highp float;
uniform vec2 res, center;
uniform float zoom, tilt;
uniform vec3 keyDir, keyColor, rimColor, sideColor;

float hash(vec3 p) {
  p = fract(p * .3183099 + .1);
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
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.07; a *= .5; }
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
float rbox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
float smin(float a, float b, float k) {
  float h = clamp(.5 + .5 * (b - a) / k, 0., 1.);
  return mix(b, a, h) - k * h * (1. - h);
}

vec3 headSpace(vec3 p) {
  vec3 h = p - vec3(0., 1., 0.);
  float c = cos(tilt), s = sin(tilt);
  h.xy = mat2(c, s, -s, c) * h.xy;
  return h + vec3(0., 1., 0.);
}

float torso(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);
  float d = ell(p - vec3(0., .36, 0.), vec3(.5, .64, .31));
  d = smin(d, ell(p - vec3(0., -.2, 0.), vec3(.43, .4, .29)), .2);
  return smin(d, cap(q, vec3(0., .72, -.02), vec3(.46, .68, -.02), .2, .17), .14);
}

vec2 map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z);

  // mont, kollar, pantolon
  float coat = torso(p);
  coat = smin(coat, cap(q, vec3(.5, .67, -.02), vec3(.68, .04, -.02), .155, .118), .08);
  coat = smin(coat, cap(q, vec3(.68, .04, -.02), vec3(.66, -.52, .07), .118, .088), .05);
  float legs = cap(q, vec3(.18, -.42, 0.), vec3(.25, -1.1, 0.), .21, .145);
  legs = smin(legs, cap(q, vec3(.25, -1.1, 0.), vec3(.27, -1.66, 0.), .145, .13), .05);
  coat = smin(coat, legs, .07);
  coat += (fbm(p * vec3(7., 11., 7.)) - .5) * .028;
  vec2 r = vec2(coat, 1.);

  // eldiven ve botlar
  float leather = ell(q - vec3(.662, -.63, .09), vec3(.075, .1, .062));
  for (int i = 0; i < 4; i++) {
    float x = .612 + float(i) * .034;
    leather = smin(leather, cap(q, vec3(x, -.68, .11), vec3(x + .004, -.82 + abs(float(i) - 1.5) * .018, .13), .022, .016), .018);
  }
  leather = smin(leather, cap(q, vec3(.6, -.6, .1), vec3(.565, -.7, .16), .027, .019), .02);
  leather = min(leather, cap(q, vec3(.272, -1.6, 0.), vec3(.278, -1.86, .01), .138, .132));
  leather = min(leather, rbox(q - vec3(.282, -1.9, .1), vec3(.128, .11, .25), .09));
  if (leather < r.x) r = vec2(leather, 4.);

  // kukuleta: tepesi düz, omuzlara yayılan kumaş
  vec3 h = headSpace(p);
  float sag = h.x * h.x * .35; // düz tepenin köşeleri hafif düşük
  float hood = rbox(h - vec3(0., 1.43 - sag, .0), vec3(.3 - (1.5 - h.y) * .025, .33, .26), .09);
  hood = smin(hood, ell(h - vec3(0., 1.4, .02), vec3(.29, .35, .29)), .09);
  hood = smin(hood, cap(h * vec3(1., 1., 1.2), vec3(0., 1.13, 0.), vec3(0., .9, 0.), .25, .43), .2);
  float drape = smoothstep(1.55, .98, h.y);
  float folds = sin(h.x * 21. + h.y * 6. + noise(h * 3.5) * 6.) * .017 * drape;
  folds += sin((abs(h.x) * 1.4 - h.y) * 19. + noise(h * 5.) * 4.) * .009;
  hood += folds + (fbm(h * 8.) - .5) * .022;

  // göğüsten bele inen önlük
  float width = .29 + (1. - p.y) * .035;
  float hem = -.27 + noise(vec3(p.x * 11., 0., 0.)) * .05;
  float bib = max(torso(p) - .052, max(abs(p.x) - width, max(p.y - 1.16, hem - p.y)));
  bib = max(bib, .02 - p.z) + (fbm(p * 8.) - .5) * .016;
  bib += sin(p.x * 31. + noise(p * 3.) * 5.) * .009 * smoothstep(.9, -.2, p.y);
  float cloth = smin(hood, bib, .11);
  if (cloth < r.x) r = vec2(cloth, 2.);

  // göz deliklerinin üstündeki güneş gözlüğü
  float lens = rbox(vec3(abs(h.x) - .112, h.y - 1.455, h.z - .305), vec3(.09, .053, .016), .014);
  lens = min(lens, rbox(h - vec3(0., 1.488, .312), vec3(.03, .007, .007), .003));
  if (lens < r.x) r = vec2(lens, 3.);
  return r;
}

vec3 normal(vec3 p) {
  vec2 e = vec2(1., -1.) * .002;
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x +
                   e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float shadow(vec3 p, vec3 l) {
  float s = 1., t = .03;
  for (int i = 0; i < 32; i++) {
    float h = map(p + l * t).x;
    s = min(s, 10. * h / t);
    t += clamp(h, .02, .14);
    if (s < .01 || t > 2.) break;
  }
  return clamp(s, 0., 1.);
}
float occlusion(vec3 p, vec3 n) {
  float o = 0., w = 1.;
  for (int i = 1; i <= 5; i++) {
    float h = .03 * float(i);
    o += (h - map(p + n * h).x) * w;
    w *= .72;
  }
  return clamp(1. - 3. * o, 0., 1.);
}

void main() {
  vec2 uv = (gl_FragCoord.xy / res * 2. - 1.) * vec2(res.x / res.y, 1.) * zoom + center;
  vec3 ro = vec3(center, 9.);
  vec3 rd = normalize(vec3(uv, 0.) - ro);
  float t = 7.5, mat = 0.;
  for (int i = 0; i < 170; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < .0011) { mat = h.y; break; }
    t += h.x * .72;
    if (t > 11.) break;
  }
  if (mat < .5) { gl_FragColor = vec4(0.); return; }

  vec3 p = ro + rd * t;
  vec3 n = normal(p);
  vec3 col;
  float gloss = 0., sheen = .05, emit = 0.;

  if (mat < 2.5) {
    // kumaş dokuması
    vec3 weave = vec3(noise(p * 140.), noise(p * 140. + 7.), noise(p * 140. + 13.)) - .5;
    n = normalize(n + weave * .13);
    col = (mat < 1.5 ? vec3(.047, .048, .054) : vec3(.035, .033, .033)) * (.88 + .24 * fbm(p * 18.));
    if (mat < 1.5) {
      if (p.y > -.37 && p.y < -.28 && abs(p.x) < .5) { col = vec3(.02, .014, .01); gloss = .25; }
      if (abs(p.x) < .008 && p.y > -.28) col *= .3;
    } else {
      vec3 h = headSpace(p);
      // gözlüğün altındaki delikler
      float hole = length(vec2(abs(h.x) - .112, (h.y - 1.455) * 1.5));
      if (h.z > .2) col *= smoothstep(.085, .15, hole) * .8 + .2;
      // çarpı geçirilmiş daire
      vec2 c = p.xy - vec2(0., .37);
      float ring = abs(length(c) - .16) - .021;
      float cross = min(max(abs(c.x) - .02, abs(c.y) - .245), max(abs(c.y) - .02, abs(c.x) - .245));
      float paint = smoothstep(.006, -.006, min(ring, cross) + (noise(p * 60.) - .5) * .012);
      if (p.z > .12) {
        col = mix(col, vec3(.6, .57, .5) * (.45 + .9 * fbm(p * 26.)), paint);
        emit = paint * .07;
      }
    }
  } else if (mat < 3.5) {
    col = vec3(.006, .007, .009);
    gloss = 1.;
    sheen = .01;
  } else {
    col = vec3(.022, .017, .014) * (.7 + .6 * fbm(p * 30.));
    gloss = .45;
  }

  vec3 key = normalize(keyDir);
  float sh = shadow(p + n * .004, key);
  float ao = occlusion(p, n);
  float diff = max(dot(n, key), 0.);
  float facing = max(dot(n, -rd), 0.);
  float edge = pow(1. - facing, 2.6);

  vec3 lit = col * (diff * sh * keyColor * 3.2 + vec3(.35, .4, .5) * ao);
  lit += rimColor * edge * (max(dot(n, normalize(vec3(.9, .45, -.2))), 0.) * 1.6 + .12) * ao;
  lit += sideColor * edge * max(dot(n, normalize(vec3(-.95, .15, -.1))), 0.) * 1.5 * ao;
  lit += sheen * edge * keyColor * diff;
  lit += pow(max(dot(reflect(rd, n), key), 0.), mat > 2.5 && mat < 3.5 ? 90. : 24.) * gloss * keyColor * sh;
  if (mat > 2.5 && mat < 3.5) { // camdaki soluk yansımalar
    vec3 h = headSpace(p);
    float glare = smoothstep(.07, 0., length(vec2((abs(h.x) - .09) * .8, h.y - 1.485)));
    float point_ = smoothstep(.011, .003, length(vec2(abs(h.x) - .092, h.y - 1.468)));
    float sky = smoothstep(1.43, 1.5, h.y);
    lit += vec3(.05, .065, .09) * sky + vec3(.12, .14, .18) * glare + vec3(.9, .92, 1.) * point_;
  }
  lit += vec3(emit);
  lit = pow(max(lit, 0.), vec3(.8));
  gl_FragColor = vec4(lit, 1.);
}`;

  let gl, program, canvas;

  function setup() {
    canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  }

  // width x height boyutunda bir resim döndürür (iki katı çözünürlükte hesaplanıp küçültülür).
  function render({ width, height, ...options }) {
    if (!gl) setup();
    const W = width * 2, H = height * 2;
    canvas.width = W;
    canvas.height = H;
    gl.viewport(0, 0, W, H);
    gl.uniform2f(gl.getUniformLocation(program, 'res'), W, H);
    for (const [name, value] of Object.entries(options)) {
      const at = gl.getUniformLocation(program, name);
      if (!Array.isArray(value)) gl.uniform1f(at, value);
      else if (value.length === 2) gl.uniform2fv(at, value);
      else gl.uniform3fv(at, value);
    }
    gl.enable(gl.SCISSOR_TEST); // parça parça: ekran kartı zaman aşımına düşmesin
    for (let y = 0; y < H; y += 192) {
      gl.scissor(0, y, W, 192);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
    }
    const copy = document.createElement('canvas');
    copy.width = width;
    copy.height = height;
    const g = copy.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(canvas, 0, 0, width, height);
    return copy;
  }

  return { render };
})();
