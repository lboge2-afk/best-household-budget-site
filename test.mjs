// Interaction test for HearthLedger: drives the real site in headless
// Chromium via CDP and asserts the controls actually work. Prints PASS
// or FAIL per check and exits non-zero on any failure.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/opt/meta-chromium/chrome';
const PORT = 9228;
const BASE = 'file:///home/hatch/makefun/budget-site-repo/app/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch {}
    await sleep(300);
  }
  throw new Error('devtools never came up');
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hl-test-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars',
  '--window-size=1280,860', '--force-device-scale-factor=1',
  '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt',
  '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6',
  'about:blank',
], { stdio: 'ignore' });

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? ' — ' + detail : ''}`);
}

try {
  await waitForHttp(`http://127.0.0.1:${PORT}/json/version`);
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
    if (m.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id; pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evalJs = async (expr) =>
    (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
  await send('Page.enable');
  await send('Runtime.enable');

  const go = async (hash) => {
    await evalJs(`location.hash = '${hash}'`);
    await sleep(500);
  };

  await send('Page.navigate', { url: BASE + '#/dashboard' });
  await sleep(1500);

  // 1. Dashboard numbers are the seed numbers.
  const dash = await evalJs(`document.getElementById('view').innerText`);
  check('dashboard shows income $10,050.00', dash.includes('$10,050.00'));
  check('dashboard shows spent $4,708.21', dash.includes('$4,708.21'));
  check('dashboard shows left $3,841.79', dash.includes('$3,841.79'));
  check('dashboard shows groceries over budget 102%', dash.includes('102%'));

  // 2. Add a transaction: $25.00 groceries on Nov 28.
  await go('#/transactions');
  await evalJs(`(() => {
    const f = document.querySelector('[data-add-form]');
    f.querySelector('[name=desc]').value = 'Test shop — apples';
    f.querySelector('[name=amount]').value = '25.00';
    f.querySelector('[name=category]').value = 'groceries';
    f.querySelector('[name=date]').value = '2026-11-28';
    f.requestSubmit();
  })()`);
  await sleep(600);
  const afterAdd = await evalJs(`document.getElementById('view').innerText`);
  check('added transaction appears in the list', afterAdd.includes('Test shop — apples'));
  await go('#/dashboard');
  const dash2 = await evalJs(`document.getElementById('view').innerText`);
  check('dashboard spent updates to $4,733.21 after add', dash2.includes('$4,733.21'), dash2.match(/\$4,7\d\d\.\d\d/g)?.join(','));
  check('dashboard left updates to $3,816.79 after add', dash2.includes('$3,816.79'));

  // 3. Search filter narrows the table.
  await go('#/transactions');
  await evalJs(`(() => { const s = document.getElementById('tx-search'); s.value = 'GreenMart'; s.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(500);
  const filtered = await evalJs(`[...document.querySelectorAll('.tx-table tbody tr')].map(r => r.innerText).join(' | ')`);
  const rows = filtered.split(' | ').filter(Boolean).length;
  check('search "GreenMart" narrows to 6 rows', rows === 6, `${rows} rows`);

  // 4. Category filter.
  await evalJs(`(() => { const s = document.getElementById('tx-search'); s.value = ''; s.dispatchEvent(new Event('input', {bubbles:true})); const c = document.getElementById('tx-category'); c.value = 'dining'; c.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(500);
  const catFiltered = await evalJs(`document.querySelector('.page-sub').innerText`);
  check('category filter shows 6 dining rows', catFiltered.includes('6 of 50 shown'), catFiltered);

  // 5. Mark the phone bill paid.
  await go('#/bills');
  await evalJs(`(() => { const b = [...document.querySelectorAll('[data-action=pay-bill]')].find(x => x.dataset.id === 'b-07'); b.click(); })()`);
  await sleep(500);
  const billsAfter = await evalJs(`document.getElementById('view').innerText`);
  check('phone bill marked paid, 1 unpaid left', billsAfter.includes('1 unpaid'));
  check('still-to-pay drops to $142.00', billsAfter.includes('$142.00'));

  // 6. Add $100 to the emergency fund goal.
  await go('#/goals');
  await evalJs(`(() => { const f = document.querySelector('[data-goal-form="g-01"]'); f.querySelector('[name=amount]').value = '100'; f.requestSubmit(); })()`);
  await sleep(500);
  const goalsAfter = await evalJs(`document.getElementById('view').innerText`);
  check('emergency fund rises to $8,500', goalsAfter.includes('$8,500'));

  // 7. Edit a transaction (reset the category filter left over from step 4 first).
  await go('#/transactions');
  await evalJs(`(() => { const c = document.getElementById('tx-category'); c.value = 'all'; c.dispatchEvent(new Event('input', {bubbles:true})); const s = document.getElementById('tx-search'); s.value = 'Test shop'; s.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(400);
  await evalJs(`(() => { document.querySelector('[data-action=edit-tx]').click(); })()`);
  await sleep(400);
  await evalJs(`(() => { const f = document.querySelector('[data-edit-form]'); f.querySelector('[name=amount]').value = '-30.00'; f.requestSubmit(); })()`);
  await sleep(500);
  const edited = await evalJs(`document.getElementById('view').innerText`);
  check('edited transaction amount shows -$30.00', edited.includes('-$30.00'));

  // 8. Delete the test transaction (confirm() is auto-accepted above).
  await evalJs(`(() => { document.querySelector('[data-action=del-tx]').click(); })()`);
  await sleep(500);
  await evalJs(`(() => { const s = document.getElementById('tx-search'); s.value = ''; s.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(400);
  const afterDel = await evalJs(`document.getElementById('view').innerText`);
  check('test transaction gone after delete', !afterDel.includes('Test shop'));

  // 9. No page errors at any point.
  check('zero page JS errors', errors.length === 0, errors.join(' | ').slice(0, 300));

  // 10. All six routes render an h1.
  for (const r of ['dashboard', 'transactions', 'budgets', 'charts', 'bills', 'goals']) {
    await go('#/' + r);
    const h1 = await evalJs(`document.querySelector('h1')?.textContent`);
    check(`route #/${r} renders h1 "${h1}"`, !!h1);
  }

  ws.close();
} finally {
  chrome.kill('SIGKILL');
  fs.rmSync(profile, { recursive: true, force: true });
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
