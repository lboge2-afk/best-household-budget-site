// Screenshot driver for HearthLedger: renders the served site in
// headless Chromium via CDP and saves JPEGs. Usage:
//   node shot.mjs <url> <out.jpg> <width> <height> [mobile] [scrollY]
// One fresh browser profile per shot, so localStorage starts empty
// and every render shows the seed data exactly.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/opt/meta-chromium/chrome';
const PORT = 9227;
const URL = process.argv[2];
const OUT = path.resolve(process.argv[3]);
const WIDTH = Number(process.argv[4] || 1280);
const HEIGHT = Number(process.argv[5] || 860);
const MOBILE = process.argv[6] === 'mobile';
const SCROLLY = Number(process.argv[7] || 0);
const QUALITY = 82;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(300);
  }
  throw new Error('devtools endpoint never came up: ' + url);
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hl-shot-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--no-sandbox',
  '--disable-gpu',
  '--allow-file-access-from-files',
  '--hide-scrollbars',
  `--window-size=${WIDTH},${HEIGHT}`,
  '--force-device-scale-factor=1',
  '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt',
  '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6',
  'about:blank',
], { stdio: 'ignore' });

try {
  await waitForHttp(`http://127.0.0.1:${PORT}/json/version`);
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  let loadResolve = null;
  const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Page.loadEventFired' && loadResolve) { loadResolve(); loadResolve = null; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text + ': ' + (m.params.exceptionDetails?.exception?.description || ''));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: MOBILE,
  });

  const loaded = new Promise((res) => { loadResolve = res; });
  await send('Page.navigate', { url: URL });
  await Promise.race([loaded, sleep(10000)]);
  await sleep(1200);
  const info = await send('Runtime.evaluate', {
    expression: `JSON.stringify({title: document.title, h1: document.querySelector('h1')?.textContent, viewChildren: document.getElementById('view')?.children.length, scrollH: document.documentElement.scrollHeight, bodyText: document.body.innerText.slice(0, 120)})`,
    returnByValue: true,
  });
  console.log('page:', info.result?.result?.value);
  if (errors.length) console.log('PAGE ERRORS:', JSON.stringify(errors, null, 1));
  if (SCROLLY > 0) {
    await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${SCROLLY})`, awaitPromise: false });
    await sleep(400);
  }
  const shotRes = await send('Page.captureScreenshot', { format: 'jpeg', quality: QUALITY });
  const buf = Buffer.from(shotRes.result.data, 'base64');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, buf);
  console.log(`${OUT}: ${buf.length} bytes (${(buf.length / 1024).toFixed(1)} KiB)`);
  ws.close();
} finally {
  chrome.kill('SIGKILL');
  fs.rmSync(profile, { recursive: true, force: true });
}
console.log('done');
