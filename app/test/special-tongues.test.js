// The big show in other languages: what makes one ready, what the scripts ask for, and switching in the middle.
import test from 'node:test';
import assert from 'node:assert';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { familyOf } from '../src/core/families.js';
import { createDirector } from '../src/core/director.js';
import { inTongue } from '../src/core/intongue.js';
import { SHOW_TONGUES, showTongue } from '../src/core/showtongues.js';
import { MOST, NAMES, NUMBERS, batches, emptyWords, faults, fill, linesOf, missing, problems } from '../src/core/showcheck.js';
import { TONGUES } from '../src/core/tongues.js';
import { voiceFor } from '../api/speak.js';
import cast from '../src/voice/cast.json' with { type: 'json' };
import special from '../src/data/special.json' with { type: 'json' };
import hindi from '../src/data/special.hi.json' with { type: 'json' };

const f = familyOf('raichand');
const read = t => JSON.parse(readFileSync(new URL(`../src/data/special.${t}.json`, import.meta.url)));
const recorded = audio => existsSync(new URL(`../public/audio/${audio}.mp3`, import.meta.url));
const tick = () => new Promise(r => setImmediate(r));

test('every language offered for the big show has all its words and recordings', () => {
  assert.ok(SHOW_TONGUES.includes('en'));
  for (const t of SHOW_TONGUES.filter(t => t !== 'en')) {
    assert.ok(Object.hasOwn(TONGUES, t), t);
    const words = read(t);
    assert.deepStrictEqual(problems(special, words, t, recorded), [], t);
    // Each recording is of these words in the voice the site gives.
    for (const { id, i, by, spoken } of linesOf(special)) if (spoken) {
      const { text, audio } = words[id][i];
      assert.ok(audio.endsWith(createHash('sha1').update(cast.model + voiceFor(by, t) + text).digest('hex').slice(0, 6)), `${t} ${id} ${i + 1}`);
    }
  }
});

test('the Hindi words, waiting for their recordings, pass every check on the words', () => {
  assert.deepStrictEqual(problems(special, hindi, 'hi'), []);
});

test('a lost line, number, name, recording or a wrong script is caught', () => {
  const copy = () => structuredClone(hindi), found = w => problems(special, w, 'hi', () => true).join(' | ');
  let w = copy(); w.case.pop(); assert.match(found(w), /case 4: missing line/);
  w = copy(); w.case[0].text = 'कल रात लड्डू थे। कृष मौके पर है।'; assert.match(found(w), /case 1: missing number 9.*case 1: missing number 11/);
  w = copy(); w.case[2].text = 'और अख़बार कौन पढ़ता है?'; assert.match(found(w), /case 3: missing name Krish/);
  w = copy(); w.yash[1].text = 'Hello? Is it on?'; assert.match(found(w), /yash 2: wrong script/);
  w = copy(); delete w.end[0].audio; assert.match(found(w), /end 1: missing recording/);
  w = copy(); w.end.push({ text: 'क' }); assert.match(found(w), /end: lines that the English does not have/);
  assert.deepStrictEqual(faults('Seven out of ten.', '१० में से ७।', 'hi'), []);
});

test('every language has its numbers and names listed', () => {
  for (const t of Object.keys(TONGUES).filter(t => t !== 'en')) {
    assert.strictEqual(Object.values(NUMBERS[t]).filter(Boolean).length, 9, t);
    assert.strictEqual(NAMES[t].length, 10, t);
  }
});

test('lines are asked for together, then one by one if they do not come back one to one, and carried on after a refusal', async () => {
  const she = by => by !== 'krish', words = emptyWords(special), saved = [];
  for (const b of batches(missing(special, words), words, she)) assert.ok(b.text.length <= MOST);
  let calls = 0;
  // Rows come back run together, and the sixth request is refused.
  const first = await fill(special, words, she, async ({ text }) => (++calls === 6 ? { status: 429 } : { text: text.replace(/\n/g, ' ') }), w => saved.push(structuredClone(w)));
  assert.strictEqual(first, 429);
  assert.strictEqual(calls, 6, 'nothing is asked after the refusal');
  assert.strictEqual(saved.length, 5, 'every answer is saved');
  const left = missing(special, words).length;
  assert.ok(left < linesOf(special).length);
  const asked = [];
  assert.strictEqual(await fill(special, words, she, async ({ text }) => { asked.push(...text.split('\n')); return { text }; }, () => {}), null);
  assert.strictEqual(missing(special, words).length, 0);
  assert.strictEqual(asked.length, left, 'only what was missing, once');
  assert.deepStrictEqual(linesOf(special).map(l => words[l.id][l.i]), linesOf(special).map(l => ({ text: l.english })));
});

