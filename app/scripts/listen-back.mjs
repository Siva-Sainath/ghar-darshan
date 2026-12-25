// Sends every recorded line to Saaras and compares what it hears with the script.
// Run from app/: node --env-file=.env.local scripts/listen-back.mjs
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync('src/data/raichand.json'));
const lines = [
  ...data.stories.flatMap(s => [[s.audio.anchor, s.anchor], [s.audio.sidekick, s.sidekick]]),
  ...data.tapes.map(t => [t.audio.anchor, t.anchor]), ...Object.values(data.desk).map(d => [d.audio, d.text]),
  ...JSON.parse(readFileSync('src/data/reactions.json')).seeded.map(r => [r.audio, r.text]),
  ...((w) => [w.ask, w.private, w.fine, w.unclear, ...Object.values(w.replies)])(JSON.parse(readFileSync('src/data/welcome.json'))).map(x => [x.audio, x.text]),
].filter(([id, text]) => id && text);
const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const plain = t => t.toLowerCase().replace(/[’']/g, '').replace(/\b(\d{1,2})\b/g, n => SMALL[n] ?? n).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const results = [], queue = [...lines];
async function check([id, text]) {
  const form = new FormData();
  form.set('file', new Blob([readFileSync(`public/audio/${id}.mp3`)], { type: 'audio/mpeg' }), `${id}.mp3`);
  form.set('model', 'saaras:v4'); form.set('language_code', 'en-IN');
  const res = await fetch('https://api.sarvam.ai/speech-to-text', { method: 'POST', signal: AbortSignal.timeout(40_000), headers: { 'api-subscription-key': process.env.SARVAM_API_KEY }, body: form });
  if (!res.ok) throw new Error(`${id}: ${res.status} ${(await res.text()).slice(0, 120)}`);
  const heard = (await res.json()).transcript, has = new Set(plain(heard)), want = plain(text);
  results.push({ id, score: want.filter(w => has.has(w)).length / want.length, text, heard });
}
const failed = [];
await Promise.all([1, 2, 3].map(async () => { while (queue.length) { const x = queue.shift(); await check(x).catch(e => failed.push(e.message)); } }));
results.sort((a, b) => a.score - b.score);
for (const r of results.filter(r => r.score < .9)) console.log(`${Math.round(r.score * 100)}% ${r.id}\n   script: ${r.text}\n   heard:  ${r.heard}`);
console.log({ checked: results.length, matched: results.filter(r => r.score >= .9).length, failed });
