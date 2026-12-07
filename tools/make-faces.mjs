// Kullanım: node tools/make-faces.mjs
// Edge ya da Chrome'u gizli açıp yüzleri hesaplar ve hepsini faces.js dosyasına gömer
// (ayrı resim dosyası olsaydı index.html bilgisayardan açılınca çalışmazdı).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const FACES = {
  stare:   { mouth: 0.02, wide: 0,    eyes: 0, seed: 3,  blood: 0.3 },
  grin:    { mouth: 0.05, wide: 1,    eyes: 0, seed: 11, blood: 0.7 },
  white:   { mouth: 0.22, wide: 0,    eyes: 1, seed: 23, blood: 1 },
  eyeless: { mouth: 0.12, wide: 0.75, eyes: 2, seed: 41, blood: 0.5 },
  gape:    { mouth: 0.55, wide: 0,    eyes: 0, seed: 29, blood: 0.8 },
  scream1: { mouth: 1,    wide: 0.25, eyes: 0, seed: 5,  blood: 1 },
  scream2: { mouth: 0.75, wide: 0.85, eyes: 1, seed: 17, blood: 1 },
};

const browser = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(existsSync);
const profile = mkdtempSync(join(tmpdir(), 'faces-'));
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

writeFileSync(join(profile, 'page.html'), `<script src="${pathToFileURL(join(here, 'face.js')).href}"></script>`);
await send('Page.navigate', { url: pathToFileURL(join(profile, 'page.html')).href });
await sleep(1500);

const images = {};
for (const [name, options] of Object.entries(FACES)) {
  images[name] = await run(`Faces.render(${JSON.stringify(options)}).toDataURL('image/webp', 0.9)`);
  console.log(name, Math.round(images[name].length / 1024), 'KB');
}
writeFileSync(join(here, '..', 'faces.js'),
  `// Otomatik üretildi: node tools/make-faces.mjs
const FACE_IMAGES = ${JSON.stringify(images, null, 1)};
`);

await send('Browser.close');
proc.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
