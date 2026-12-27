// The big show in Hindi: every line is there in both languages, and nothing but the words and recordings differs.
import test from 'node:test';
import assert from 'node:assert';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { familyOf } from '../src/core/families.js';
import { createDirector } from '../src/core/director.js';
import { rundownFor } from '../src/core/rundown.js';
import { inTongue } from '../src/core/intongue.js';
import { voiceFor } from '../api/speak.js';
import cast from '../src/voice/cast.json' with { type: 'json' };
import special from '../src/data/special.json' with { type: 'json' };
import hindi from '../src/data/special.hi.json' with { type: 'json' };

const f = familyOf('raichand'), everyone = f.people.map(p => p.id);
const parts = special.parts.flatMap(p => [p, p.instead]).filter(Boolean);
const script = [...parts.map(p => [p.id, p.kind, p.beats]), ['end', 'end', [special.end]]];
const show = inTongue(special, hindi, 'hi');

test('every line has its Hindi, and there is no Hindi line without an English one', () => {
  assert.deepStrictEqual(Object.keys(hindi).sort(), script.map(([id]) => id).sort());
  for (const [id, , beats] of script) assert.strictEqual(hindi[id].length, beats.length, id);
});

test('Hindi gives words and recordings and nothing else', () => {
  for (const [id, kind] of script) for (const line of hindi[id]) {
    assert.deepStrictEqual(Object.keys(line).sort(), kind === 'cold' ? ['text'] : ['audio', 'text'], `${id}: ${line.text}`);
    assert.match(line.text, /[\u0900-\u097F]/);
  }
});

test('every Hindi line but the message has its own recording, of these words in the voice the site gives', () => {
  for (const [id, kind, beats] of script) if (kind !== 'cold') beats.forEach((b, i) => {
    const { text, audio } = hindi[id][i];
    assert.ok(audio && existsSync(new URL(`../public/audio/${audio}.mp3`, import.meta.url)), text);
    const name = id === 'end' ? 'big-hi-end' : `big-hi-${id}-${i + 1}`;
    assert.strictEqual(audio, `${name}-${createHash('sha1').update(cast.model + voiceFor(b.by, 'hi') + text).digest('hex').slice(0, 6)}`, text);
  });
});

test('the same people may see the same lines, in the same order, in either language', () => {
  const bare = s => s.parts.map(p => [p.id, p.beats.map(b => [b.n, b.by, b.photo ?? null, b.people])]);
  for (const viewer of everyone) {
    const see = { audience: [viewer], members: f.people, stories: f.stories };
    const en = rundownFor(special, see), hi = rundownFor(show, see);
    assert.deepStrictEqual(bare(hi), bare(en), viewer);
    assert.strictEqual(hi.heldBack, en.heldBack, viewer);
  }
});

test('the director tells it in Hindi: her words, her voice, and the message as written', async () => {
  const said = [], states = [], tick = () => new Promise(r => setImmediate(r));
  const director = createDirector({
    say: async line => { said.push(line); }, wait: tick,
    context: () => ({ audience: ['rahul'], members: f.people, stories: f.stories, samples: f.stories, sent: [], tapes: f.tapes, state: { yes: {}, off: [] }, desk: f.desk }),
  });
  director.subscribe(() => states.push(director.get()));
  director.special(show);
  for (let i = 0; i < 20000 && director.get().at !== 'idle'; i++) await tick();
  assert.strictEqual(director.get().at, 'idle');
  assert.ok(said.length > 30);
  for (const line of said) assert.ok(line.tongue === 'hi' && line.audio.startsWith('big-hi-'), line.text);
  assert.strictEqual(said.at(-1).text, hindi.end[0].text);
  const cold = states.find(s => s.cold === 'message');
  assert.deepStrictEqual([cold.story.id, cold.story.source, cold.lang], ['laddoo-1', hindi.cold[0].text, 'hi']);
  assert.strictEqual(states.find(s => s.at === 'signoff').lang, 'hi');
});

test('a stamp keeps its words, and only its moment may differ by language', () => {
  const at = (s, id, i) => s.parts.find(p => p.id === id).beats[i].stamp;
  assert.strictEqual(at(show, 'wardrobe', 3).words, at(special, 'wardrobe', 3).words);
  const moved = inTongue({ parts: [{ id: 'x', beats: [{ stamp: { words: 'A', after: 1, afterIn: { hi: 2 } } }] }], end: {} }, { x: [{ text: 'क' }], end: [{ text: 'क' }] }, 'hi');
  assert.strictEqual(moved.parts[0].beats[0].stamp.after, 2);
});

test('the Hindi file is fetched only when it is wanted', () => {
  const src = new URL('../src/', import.meta.url);
  const using = readdirSync(src, { recursive: true }).filter(n => /\.jsx?$/.test(n) && readFileSync(new URL(n, src), 'utf8').includes('special.hi.json'));
  assert.deepStrictEqual(using, ['state/store.js']);
  assert.match(readFileSync(new URL('state/store.js', src), 'utf8'), /hindi \? import\('\.\.\/data\/special\.hi\.json'\) : null/);
});
