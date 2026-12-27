// node verify/perf.mjs: speed of the built site on a phone, with the processor slowed four times.
// Headless Chromium draws in software, so read these as "better or worse than last time", not as what a real phone does.
import { execSync, spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { openBrowser, VIEWPORTS, APP } from './lib.mjs';

// The most each number may be before the run fails. Set a little above today's, so only a real slowdown trips it.
const BUDGET = JSON.parse(readFileSync(`${APP}verify/perf-budget.json`, 'utf8'));
const PORT = 5197, URL_ = `http://localhost:${PORT}/`;

execSync('npx vite build', { cwd: APP, stdio: 'ignore' });
const server = spawn(`${APP}node_modules/.bin/vite`, ['preview', '--port', String(PORT), '--strictPort'], { cwd: APP, stdio: 'ignore' });
const browser = await openBrowser();
const out = {};
try {
  for (let i = 0; i < 50 && !(await fetch(URL_).then(r => r.ok, () => false)); i++) await new Promise(r => setTimeout(r, 200));
  const context = await browser.newContext(VIEWPORTS.phone), page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  let bytes = 0;
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
  await page.addInitScript(() => { window.__long = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__long.push(e.duration))).observe({ type: 'longtask', buffered: true }); });
  const began = Date.now();
  await page.goto(URL_);
  const news = page.getByRole('button', { name: 'Watch tonight’s news' });
  await news.waitFor({ timeout: 60_000 });
  out.doorButtonMs = Date.now() - began;
  await page.waitForTimeout(3000);
  out.loadKB = Math.round(bytes / 1024);
  out.loadLongestTaskMs = Math.round(Math.max(0, ...await page.evaluate(() => window.__long)));

  const frames = () => page.evaluate(() => new Promise(done => { const gaps = []; let last = performance.now(); const end = last + 4000; const f = now => { gaps.push(now - last); last = now; now < end ? requestAnimationFrame(f) : done(gaps.sort((a, b) => a - b)); }; requestAnimationFrame(f); }));
  const measure = async name => { const g = await frames(); out[`${name}FrameMs`] = Math.round(g[g.length >> 1]); out[`${name}SlowFrameMs`] = Math.round(g[Math.floor(g.length * .95)]); };
  // From the tap itself to the next screen being painted, timed inside the page so the test tool's own waiting isn't counted.
  const tap = async (name, locator, shown) => {
    await page.evaluate(sel => { window.__long = []; window.__tap = null; let t0 = 0; addEventListener('click', () => { t0 = performance.now(); }, { capture: true, once: true }); const look = () => { if (t0 && document.querySelector(sel)) requestAnimationFrame(() => requestAnimationFrame(() => { window.__tap = Math.round(performance.now() - t0); })); else requestAnimationFrame(look); }; look(); }, shown);
    await locator.click({ timeout: 90_000 });
    out[`${name}TapMs`] = await (await page.waitForFunction(() => window.__tap, null, { timeout: 90_000 })).jsonValue();
  };
  await measure('door');
  await tap('families', page.getByRole('button', { name: 'Choose a family' }), '.btn.family');
  await page.waitForTimeout(30_000);
  out.familiesLongestTaskMs = Math.round(Math.max(0, ...await page.evaluate(() => window.__long)));
  await page.goto(URL_);
  await news.waitFor();
  await tap('news', news, '.tvwords');
  await measure('tv');
  await tap('back', page.getByRole('button', { name: /Back/ }).first(), '.dock .bar');
  await page.waitForTimeout(2000);
  await measure('room');
  await cdp.send('HeapProfiler.collectGarbage');
  out.heapMB = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6);
} finally {
  await browser.close();
  server.kill();
}
const over = Object.entries(out).filter(([k, v]) => BUDGET[k] !== undefined && v > BUDGET[k]);
mkdirSync(`${APP}verify/evidence`, { recursive: true });
const git = execSync('git rev-parse --short HEAD', { cwd: APP }).toString().trim();
writeFileSync(`${APP}verify/evidence/perf-${git}-${Date.now()}.json`, JSON.stringify(out, null, 2));
console.log('| Measure | Now | Budget |\n|---|---|---|');
for (const [k, v] of Object.entries(out)) console.log(`| ${k} | ${v} | ${BUDGET[k] ?? '-'}${over.some(o => o[0] === k) ? ' OVER' : ''} |`);
process.exit(over.length ? 1 : 0);
