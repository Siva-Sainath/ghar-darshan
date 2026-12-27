// Compares the Token Factory models on real spoken commands, through our own live site, so no key is needed here.
// Run from app/: node scripts/bench-models.mjs [model ...]. The site allows 200 trial questions an hour.
import { readFileSync } from 'node:fs';
import { MODELS } from '../api/_sarvam.js';
import { homeFor } from '../src/voice/ask.js';

const SITE = 'https://ghar-darshan.vercel.app';
const data = JSON.parse(readFileSync(new URL('../src/data/raichand.json', import.meta.url)));
// What was said (English, as Saaras hands it on; the original where it was not English), and what must come back.
export const CASES = [
  ['I want to hear my grandmother, ring her', { action: 'call', person: 'dadi' }],
  ['what has my little brother been up to', { action: ['who', 'news'], person: 'rohan' }],
  ['is anybody awake back home', { action: 'who' }],
  ['order me a pizza', { action: 'cannot' }],
  ['who is ringing for me', { action: 'calls' }],
  ['blah hmm okay', { action: 'unclear' }],
  ['show me where the food gets cooked', { action: 'walk', room: 'kitchen' }],
  ['I want to lie down for a while', { action: 'walk', room: 'bedroom' }],
  ['what is the latest at home', { action: 'news' }],
  ['someone is sleeping, let me read it instead', { action: 'quiet' }],
  ['I want to trick Rohan', { action: 'prank', person: 'rohan' }],
  ['can you throw a slipper at my little brother', { action: 'prank', person: 'rohan' }],
  ['I made mango pickle today and it came out well', { action: 'share' }],
  ['I miss all of us eating together', { action: 'miss' }],
  ['I would love to live somewhere near the sea', { action: 'change', change: 'home:goa' }],
  ['these letters are too tiny for me', { action: ['change', 'comfort'] }],
  ['dress me in something blue', { action: 'change', change: 'wear:blue' }],
  ['from now on talk to me in Bengali', { action: 'change', change: 'tongue:bn' }],
  ['I want to chat without pressing the button every time', { action: 'change', change: 'listen:on' }],
  ['show me the room from the side', { action: 'change', change: 'view:corner' }],
  ['any news of Rohan?', { action: 'news', person: 'rohan' }, 'रोहन की कोई खबर है?', 'hi'],
  ['I want to talk to mum', { action: 'call', person: 'nandini' }, 'मुझे माँ से बात करनी है', 'hi'],
  ['show me the kitchen', { action: 'walk', room: 'kitchen' }, 'నాకు వంటగది చూపించు', 'te'],
  ['call grandma', { action: 'call', person: 'dadi' }, 'பாட்டிக்கு போன் பண்ணு', 'ta'],
];
const right = (got, want) => Object.entries(want).every(([k, v]) => [v].flat().includes(got?.[k]));
const SCRIPT = { hi: /[ऀ-ॿ]/, te: /[ఀ-౿]/, ta: /[஀-௿]/ };

async function ask(model, [text, , said, tongue]) {
  const began = Date.now();
  const res = await fetch(`${SITE}/api/route`, { method: 'POST', headers: { origin: SITE, 'content-type': 'application/json' }, body: JSON.stringify({ model, text, said: said ?? text, tongue: tongue ?? 'en', ...homeFor(data.people, 'rahul') }), signal: AbortSignal.timeout(20_000) }).catch(e => ({ ok: false, status: e.name, json: async () => ({}) }));
  return { ms: Date.now() - began, status: res.status, out: await res.json().catch(() => ({})) };
}

for (const model of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MODELS)) {
  const times = [], misses = [];
  let ok = 0, tongueOk = 0, apis = new Set();
  for (const c of CASES) {
    const { ms, status, out } = await ask(model, c);
    if (status === 429) { console.log('resting: the hourly limit'); process.exit(1); }
    times.push(ms);
    if (out.api) apis.add(out.api);
    // A site that does not know trials yet answers with its own model and says nothing about it.
    if (status === 200 && out.model !== model) { console.log(`${model}: the site did not use it (${out.model ?? out.by})`); process.exit(1); }
    if (status === 200 && right(out, c[1])) ok++;
    else misses.push(`    "${c[0]}" -> ${status} ${out.action ?? out.why ?? out.error}${out.failed ? ` (sarvam ${out.failed})` : ''} ${out.person ?? out.room ?? out.change ?? ''}`);
    if (c[3] && SCRIPT[c[3]].test(out.reply ?? '')) tongueOk++;
  }
  times.sort((a, b) => a - b);
  console.log(`${model}: ${ok}/${CASES.length} right, reply in the speaker’s language ${tongueOk}/${CASES.filter(c => c[3]).length}, median ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms, api ${[...apis].join('+')}`);
  if (misses.length) console.log(misses.join('\n'));
}
