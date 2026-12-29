// Records the lines that have no recording yet through our own live site, for when there is no key here.
// It asks from a page of the site itself, so the key stays on the server. The site allows 120 lines an hour.
// The voice is the one the DEPLOYED cast.json gives: after changing a voice, deploy before recording it.
// Run from app/: node scripts/record-live.mjs [--tongue=hi,ta] [--dry-run] [--all]   (--tongue records those words files only;
// --all records every English line again, for after the voices' pace and feeling in src/voice/style.js change)
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { VOICE_FOR } from '../src/core/director.js';
import { TONGUES } from '../src/core/tongues.js';
import { linesOf, speakCost } from '../src/core/showcheck.js';
import { voiceFor } from '../api/speak.js';
import { styleFor } from '../src/voice/style.js';

const SITE = 'https://ghar-darshan.vercel.app/';
const args = process.argv.slice(2), dry = args.includes('--dry-run'), again = args.includes('--all');
const only = args.find(a => a.startsWith('--tongue='))?.slice(9).split(',');
const cast = JSON.parse(readFileSync('src/voice/cast.json')), jobs = [], files = [];
const read = path => { const data = JSON.parse(readFileSync(path)); files.push([path, data]); return data; };
const add = (holder, key, role, text, name, tongue) => {
  if (!text || (holder[key] && !(again && !tongue))) return;
  const speaker = voiceFor(role, tongue, cast), style = again && !tongue ? JSON.stringify(styleFor(role)) : '';
  jobs.push({ role, text, tongue, id: `${name}-${createHash('sha1').update(cast.model + speaker + style + text).digest('hex').slice(0, 6)}`, save: id => { holder[key] = id; } });
};
const english = JSON.parse(readFileSync('src/data/special.json'));
if (!only) for (const path of ['src/data/raichand.json', 'src/data/special.json']) {
  const data = read(path);
  for (const s of data.stories ?? []) { add(s.audio, 'anchor', 'tara', s.anchor, `${s.id}-1`); add(s.audio, 'sidekick', s.show === 'tender' ? 'tara' : VOICE_FOR[s.show] ?? 'bunty', s.sidekick, `${s.id}-2`); }
  for (const p of data.parts ?? []) for (const part of [p, p.instead].filter(Boolean)) if (part.kind !== 'cold') (part.beats ?? []).forEach((b, i) => add(b, 'audio', b.by, b.text, `big-${part.id}-${i + 1}`));
  if (data.end) add(data.end, 'audio', data.end.by, data.end.text, 'big-end');
}
// What the family radio says of itself.
if (!only) { const radio = read('src/data/radiolines.json'); for (const text of Object.keys(radio)) add(radio, text, 'tara', text, 'radio'); }
// The big show's other languages: words by part id and line number, and who says each is in the English script.
for (const tongue of (only ?? Object.keys(TONGUES)).filter(t => t !== 'en' && existsSync(`src/data/special.${t}.json`))) {
  const words = read(`src/data/special.${tongue}.json`);
  for (const { id, i, by, spoken } of linesOf(english)) {
    const line = words[id][i];
    if (spoken) add(line, 'audio', by, line.text, `big-${tongue}-${id}${id === 'end' ? '' : `-${i + 1}`}`, tongue);
  }
}
const cost = jobs.reduce((n, j) => n + speakCost(j.text), 0);
console.log(`${jobs.length} lines to record, about ₹${cost.toFixed(1)}.`);
if (dry || !jobs.length) process.exit(0);
// Words in capitals are for the eye. Said aloud they would be spelled out.
const aloud = text => text.replace(/\b[A-Z]{2,}\b/g, w => w.toLowerCase()).replace(/^i\b/, 'I');

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(), page = await browser.newPage(), failed = [];
await page.goto(SITE);
const save = () => { for (const [path, data] of files) {
  const out = `${JSON.stringify(data, null, 1)}\n`;
  if (out !== readFileSync(path, 'utf8')) writeFileSync(path, out);
} };
for (const { role, text, tongue, id, save: keep } of jobs) {
  const file = `public/audio/${id}.mp3`;
  if (!existsSync(file)) {
    const out = await page.evaluate(async body => {
      const res = await fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) return { status: res.status };
      return { bytes: [...new Uint8Array(await res.arrayBuffer())] };
    }, { role, tongue, text: aloud(text) });
    if (!out.bytes || out.bytes.length < 3000) { failed.push(`${id}: ${out.status ?? 'too short'}`); if (out.status === 429) break; continue; }
    writeFileSync(file, Buffer.from(out.bytes));
  }
  keep(id);
  save();
}
await browser.close();
console.log({ lines: jobs.length, characters: jobs.reduce((n, j) => n + j.text.length, 0), failed });
