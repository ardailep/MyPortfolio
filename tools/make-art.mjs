// Kullanım: node tools/make-art.mjs
// Edge ya da Chrome'u gizli açıp figürü hesaplar, hepsini art.js dosyasına gömer
// (ayrı resim dosyası olsaydı index.html bilgisayardan açılınca çalışmazdı).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const ART = {
  // boydan: sahnelerde duran figür
  full: { width: 640, height: 1280, center: [0, -0.1], zoom: 2.06, tilt: 0,
    keyDir: [-0.35, 0.25, 0.9], keyColor: [0.75, 0.72, 0.68], rimColor: [0.5, 0.6, 0.78], sideColor: [0.3, 0.26, 0.2] },
  // yakın plan: jumpscare
  close: { width: 768, height: 960, center: [0, 1.04], zoom: 0.96, tilt: 0,
    keyDir: [0.15, -0.75, 0.65], keyColor: [1.25, 1.1, 0.9], rimColor: [0.4, 0.5, 0.7], sideColor: [0.55, 0.04, 0.03] },
  tilted: { width: 768, height: 960, center: [0, 1.04], zoom: 0.96, tilt: 0.24,
    keyDir: [0.75, -0.25, 0.6], keyColor: [1.1, 1.0, 0.85], rimColor: [0.6, 0.1, 0.08], sideColor: [0.35, 0.45, 0.65] },
};

const browser = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(existsSync);
const profile = mkdtempSync(join(tmpdir(), 'art-'));
const proc = spawn(browser, ['--headless=new', '--remote-debugging-port=9335', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let page;
for (let i = 0; i < 50 && !page; i++) {
  await sleep(200);
  page = await fetch('http://127.0.0.1:9335/json').then(r => r.json()).then(l => l.find(t => t.type === 'page')).catch(() => null);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0;
const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) pending.get(m.id)(m.result); };
const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async expression => {
  const reply = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception.description);
  return reply.result.value;
};

writeFileSync(join(profile, 'page.html'), `<script src="${pathToFileURL(join(here, 'figure.js')).href}"></script>`);
await send('Page.navigate', { url: pathToFileURL(join(profile, 'page.html')).href });
await sleep(1500);

const images = {};
for (const [name, options] of Object.entries(ART)) {
  images[name] = await run(`Figure.render(${JSON.stringify(options)}).toDataURL('image/webp', 0.9)`);
  console.log(name, Math.round(images[name].length / 1024), 'KB');
}
writeFileSync(join(here, '..', 'art.js'),
  `// Otomatik üretildi: node tools/make-art.mjs\nconst ART = ${JSON.stringify(images, null, 1)};\n`);

await send('Browser.close');
proc.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
