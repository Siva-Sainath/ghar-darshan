import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import { sharedThings, newsFrom, namedIn } from '../src/core/submissions.js';
import { toStory } from '../src/core/newsroom.js';
import { episodeFor } from '../src/core/episode.js';
import { mayAir, concerned } from '../src/core/bulletin.js';
import { createDirector } from '../src/core/director.js';
import { makePrank } from '../src/core/share.js';

const members = data.people;
const thing = (id, by, text, more) => ({ id, by, text, at: 1000, ...more });
const writes = out => async () => out;

test('what was sent to one person is never picked up', () => {
  const things = sharedThings({ pictures: [{ id: 'a', from: 'rahul', to: 'nandini', words: 'for you only' }, { id: 'b', from: 'rahul', to: 'all', words: 'for all' }] });
  assert.deepStrictEqual(things.map(t => t.id), ['b']);
});

test('a prank airs only once found out, and not for someone who turned pranks off', async () => {
  const hidden = makePrank({ id: 'p', from: 'poo', to: 'rahul', kind: 'lizard', at: 1 });
  assert.deepStrictEqual(sharedThings({ pranks: [hidden] }), []);
  const found = { ...hidden, found: 2 };
  assert.deepStrictEqual(sharedThings({ pranks: [found], noPranks: ['rahul'] }), []);
  const [t] = sharedThings({ pranks: [found] });
  const { story } = await newsFrom(t, members);
  assert.strictEqual(story.headline, 'Rahul met a rubber lizard');
  assert.strictEqual(mayAir(story, ['rahul'], members, {}), false);
  assert.strictEqual(mayAir(story, ['dadi'], members, {}), true);
});

test('a line about Sultan goes on, and a fed biscuit does not', () => {
  const things = sharedThings({ moti: [{ id: 'm1', from: 'dadi', what: 'said', words: 'Sultan ate my slipper.' }, { id: 'm2', from: 'dadi', what: 'fed' }] });
  assert.deepStrictEqual(things.map(t => t.id), ['m1']);
});

test('a photo with no words says who sent it and nothing more', async () => {
  const { story } = await newsFrom(thing('1', 'rahul', '', { photo: 'data:x' }), members, { writer: () => assert.fail('nothing to write') });
  assert.strictEqual(story.anchor, 'Rahul sent a picture.');
  assert.strictEqual(story.picture, true);
  assert.strictEqual(story.sent, true);
});

test('a few words under a photo are read as they are', async () => {
  const { story } = await newsFrom(thing('1', 'rahul', 'Mango season', { photo: 'data:x' }), members, { writer: writes({ means: 'Mango season.', news: false }) });
  assert.strictEqual(story.anchor, 'Rahul sent a picture. It says, “Mango season”.');
});

test('the people a picture is about never see it', async () => {
  const { story } = await newsFrom(thing('1', 'rahul', 'Rohan asleep on the sofa again', { photo: 'data:x', hide: ['poo'] }), members);
  assert.deepStrictEqual(story.people.sort(), ['poo', 'rahul', 'rohan']);
  for (const id of story.people) assert.strictEqual(mayAir(story, [id], members, {}), false);
});

test('a voice nobody could write down stays off', async () => {
  const out = await newsFrom(thing('1', 'rahul', '', { clip: 'data:audio' }), members);
  assert.strictEqual(out.story, undefined);
  assert.strictEqual(out.why, 'no-words');
});

test('unkind words and public people stay off, in English or through the meaning', async () => {
  assert.strictEqual((await newsFrom(thing('1', 'rahul', 'Rohan is such an idiot', { photo: 'x' }), members)).kind, 'refused');
  assert.strictEqual((await newsFrom(thing('2', 'rahul', 'రోహన్ గురించి'), members, { writer: writes({ means: 'Rohan is an idiot.', news: true }) })).kind, 'refused');
  assert.strictEqual((await newsFrom(thing('3', 'rahul', 'మా వీధిలో'), members, { writer: writes({ means: 'The chief minister came to our lane.', news: true }) })).kind, 'refused');
  assert.strictEqual((await newsFrom(thing('4', 'rahul', 'something odd here'), members, { writer: writes({ refused: 'abuse' }) })).kind, 'refused');
});

test('a Telugu engagement waits for a yes from the person it is about', async () => {
  const { kind, story } = await newsFrom(thing('1', 'dadi', 'పూకి నిశ్చితార్థం అయింది'), members, { writer: writes({ means: 'Poo got engaged.', news: true, headline: 'Poo is engaged', anchor: 'Poo got engaged.', ask: 'Call Dadi.' }) });
  assert.strictEqual(kind, 'waiting');
  assert.deepStrictEqual(concerned(story), ['poo']);
  assert.strictEqual(story.source, 'పూకి నిశ్చితార్థం అయింది');
  assert.strictEqual(story.means, 'Poo got engaged.');
  assert.strictEqual(mayAir(story, ['rahul'], members, {}), false);
  assert.strictEqual(mayAir(story, ['rahul'], members, { yes: { [story.id]: ['dadi'] } }), false);
  assert.strictEqual(mayAir(story, ['rahul'], members, { yes: { [story.id]: ['poo'] } }), true);
  assert.deepStrictEqual(namedIn(story, members), ['poo']);
});

test('another script with nobody to read it waits, and never airs', async () => {
  for (const writer of [undefined, writes(null), async () => { throw new Error('timeout'); }]) {
    const out = await newsFrom(thing('1', 'dadi', 'పూకి నిశ్చితార్థం అయింది', { photo: 'x' }), members, { writer });
    assert.strictEqual(out.kind, 'unread');
    assert.strictEqual(out.story, undefined);
  }
});

