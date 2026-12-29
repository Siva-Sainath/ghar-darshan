import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import data from '../src/data/raichand.json' with { type: 'json' };
import { unsureWords, peopleIn } from '../src/core/feed.js';
import { added } from '../src/core/factcheck.js';
import { bulletinFor, mayAir, concerned, inQuietHours } from '../src/core/bulletin.js';
import { toStory } from '../src/core/newsroom.js';
import { parseExport, memberFor } from '../src/core/whatsapp.js';
import { readTip } from '../src/core/tips.js';
import { createDirector } from '../src/core/director.js';

const members = data.people, names = members.map(m => m.name);
const story = id => data.stories.find(s => s.id === id);

test('sample scripts add no name or number to their message', () => {
  for (const s of data.stories)
    assert.deepStrictEqual(added([s.headline, s.anchor, s.sidekick ?? ''].join('. '), s.voice ? `${s.source} ${s.voice}` : s.source, [...names, 'Dada']).filter(w => !['dada', 'kilometres'].includes(w) && !(s.id === 'letters' && w === '10')), [], s.id); // "if you have ten minutes" asks, it claims nothing
});

test('the fact check catches an invented detail', () => {
  assert.deepStrictEqual(added('He came from London with 2 suitcases.', 'landed. taking an auto'), ['2', 'london']);
});

test('every recorded line that is used exists on disk', () => {
  for (const s of [...data.stories, ...data.tapes])
    for (const key of Object.values(s.audio)) if (key) assert.ok(fs.existsSync(new URL(`../public/audio/${key}.mp3`, import.meta.url)), key);
});

test('big news needs the yes of the person it is about, and silence means no', () => {
  const s = story('transfer');
  assert.strictEqual(mayAir(s, ['dadi'], members, {}), false);
  assert.strictEqual(mayAir(s, ['dadi'], members, { yes: { transfer: ['nandini'] } }), false);
  assert.strictEqual(mayAir(s, ['dadi'], members, { yes: { transfer: ['rahul'] } }), true);
  assert.deepStrictEqual(concerned({ by: 'nandini', people: ['nandini', 'anjali'] }), ['anjali']);
});

test('a boundary keeps news about a person off every TV', () => {
  const s = { id: 'x', by: 'yash', people: ['yash'], topics: ['health'] };
  assert.strictEqual(mayAir(s, ['rahul'], members, {}), false);
});

test('no bulletin, not even its left-out list, holds news about anyone watching', () => {
  for (const a of members) for (const b of members) {
    const { items, skipped } = bulletinFor([a.id, b.id], data.stories, members, { yes: { transfer: ['rahul'] } });
    for (const { story: s } of [...items, ...skipped]) assert.ok(![a.id, b.id].some(id => s.by === id || s.people.includes(id)), `${a.id}+${b.id} ${s.id}`);
  }
});

test('different people get different bulletins', () => {
  const ids = who => bulletinFor([who], data.stories, members).items.map(x => x.story.id).join();
  assert.notStrictEqual(ids('dadi'), ids('yash'));
  assert.ok(bulletinFor(['yash'], data.stories, members).items.length <= 3);
});

test('an unknown or two-way family word holds the story', () => {
  assert.deepStrictEqual(unsureWords('Beta got the job today', members, 'nandini'), ['beta']);
  assert.deepStrictEqual(unsureWords('Beta Rohan got the job', members, 'nandini'), []);
  assert.deepStrictEqual(unsureWords('Chachu is visiting us', members, 'anjali'), ['chachu']);
  assert.deepStrictEqual(unsureWords('Maa made kheer', members, 'rahul'), []);
  assert.deepStrictEqual(peopleIn("Maa's kheer is the best", members, 'rahul'), ['nandini']);
});

