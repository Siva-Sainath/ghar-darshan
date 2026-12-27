// Records the lines that have no recording yet through our own live site, for when there is no key here.
// It asks from a page of the site itself, so the key stays on the server. The site allows 120 lines an hour.
// Run from app/: node scripts/record-live.mjs
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { VOICE_FOR } from '../src/core/director.js';
import { voiceFor } from '../api/speak.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = 'https://ghar-darshan.vercel.app/', FILES = ['src/data/raichand.json', 'src/data/special.json'];
const cast = JSON.parse(readFileSync('src/voice/cast.json')), jobs = [], files = [];
const add = (holder, key, role, text, name, tongue) => {
  if (!text || holder[key]) return;
  const speaker = voiceFor(role, tongue, cast);
  jobs.push({ role, text, tongue, id: `${name}-${createHash('sha1').update(cast.model + speaker + text).digest('hex').slice(0, 6)}`, save: id => { holder[key] = id; } });
};
for (const path of FILES) if (existsSync(path)) {
  const data = JSON.parse(readFileSync(path));
  files.push([path, data]);
  for (const s of data.stories ?? []) { add(s.audio, 'anchor', 'tara', s.anchor, `${s.id}-1`); add(s.audio, 'sidekick', s.show === 'tender' ? 'tara' : VOICE_FOR[s.show] ?? 'bunty', s.sidekick, `${s.id}-2`); }
  for (const p of data.parts ?? []) for (const part of [p, p.instead].filter(Boolean)) if (part.kind !== 'cold') (part.beats ?? []).forEach((b, i) => add(b, 'audio', b.by, b.text, `big-${part.id}-${i + 1}`));
  if (data.end) add(data.end, 'audio', data.end.by, data.end.text, 'big-end');
}
// The big show's other languages: words by part id and line number, and who says each is in the English script.
for (const tongue of ['hi']) {
  const path = `src/data/special.${tongue}.json`, words = JSON.parse(readFileSync(path)), script = JSON.parse(readFileSync('src/data/special.json'));
  files.push([path, words]);
  const parts = script.parts.flatMap(p => [p, p.instead].filter(Boolean)).filter(p => p.kind !== 'cold');
  for (const [id, beats] of [...parts.map(p => [p.id, p.beats]), ['end', [script.end]]]) beats.forEach((b, i) => {
    const line = words[id][i];
    add(line, 'audio', b.by, line.text, `big-${tongue}-${id}${id === 'end' ? '' : `-${i + 1}`}`, tongue);
  });
}
// Words in capitals are for the eye. Said aloud they would be spelled out.
const aloud = text => text.replace(/\b[A-Z]{2,}\b/g, w => w.toLowerCase()).replace(/^i\b/, 'I');

const browser = await chromium.launch(), page = await browser.newPage(), failed = [];
await page.goto(SITE);
for (const { role, text, tongue, id, save } of jobs) {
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
  save(id);
}
await browser.close();
for (const [path, data] of files) {
  const out = `${JSON.stringify(data, null, 1)}\n`;
  if (out !== readFileSync(path, 'utf8')) writeFileSync(path, out);
}
console.log({ lines: jobs.length, characters: jobs.reduce((n, j) => n + j.text.length, 0), failed });
