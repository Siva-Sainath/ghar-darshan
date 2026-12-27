// Makes the missing lines of src/data/special.<tongue>.json through our own live site's /api/phrase (Sarvam's Mayura),
// which allows 200 characters a request and 40 requests an hour. Run it again to carry on: it saves after every answer
// and stops at the first refusal. Then look at the report, and record with record-live.mjs.
// Run from app/: node scripts/translate-show.mjs --tongue=ta,te [--dry-run]
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { TONGUES } from '../src/core/tongues.js';
import { batches, emptyWords, faults, fill, linesOf, missing, phraseCost, speakCost, tooLong } from '../src/core/showcheck.js';
import { familyOf } from '../src/core/families.js';

const SITE = 'https://ghar-darshan.vercel.app/';
const args = process.argv.slice(2), dry = args.includes('--dry-run');
const tongues = args.find(a => a.startsWith('--tongue='))?.slice(9).split(',') ?? [];
if (!tongues.length || tongues.some(t => t === 'en' || !Object.hasOwn(TONGUES, t))) {
  console.error(`Say which: --tongue=${Object.keys(TONGUES).filter(t => t !== 'en').join(',')}`);
  process.exit(1);
}
const script = JSON.parse(readFileSync('src/data/special.json'));
const tree = familyOf('raichand').tree, she = by => (tree[by] ? tree[by].sex === 'f' : by !== 'bunty');
const path = t => `src/data/special.${t}.json`;
const load = t => (existsSync(path(t)) ? JSON.parse(readFileSync(path(t))) : emptyWords(script));

let all = 0;
for (const t of tongues) {
  const words = load(t), todo = batches(missing(script, words), words, she);
  const translate = todo.reduce((n, b) => n + phraseCost(b.text), 0);
  // The recordings still to be made, guessed from the English where there are no words yet.
  const record = linesOf(script).filter(l => l.spoken && !words[l.id][l.i].audio).reduce((n, l) => n + speakCost(words[l.id][l.i].text ?? l.english), 0);
  all += translate + record;
  console.log(`${t}: ${todo.length} requests, about ₹${translate.toFixed(1)} to translate and ₹${record.toFixed(1)} to record`);
}
console.log(`About ₹${all.toFixed(0)} in all. The site allows 40 translations and 120 recordings an hour.`);
if (dry) process.exit(0);

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto(SITE);
let stopped = null;
for (const to of tongues) {
  const words = load(to);
  stopped = await fill(script, words, she, body => page.evaluate(async body => {
    const res = await fetch('/api/phrase', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return res.ok ? { text: (await res.json()).text } : { status: res.status };
  }, { ...body, to }), w => writeFileSync(path(to), `${JSON.stringify(w, null, 1)}\n`));
  // Lines somebody should read before they are recorded.
  const report = linesOf(script).flatMap(({ id, i, english }) => {
    const text = words[id][i].text;
    const found = text ? [...faults(english, text, to), ...(tooLong(english, text) ? ['much longer than the English'] : [])] : ['not translated yet'];
    return found.length ? [`${id} ${i + 1}: ${found.join(', ')}\n  ${english}\n  ${text ?? ''}`] : [];
  }).join('\n');
  mkdirSync('verify/evidence', { recursive: true });
  writeFileSync(`verify/evidence/translate-${to}.txt`, `${report}\n`);
  console.log(`\n== ${to}: ${missing(script, words).length} lines still missing; flagged (also in verify/evidence/translate-${to}.txt):\n${report || 'none'}`);
  if (stopped) break;
}
await browser.close();
if (stopped) console.log(`Stopped: the site answered ${stopped}. Run it again later.`);
