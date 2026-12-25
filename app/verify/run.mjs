// node verify/run.mjs [journey...] [--viewport=phone,desktop] [--live] [--list]
import { writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { startApp, openBrowser, makeContext, VIEWPORTS, APP } from './lib.mjs';
import { JOURNEYS } from './journeys.mjs';

const args = process.argv.slice(2);
const flag = name => args.find(a => a.startsWith(`--${name}`))?.split('=')[1] ?? args.includes(`--${name}`);
const wanted = args.filter(a => !a.startsWith('--'));
if (flag('list')) { for (const j of JOURNEYS) console.log(`${j.id.padEnd(16)} ${j.feature}${j.products.length ? ` [${j.products.join(', ')}]` : ''}`); process.exit(0); }
const unknown = wanted.filter(w => !JOURNEYS.some(j => j.id === w));
if (unknown.length) { console.error(`no such journey: ${unknown}. Try --list`); process.exit(2); }
const live = Boolean(flag('live'));
const viewports = String(flag('viewport') || 'phone').split(',');
if (live && !wanted.length) { console.error('--live spends credits: name the journeys to run'); process.exit(2); }

const git = execSync('git rev-parse --short HEAD', { cwd: APP }).toString().trim();
const dir = `${APP}verify/evidence/${new Date().toISOString().replace(/[:.]/g, '-')}-${git}`;
mkdirSync(dir, { recursive: true });
const results = [];
const browser = await openBrowser();
for (const journey of JOURNEYS.filter(j => !wanted.length || wanted.includes(j.id))) {
  if (journey.fail && live) continue;
  for (const viewport of viewports) {
    const app = await startApp({ live, fail: journey.fail ? () => true : undefined });
    const context = await browser.newContext({ ...VIEWPORTS[viewport], permissions: ['microphone'] });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && !(journey.fail && /Failed to load resource/.test(m.text())) && errors.push(`${m.text()} ${m.location().url}`));
    const t = makeContext(page, { app, dir, id: journey.id, viewport });
    const began = Date.now();
    try { await journey.run(t); }
    catch (e) { t.failures.push(e.message.replace(/\u001b\[\d+m/g, '').split('\n').slice(0, 60).join(' ')); await t.shot('failed').catch(() => {}); }
    for (const c of app.log) if (!c.keyed) t.failures.push(`${c.path} was sent without the key`);
    if (!journey.fail) for (const c of app.log) if (c.status >= 400) t.failures.push(`${c.product} answered ${c.status}`);
    if (errors.length) t.failures.push(...errors.map(e => `browser error: ${e}`));
    results.push({ id: journey.id, viewport, feature: journey.feature, pass: !t.failures.length, seconds: +((Date.now() - began) / 1000).toFixed(1), failures: t.failures, sarvam: app.log, steps: t.steps });
    console.log(`${t.failures.length ? 'FAIL' : 'pass'} ${journey.id} (${viewport}) ${results.at(-1).seconds}s ${t.failures.join('; ')}`);
    await context.close();
    await app.close();
  }
}
await browser.close();

const products = [...new Set(results.flatMap(r => r.sarvam.map(c => c.product)))].sort();
const md = [`# Verification ${git}${live ? ' (LIVE Sarvam)' : ' (stand-in Sarvam: proves wiring, not answer quality)'}`, '',
  '| Journey | Screen | Result | Sarvam reached | Design flags |', '|---|---|---|---|---|',
  ...results.map(r => `| ${r.id} | ${r.viewport} | ${r.pass ? 'pass' : `FAIL: ${r.failures.join('; ').replace(/\|/g, '/')}`} | ${[...new Set(r.sarvam.map(c => c.product))].join(', ') || '-'} | ${new Set(r.steps.flatMap(s => s.issues)).size} |`),
  '', `Sarvam products reached: ${products.join(', ')} (${products.length})`, '', '## Design flags',
  ...[...new Set(results.flatMap(r => r.steps.flatMap(s => s.issues.map(i => `- ${r.viewport}: ${i}`))))].sort()].join('\n');
writeFileSync(`${dir}/report.md`, md);
writeFileSync(`${dir}/report.json`, JSON.stringify(results, null, 2));
console.log(`\n${results.filter(r => r.pass).length}/${results.length} passed. Sarvam reached: ${products.join(', ')}\nEvidence: ${dir}`);
process.exit(results.every(r => r.pass) ? 0 : 1);