test('the pipeline: chat, refusal, waiting, unsure, story', async () => {
  const run = (text, by = 'rahul') => toStory({ id: '1', by, text }, members);
  assert.strictEqual((await run('ok')).kind, 'chat');
  assert.strictEqual((await run('Rohan is such an idiot today')).kind, 'refused');
  assert.strictEqual((await run('The chief minister visited our lane')).kind, 'refused');
  assert.strictEqual((await run('I got engaged last night')).kind, 'waiting');
  assert.strictEqual((await run('Chachu reached the station')).kind, 'unsure');
  const done = await run('landed. taking an auto');
  assert.strictEqual(done.kind, 'story');
  assert.match(done.story.anchor, /taking an auto/);
});

test('a writer that invents is thrown away', async () => {
  const writer = async () => ({ headline: 'Rahul lands from London', anchor: 'Rahul is back from London.' });
  const { story: s } = await toStory({ id: '2', by: 'rahul', text: 'landed. taking an auto' }, members, { writer });
  assert.doesNotMatch(s.anchor, /London/);
});

test('an exported chat is read on the device', () => {
  const file = '25/12/24, 6:02 pm - Messages are end-to-end encrypted.\n25/12/24, 6:03 pm - Dadi: Made kheer\nfor everyone\n[25/12/24, 6:04:11 PM] Rohan R: \u200eimage omitted\n[25/12/24, 6:05:11 PM] Pooja: booked my ticket';
  const list = parseExport(file);
  assert.deepStrictEqual(list.map(m => [m.sender, m.text]), [['Dadi', 'Made kheer for everyone'], ['Pooja', 'booked my ticket']]);
  assert.strictEqual(memberFor('Pooja', members), 'poo');
});

test('a tip can only be text', () => {
  const { tip } = readTip({ source: 'Calendar', text: 'Dadi has a birthday on Sunday', consent: true, by: 'poo', url: 'javascript:alert(1)' });
  assert.deepStrictEqual(tip, { source: 'Calendar', text: 'Dadi has a birthday on Sunday', url: null });
  assert.ok(readTip({ source: 'x', text: 'you idiot' }).error);
});

test('quiet hours cross midnight', () => {
  const dadi = members.find(m => m.id === 'dadi');
  assert.strictEqual(inQuietHours(dadi, new Date(2026, 11, 25, 23, 0)), true);
  assert.strictEqual(inQuietHours(dadi, new Date(2026, 11, 25, 12, 0)), false);
});

test('the director only speaks what this viewer may hear', async () => {
  const spoken = [];
  const director = createDirector({
    say: async ({ text }) => spoken.push(text), wait: async () => {},
    context: () => ({ audience: ['nandini'], members, stories: data.stories, tapes: data.tapes, state: {}, desk: data.desk }),
  });
  assert.strictEqual(director.play(story('kheer')), false);
  await director.start();
  const forbidden = [...data.stories, ...data.tapes].filter(s => s.people.includes('nandini') || s.id === 'transfer');
  for (const s of forbidden) assert.ok(!spoken.includes(s.anchor), s.id);
  // A quiet evening is three stories, and which three turns with the date.
  assert.strictEqual(data.stories.filter(s => spoken.includes(s.anchor)).length, 3);
});

test('Next during the sign-off ends the news', async () => {
  const context = () => ({ audience: ['nandini'], members, stories: [], tapes: [], state: {}, desk: data.desk });
  // Lines never finish on their own, as when a long sign-off is playing.
  const director = createDirector({ say: ({ signal }) => new Promise(() => {}), wait: async () => {}, context });
  director.play(story('train'));
  director.stop();
  director.skip();
  assert.strictEqual(director.get().at, 'off');
  let ends = 0;
  const quick = createDirector({ say: async ({ text }) => { if (text === data.desk.none.text && !ends++) quick.skip(); }, wait: async () => {}, context });
  await quick.start();
  assert.strictEqual(quick.get().at, 'idle');
  assert.strictEqual(ends, 1);
});

test('a sender saved in Hindi letters is matched', () => {
  const members = [{ id: 'dadi', find: ['दादी'] }, { id: 'sita', find: ['सीता'] }];
  assert.strictEqual(memberFor('दादी 🌸', members), 'dadi');
  assert.strictEqual(memberFor('सीता शर्मा', members), 'sita');
});
