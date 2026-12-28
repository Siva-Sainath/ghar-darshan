import test from 'node:test';
import assert from 'node:assert';
import { programmeFor } from '../src/core/programmes.js';
import { FAMILIES, familyOf } from '../src/core/families.js';
import { episodeFor } from '../src/core/episode.js';
import { createDirector } from '../src/core/director.js';
import { feedFor, peopleIn } from '../src/core/feed.js';
import { viaWords, messageOf } from '../src/core/message.js';
import { coldStory, holdFor, TUNE_MS, FLY_MS } from '../src/core/coldopen.js';

const DAY = 86400_000, START = Date.UTC(2026, 11, 26, 12);
const evening = (f, viewer, day, first) => episodeFor([viewer], f.stories, f.people, { yes: f.yes, off: [], first }, START + day * DAY).items;
const raichand = familyOf('raichand');

test('the first evening on a device leads with the hook, and after that they rotate as before', () => {
  for (let day = 0; day < 9; day++) {
    const items = evening(raichand, 'rahul', day, true);
    assert.strictEqual(items[0].story.id, 'sunday', `day ${day}`);
    // The first label a visitor reads has to fit the story under it: this one once said CRICKET DESK.
    assert.strictEqual(programmeFor(items[0].story.show).name, 'ARRIVALS BOARD');
    assert.strictEqual(items.length, 3);
    assert.strictEqual(new Set(items.map(x => x.story.by)).size, 3);
    assert.strictEqual(new Set(items.map(x => x.story.show)).size, 3);
  }
  const later = Array.from({ length: 9 }, (_, day) => evening(raichand, 'rahul', day, false)[0].story.id);
  assert.ok(new Set(later).size > 3, later.join());
  assert.deepStrictEqual(evening(raichand, 'rahul', 0, false), evening(raichand, 'rahul', 0, undefined));
});

test('Rohan, whom the hook is about, gets the usual order', () => {
  for (let day = 0; day < 9; day++) assert.deepStrictEqual(evening(raichand, 'rohan', day, true), evening(raichand, 'rohan', day, false), `day ${day}`);
});

test('the cold open never shows anyone a message about themselves', () => {
  for (const f of FAMILIES.map(x => familyOf(x.id))) for (const viewer of f.people.map(p => p.id)) for (let day = 0; day < 8; day++) for (const first of [true, false]) {
    const item = coldStory(evening(f, viewer, day, first)), what = `${f.id} ${viewer} day ${day} ${item?.story.id}`;
    if (!item) continue;
    assert.strictEqual(feedFor(viewer, [item.story]).length, 1, what);
    assert.ok(!peopleIn(item.story.source, f.people, item.story.by).includes(viewer), what);
  }
});

test('the cold open needs words of their own, and longer words are held longer', () => {
  const item = story => [{ story: { by: 'poo', show: 'matchbox', source: 'hi there all', ...story } }];
  assert.ok(coldStory(item({})));
  for (const not of [{ source: '' }, { source: undefined }, { by: 'desk' }, { prank: true }, { show: 'tender' }]) assert.strictEqual(coldStory(item(not)), null, JSON.stringify(not));
  assert.strictEqual(coldStory([]), null);
  assert.ok(holdFor('x'.repeat(100)) > holdFor('short'));
  assert.strictEqual(holdFor('x'.repeat(900)), holdFor('x'.repeat(500)));
  // About five seconds from the tap to the news, for the hook.
  const hook = raichand.stories.find(s => s.hook);
  const ms = TUNE_MS + holdFor(hook.source) + FLY_MS;
  assert.ok(ms > 3000 && ms <= 5000, String(ms));
});

test('the line names the way it came in', () => {
  const said = more => viaWords(more, 'Rahul');
  assert.strictEqual(said({ via: 'claude' }), 'from Rahul’s Claude');
  assert.strictEqual(said({ via: 'chatgpt' }), 'from Rahul’s ChatGPT');
  assert.strictEqual(said({ via: 'grok' }), 'from Rahul’s Grok');
  assert.strictEqual(said({ via: 'muse' }), 'from Rahul’s Muse');
  assert.strictEqual(said({ via: 'whatsapp' }), 'from Rahul, on WhatsApp');
  assert.strictEqual(said({ via: 'telegram', clip: 'data:x' }), 'from Rahul, on Telegram');
  assert.strictEqual(said({ via: 'shortcut' }), 'from Rahul’s phone');
  assert.strictEqual(said({ via: 'other' }), 'from Rahul’s phone');
  assert.strictEqual(said({ clip: 'data:x' }), 'Rahul said it');
  assert.strictEqual(said({}), 'from Rahul');
});

