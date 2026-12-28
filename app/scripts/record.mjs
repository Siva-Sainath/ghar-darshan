// Records every scripted line with the voices in src/voice/cast.json, so the show plays with no network.
// Run from app/: node --env-file=.env.local scripts/record.mjs        (only lines that changed are recorded)
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { VOICE_FOR } from '../src/core/director.js';
import { styleFor } from '../src/voice/style.js';

const DATA = 'src/data/raichand.json', REACT = 'src/data/reactions.json', WELCOME = 'src/data/welcome.json';
const data = JSON.parse(readFileSync(DATA)), cast = JSON.parse(readFileSync('src/voice/cast.json')), reactions = JSON.parse(readFileSync(REACT)), welcome = JSON.parse(readFileSync(WELCOME));
const jobs = [];
const add = (holder, key, role, text, name, speaker = cast[role]) => {
  if (!text) { holder[key] = null; return; }
  const id = `${name}-${createHash('sha1').update(cast.model + speaker + text).digest('hex').slice(0, 6)}`;
  jobs.push({ id, speaker, text, role, save: () => { holder[key] = id; } });
};
for (const s of data.stories) { add(s.audio, 'anchor', 'tara', s.anchor, `${s.id}-1`); add(s.audio, 'sidekick', VOICE_FOR[s.show] ?? 'bunty', s.sidekick, `${s.id}-2`); }
for (const t of data.tapes) add(t.audio, 'anchor', 'album', t.anchor, `${t.id}-1`);
for (const [k, d] of Object.entries(data.desk)) add(d, 'audio', 'tara', d.text, `desk-${k}`);

for (const r of reactions.seeded) add(r, 'audio', null, r.text, `re-${r.on}-${r.by}`, cast.family[r.by]);
for (const [k, w] of [...Object.entries(welcome).filter(([k]) => !['replies', 'kind', 'talk'].includes(k)), ...Object.entries(welcome.replies), ...Object.entries(welcome.kind).map(([k, v]) => [`kind-${k}`, v]), ...Object.entries(welcome.talk).map(([k, v]) => [`talk-${k}`, v])]) add(w, 'audio', 'tara', w.text, `welcome-${k}`);

let characters = 0; const failed = [], queue = [...jobs];
async function record({ id, speaker, text, role, save }) {
  const file = `public/audio/${id}.mp3`;
  if (!existsSync(file)) {
    const res = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST', signal: AbortSignal.timeout(40_000), headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ text, speaker, model: cast.model, language_code: 'en-IN', output_audio_codec: 'mp3', speech_sample_rate: 24000, enable_preprocessing: true, ...styleFor(role ?? 'tara') }),
    });
    if (!res.ok) throw new Error(`${id}: ${res.status}`);
    writeFileSync(file, Buffer.from((await res.json()).audios[0], 'base64'));
    characters += text.length;
  }
  save();
}
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await record(queue.shift()).catch(e => failed.push(e.message)); }));
writeFileSync(DATA, `${JSON.stringify(data, null, 1)}\n`);
writeFileSync(REACT, `${JSON.stringify(reactions, null, 1)}\n`);
writeFileSync(WELCOME, `${JSON.stringify(welcome, null, 1)}\n`);
console.log({ lines: jobs.length, characters, failed });
