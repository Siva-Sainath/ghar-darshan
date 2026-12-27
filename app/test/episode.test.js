import test from 'node:test';
import assert from 'node:assert';
import { FAMILIES, familyOf } from '../src/core/families.js';
import { episodeFor, hearAs } from '../src/core/episode.js';
import { createDirector } from '../src/core/director.js';
import { feedFor } from '../src/core/feed.js';

const DAY = 86400_000, START = Date.UTC(2026, 11, 26, 12);
const evening = (f, viewer, day) => episodeFor([viewer], f.stories, f.people, { yes: f.yes, off: [] }, START + day * DAY).items;

test('with nothing new, every family gets three stories from three people and three programmes, none about the viewer', () => {
  for (const f of FAMILIES.map(x => familyOf(x.id))) for (const viewer of f.people.map(p => p.id)) for (let day = 0; day < 8; day++) {
    const stories = evening(f, viewer, day).map(x => x.story), what = `${f.id} ${viewer} day ${day}: ${stories.map(s => s.id)}`;
    assert.ok(stories.length <= 3, what);
    if (viewer === f.you) assert.strictEqual(stories.length, 3, what);
    assert.strictEqual(new Set(stories.map(s => s.by)).size, stories.length, what);
    assert.strictEqual(new Set(stories.map(s => s.show)).size, stories.length, what);
    assert.strictEqual(feedFor(viewer, stories).length, stories.length, what);
    assert.notStrictEqual(stories[0]?.show, 'tender', what);
  }
});

test('who leads changes with the date, the same all day, and everyone gets a turn', () => {
  const f = familyOf('raichand');
  const leads = Array.from({ length: 12 }, (_, day) => evening(f, f.you, day)[0].story.by);
  leads.slice(1).forEach((by, i) => assert.notStrictEqual(by, leads[i]));
  assert.deepStrictEqual(evening(f, f.you, 3), evening(f, f.you, 3));
  assert.ok(new Set(leads).size >= 4, leads.join());
});

test('the eldest who may see it hears your story in their language', () => {
  const f = familyOf('raichand'), story = { id: 'm-1', by: 'rahul', people: ['rahul'], topics: ['food'], sent: true };
  const on = { family: f, members: f.people, viewer: 'dadi', prefs: {}, consent: {} };
  assert.deepStrictEqual(hearAs(story, on), { id: 'dadi', name: 'Dadi', tongue: 'hi' });
  assert.strictEqual(hearAs(story, { ...on, prefs: { dadi: { tongue: 'hi' } } }), null);
  assert.notStrictEqual(hearAs({ ...story, people: ['rahul', 'dadi'] }, on)?.id, 'dadi');
});

test('somebody’s own story is the whole show, also after Next', async () => {
  const f = familyOf('raichand'), said = [];
  const own = { id: 'm-1', by: 'rahul', people: ['rahul'], topics: ['food'], show: 'matchbox', sensitive: false, sent: true, headline: 'h', anchor: 'my news', ask: 'a', audio: {} };
  const director = createDirector({
    say: async ({ text }) => { said.push(text); }, wait: async () => {},
    context: () => ({ audience: ['dadi'], members: f.people, stories: [own, ...f.stories], tapes: f.tapes, state: {}, desk: f.desk }),
  });
  const over = () => new Promise(done => { const look = () => (director.get().at === 'idle' ? done() : setImmediate(look)); look(); });
  director.play(own, { justIn: true });
  await over();
  assert.deepStrictEqual(said, [f.desk.justin.text, 'my news', f.desk.end.text]);
  said.length = 0;
  director.play(own, { justIn: true });
  director.skip();
  await over();
  assert.strictEqual(said.filter(x => x === f.desk.end.text).length, 1);
  assert.ok(!said.some(x => f.stories.some(s => s.anchor === x)), said.join(' | '));
});

test('the big button joins as Rahul: three stories from three people, none about him, on any date', () => {
  const f = familyOf('raichand');
  assert.strictEqual(f.you, 'rahul');
  // What is on his TV before any sample line has arrived.
  const already = { ...f, stories: f.stories.filter(s => !s.live) };
  for (let day = 0; day < 30; day++) {
    const stories = evening(already, 'rahul', day).map(x => x.story);
    assert.strictEqual(new Set(stories.map(s => s.by)).size, 3, `day ${day}`);
    assert.ok(stories.every(s => s.by !== 'rahul' && !s.people.includes('rahul')), `day ${day}`);
  }
});

test('over a month of ordinary evenings every one of Rahul’s stories gets a turn, and none is on more than half of them', () => {
  const f = familyOf('raichand'), nights = 48, told = {};
  for (let d = 0; d < nights; d++) for (const { story } of episodeFor(['rahul'], f.stories, f.people, { yes: f.yes }, Date.UTC(2026, 11, 27 + d, 14)).items) told[story.id] = (told[story.id] ?? 0) + 1;
  for (const id of ['spelling', 'salary', 'walk', 'resolutions', 'scooter', 'driving', 'puppies', 'dance', 'laddoo-1', 'letters']) assert.ok(told[id], id);
  assert.ok(Math.max(...Object.values(told)) <= nights / 2, JSON.stringify(told));
});