test('the bubble is their words, their name and when they sent it', () => {
  const of = story => messageOf(story, { name: () => 'Rohan', chat: raichand.chat });
  assert.deepStrictEqual(of(raichand.stories.find(s => s.id === 'sunday')), { by: 'rohan', name: 'Rohan', words: "booked it!! landing delhi 29th morning, in time for new year. pls don't make 10 dishes maa", time: '11:30 am', from: 'From Rohan' });
  assert.strictEqual(of({ id: 'x', by: 'poo', source: 'a  line\nof mine', at: START, via: 'whatsapp' }).words, 'a line of mine');
  for (const not of [{ source: '' }, { prank: true }, { by: 'desk' }]) assert.strictEqual(of({ id: 'x', by: 'poo', source: 'words', ...not }), null);
});

// ---- the director: what has arrived waits its turn, and nothing is told twice
const sent = (id, by = 'dadi') => ({ id, by, people: [by], topics: ['food'], show: 'matchbox', headline: id, anchor: `${id}.`, ask: '', audio: {}, source: `${id} words`, sent: true });
function house({ stories = raichand.stories, wait = () => new Promise(r => setImmediate(r)) } = {}) {
  const told = [], states = [];
  const director = createDirector({
    say: async () => {}, wait,
    context: () => ({ audience: ['rahul'], members: raichand.people, stories, tapes: [], state: { yes: raichand.yes, off: [], first: true }, desk: raichand.desk, onAired: s => told.push(s.id) }),
  });
  director.subscribe(() => states.push(director.get()));
  const ended = () => new Promise(done => { const look = () => (director.get().at === 'idle' ? done() : setImmediate(look)); look(); });
  return { director, told, states, ended };
}

test('from the door: static, their message, then the same story, with no greeting in the way', async () => {
  const { director, told, states, ended } = house();
  director.start({ cold: true });
  await ended();
  assert.deepStrictEqual(states.filter(s => s.cold).map(s => `${s.at} ${s.cold} ${s.story.id}`).filter((x, i, all) => all.indexOf(x) === i), ['cold tune sunday', 'cold message sunday', 'story fly sunday']);
  assert.ok(!states.some(s => s.at === 'open' || s.at === 'between' && s.story?.id === 'sunday'));
  assert.strictEqual(told[0], 'sunday');
  assert.strictEqual(told.length, 3);
});

test('Watch again goes straight to the news', async () => {
  const { director, states, ended } = house();
  director.start();
  await ended();
  assert.ok(!states.some(s => s.cold || s.at === 'cold'));
});

test('Next during the cold open goes to that story, not past it', async () => {
  // Waits that never end, except the ones the test lets go.
  const { director, told } = house({ wait: ms => (ms === TUNE_MS || ms > 2000 ? new Promise(() => {}) : Promise.resolve()) });
  director.start({ cold: true });
  assert.strictEqual(director.get().cold, 'tune');
  director.skip();
  for (let i = 0; i < 50 && !told.length; i++) await new Promise(r => setImmediate(r));
  assert.strictEqual(told[0], 'sunday');
});

test('several arrivals queue, none is lost and none airs twice', async () => {
  const { director, told, ended } = house();
  director.start();
  const [a, b, c] = [sent('m-a'), sent('m-b'), sent('m-c')];
  assert.ok(director.breaking(a));
  assert.ok(director.breaking(b));
  assert.ok(director.breaking(c));
  assert.ok(!director.breaking(b), 'the same one is not queued twice');
  assert.deepStrictEqual(director.get().waiting.map(s => s.id), ['m-b', 'm-c']);
  await ended();
  for (const id of ['m-a', 'm-b', 'm-c']) assert.strictEqual(told.filter(x => x === id).length, 1, `${id}: ${told}`);
  assert.deepStrictEqual(told.filter(x => x.startsWith('m-')), ['m-a', 'm-b', 'm-c']);
  assert.ok(!director.breaking(a), 'what has aired does not air again');
  assert.deepStrictEqual(director.get().waiting, []);
});

test('with the news off they wait, and Watch it tells only them', async () => {
  const { director, told, ended } = house();
  director.breaking(sent('m-a'));
  director.breaking(sent('m-b', 'poo'));
  assert.strictEqual(director.get().at, 'off');
  assert.deepStrictEqual(director.get().waiting.map(s => s.id), ['m-a', 'm-b']);
  director.stop();
  assert.strictEqual(director.get().waiting.length, 2, 'leaving a screen loses nothing');
  assert.ok(director.watch());
  await ended();
  assert.deepStrictEqual(told, ['m-a', 'm-b']);
  assert.ok(!director.watch());
});

test('stopped before its headline, it is still waiting', () => {
  const { director } = house({ wait: () => new Promise(() => {}) });
  director.breaking(sent('m-a'));
  director.watch();
  assert.strictEqual(director.get().at, 'justin');
  director.stop();
  assert.deepStrictEqual(director.get().waiting.map(s => s.id), ['m-a']);
});

test('nothing about the person watching is queued', () => {
  const { director } = house();
  assert.ok(!director.breaking({ ...sent('m-x'), people: ['dadi', 'rahul'] }));
  assert.deepStrictEqual(director.get().waiting, []);
});