test('with no server, Latin words are quoted, and ordinary talk stays off', async () => {
  const quoted = await newsFrom(thing('1', 'rahul', 'made Maa’s kheer today'), members, { writer: writes(null) });
  assert.strictEqual(quoted.kind, 'story');
  assert.match(quoted.story.anchor, /in their own words/);
  assert.strictEqual((await newsFrom(thing('2', 'rahul', 'how are you all?'), members)).kind, 'chat');
});

test('a greeting that the writer reads as news goes on', async () => {
  const out = await toStory({ id: '1', by: 'rahul', text: 'Hello all, I made kheer today' }, members, { writer: writes({ means: 'Rahul made kheer today.', news: true }) });
  assert.strictEqual(out.kind, 'story');
});

test('a script in another language is checked against the meaning', async () => {
  const { story } = await toStory({ id: '1', by: 'dadi', text: 'ఖీర్ చేశాను' }, members, { writer: writes({ means: 'Dadi made kheer.', news: true, headline: 'Dadi made kheer', anchor: 'Dadi made kheer for 40 people.' }) });
  assert.strictEqual(story.anchor, 'Dadi made kheer.');
});

const told = (id, by, more) => ({ id, by, people: [by], topics: ['food'], show: 'matchbox', sensitive: false, sent: true, at: 1000, ...more });
const samples = data.stories;

test('with nothing sent, the evening is the usual one', () => {
  assert.ok(episodeFor(['dadi'], samples, members).items.every(x => !x.story.sent));
});

test('what the family sent comes before the samples, which only fill a thin evening', () => {
  const one = episodeFor(['dadi'], [told('a', 'rahul'), ...samples], members).items;
  assert.strictEqual(one[0].story.id, 'a');
  assert.strictEqual(one[0].why, 'Just in from the family');
  assert.ok(one.length > 1 && one.slice(1).every(x => !x.story.sent));
  const three = episodeFor(['dadi'], [told('a', 'rahul'), told('b', 'nandini'), told('c', 'yash'), ...samples], members).items;
  assert.ok(three.every(x => x.story.sent && x.why));
});

test('the running order: nobody twice in a row, a picture round, a prank, a light one last', () => {
  const me = { ...members.find(m => m.id === 'dadi'), prefs: { ...members.find(m => m.id === 'dadi').prefs, length: 20 } };
  const people = members.map(m => (m.id === 'dadi' ? me : m));
  const stories = [
    told('r1', 'rahul', { topics: ['wins'] }), told('r2', 'rahul', { topics: ['wins'] }), told('n1', 'nandini', { topics: ['wins'] }), told('y1', 'yash', { topics: ['wins'] }),
    ...['s1', 's2', 's3', 's4', 's5'].map(id => told(id, 'anjali', { picture: true, photo: 'x', topics: ['memories'] })),
    told('p', 'poo', { prank: true, topics: ['funny'] }), told('f', 'nandini', { topics: ['funny'] }),
  ];
  const items = episodeFor(['dadi'], stories, people).items, ids = items.map(x => x.story.id);
  assert.strictEqual(items.length, 7);
  assert.strictEqual(ids.at(-1), 'f');
  assert.strictEqual(ids.at(-2), 'p');
  assert.ok(items.filter(x => x.story.picture).length >= 2 && items.filter(x => x.story.picture).length <= 4);
  const news = items.filter(x => !x.story.picture);
  assert.notStrictEqual(news[0].story.by, news[1].story.by);
  assert.ok(items.every(x => x.why));
});

test('after Tara, the sender is heard in their own voice, and skip cuts it off', async () => {
  const said = [], story = { ...told('a', 'rahul'), headline: 'h', anchor: 'Tara says it', ask: 'a', audio: {}, source: 'my words', clip: 'data:audio', seconds: 3 };
  let hold = false;
  const director = createDirector({
    say: async ({ text, clip, role }, signal) => { said.push([clip ?? text, role]); if (clip && hold) await new Promise(done => signal.addEventListener('abort', done)); },
    wait: async () => {}, context: () => ({ audience: ['dadi'], members, stories: [story], tapes: [], state: {}, desk: data.desk }),
  });
  await director.start();
  const at = said.findIndex(x => x[0] === 'data:audio');
  assert.deepStrictEqual(said[at - 1], ['Tara says it', 'tara']);
  assert.strictEqual(said[at][1], 'rahul');
  hold = true; said.length = 0;
  director.start();
  for (let i = 0; i < 50 && director.get().beat !== 'voice'; i++) await new Promise(r => setImmediate(r));
  assert.strictEqual(director.get().beat, 'voice');
  director.stop();
  await new Promise(r => setImmediate(r));
  assert.strictEqual(director.get().at, 'off');
  assert.strictEqual(said.at(-1)[0], 'data:audio');
});

test('a story in parts shows one part an evening, second in the show, and the next one tomorrow', async () => {
  const { familyOf } = await import('../src/core/families.js'), { episodeFor } = await import('../src/core/episode.js');
  for (const id of ['agarwal', 'sandhu']) {
    const f = familyOf(id), parts = [0, 1, 2, 3].map(day => {
      const { items } = episodeFor([f.you], f.stories, f.people, { yes: f.yes, off: [] }, Date.UTC(2026, 11, 25 + day));
      assert.strictEqual(items.filter(x => x.story.series).length, 1);
      return items[1].story.series.part;
    });
    assert.deepStrictEqual(new Set(parts.slice(0, 3)).size, 3);
    assert.ok([0, 1, 2].every(i => parts[i + 1] === (parts[i] % 3) + 1), parts.join());
    // Without Harpreet's yes the wedding stays private.
    if (id === 'sandhu') assert.ok(!episodeFor([f.you], f.stories, f.people, { yes: {}, off: [] }).items.some(x => x.story.series));
  }
});