test('a language that is not ready is told as English', () => {
  for (const t of ['gu', 'constructor', undefined]) assert.strictEqual(showTongue(t), 'en');
});

test('a voice of their own comes before the voice of their kind, and Station Didi has her own where there is one', () => {
  assert.strictEqual(voiceFor('krish', 'hi'), 'kunal_hi_kids');
  assert.strictEqual(voiceFor('rohan', 'hi'), cast.tongues.hi['younger-m']);
  // Sarvam lists no other woman for Gujarati, Punjabi or Bengali.
  for (const t of Object.keys(TONGUES).filter(t => !['en', 'gu', 'pa', 'bn'].includes(t))) assert.notStrictEqual(voiceFor('station', t), voiceFor('tara', t), t);
});

test('words files are fetched only by the chosen language', () => {
  const src = new URL('../src/', import.meta.url);
  const using = readdirSync(src, { recursive: true }).filter(n => /\.jsx?$/.test(n) && /(import|glob)\([^)]*special\.[*a-z]+\.json/.test(readFileSync(new URL(n, src), 'utf8')));
  assert.deepStrictEqual(using, ['state/store.js']);
  assert.doesNotMatch(readFileSync(new URL('state/store.js', src), 'utf8'), /eager/);
});

// A show that stops on a line until the test lets it be said.
function house() {
  const h = { said: [], stop: null, states: [] };
  h.director = createDirector({
    say: (line, signal) => new Promise(done => { h.said.push(line); if (h.stop && line.text.startsWith(h.stop)) signal.addEventListener('abort', done); else done(); }),
    wait: tick,
    context: () => ({ audience: ['rahul'], members: f.people, stories: f.stories, samples: f.stories, sent: h.sent ?? [], tapes: f.tapes, state: { yes: {}, off: [] }, desk: f.desk }),
  });
  h.director.subscribe(() => h.states.push(h.director.get()));
  h.until = async what => { for (let i = 0; i < 20000; i++) { if (what()) return; await tick(); } assert.fail(`never came: ${h.said.slice(-3).map(s => s.text)}`); };
  h.heard = start => () => h.said.some(s => s.text.startsWith(start));
  h.texts = () => h.said.map(s => s.text);
  return h;
}
const show = inTongue(special, hindi, 'hi');

test('switched on a line, the same line is said again in the new words and the show goes on', async () => {
  const h = house();
  h.stop = 'Yes, we can hear you';
  h.director.special(special);
  await h.until(h.heard('Yes, we can hear'));
  h.stop = null;
  const before = h.said.length;
  assert.strictEqual(await h.director.retell(Promise.resolve(show)), true);
  await h.until(() => h.director.get().at === 'idle');
  assert.strictEqual(h.said[before].text, hindi.yash[2].text);
  assert.strictEqual(h.said[before + 1].text, hindi.yash[3].text);
  assert.ok(h.said.slice(before).every(s => s.tongue === 'hi'), 'nothing goes back to English');
  assert.ok(!h.texts().slice(before).includes(hindi.yash[1].text), 'nothing is told twice');
});

test('switched during your turn, a turn being kept open stays open', async () => {
  const h = house();
  h.director.special(special);
  await h.until(() => h.director.get().at === 'cold');
  h.stop = 'One person';
  h.director.jump('turn');
  await h.until(h.heard('One person'));
  h.director.hold();
  h.stop = null;
  await h.director.retell(show);
  await h.until(h.heard(hindi.turn[0].text));
  for (let i = 0; i < 50; i++) await tick();
  assert.deepStrictEqual([h.director.get().turn, h.director.get().part.id], ['held', 'turn']);
});

test('switched while news is being told, the news is told again and not lost', async () => {
  const h = house(), story = { id: 'm-a', by: 'dadi', people: ['dadi'], topics: ['food'], show: 'matchbox', headline: 'Pickle', anchor: 'Dadi made pickle.', ask: '', audio: {}, source: 'pickle', sent: true };
  h.stop = 'Checking them for what?';
  h.director.special(special);
  await h.until(h.heard('Checking'));
  h.stop = 'Dadi made pickle.';
  h.director.breaking(story);
  await h.until(h.heard('Dadi made'));
  h.stop = null;
  await h.director.retell(show);
  await h.until(() => h.director.get().at === 'idle');
  assert.strictEqual(h.texts().filter(t => t === 'Dadi made pickle.').length, 2);
  assert.ok(h.texts().includes(hindi.yash[4].text), 'and the line it cut across follows in Hindi');
});

test('with the show off or over there is nothing to switch', async () => {
  const h = house();
  assert.strictEqual(await h.director.retell(show), false);
  h.director.special(special);
  await h.until(() => h.director.get().at === 'idle');
  assert.strictEqual(await h.director.retell(show), false);
});
