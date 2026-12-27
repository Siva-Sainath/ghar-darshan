// Records the lines that have no recording yet through our own live site, for when there is no key here.
// It asks from a page of the site itself, so the key stays on the server. The site allows 120 lines an hour.
// Run from app/: node scripts/record-live.mjs
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { VOICE_FOR } from '../src/core/director.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = 'https://ghar-darshan.vercel.app/', FILES = ['src/data/raichand.json', 'src/data/special.json'];
const cast = JSON.parse(readFileSync('src/voice/cast.json')), jobs = [], files = [];
const add = (holder, key, role, text, name) => {
  if (!text || holder[key]) return;
  const speaker = cast.family[role] ?? cast[role];
  jobs.push({ role, text, id: `${name}-${createHash('sha1').update(cast.model + speaker + text).digest('hex').slice(0, 6)}`, save: id => { holder[key] = id; } });
};
for (const path of FILES) if (existsSync(path)) {
  const data = JSON.parse(readFileSync(path));
  files.push([path, data]);
  for (const s of data.stories ?? []) { add(s.audio, 'anchor', 'tara', s.anchor, `${s.id}-1`); add(s.audio, 'sidekick', s.show === 'tender' ? 'tara' : VOICE_FOR[s.show] ?? 'bunty', s.sidekick, `${s.id}-2`); }
  for (const p of data.parts ?? []) for (const part of [p, p.instead].filter(Boolean)) if (part.kind !== 'cold') (part.beats ?? []).forEach((b, i) => add(b, 'audio', b.by, b.text, `big-${part.id}-${i + 1}`));
  if (data.end) add(data.end, 'audio', data.end.by, data.end.text, 'big-end');
}
// Words in capitals are for the eye. Said aloud they would be spelled out.
const aloud = text => text.replace(/\b[A-Z]{2,}\b/g, w => w.toLowerCase()).replace(/^i\b/, 'I');

const browser = await chromium.launch(), page = await browser.newPage(), failed = [];
await page.goto(SITE);
for (const { role, text, id, save } of jobs) {
  const file = `public/audio/${id}.mp3`;
  if (!existsSync(file)) {
    const out = await page.evaluate(async body => {
      const res = await fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) return { status: res.status };
      return { bytes: [...new Uint8Array(await res.arrayBuffer())] };
    }, { role, text: aloud(text) });
    if (!out.bytes || out.bytes.length < 3000) { failed.push(`${id}: ${out.status ?? 'too short'}`); if (out.status === 429) break; continue; }
    writeFileSync(file, Buffer.from(out.bytes));
  }
  save(id);
}
await browser.close();
for (const [path, data] of files) writeFileSync(path, `${JSON.stringify(data, null, 1)}\n`);
console.log({ lines: jobs.length, characters: jobs.reduce((n, j) => n + j.text.length, 0), failed });
