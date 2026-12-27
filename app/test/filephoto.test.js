import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pickPhoto, mayHaveFilePhoto, onlyKnown, pictureOf } from '../src/core/filephoto.js';
import { newsFrom } from '../src/core/submissions.js';
import { check, homePeople } from '../src/core/homelog.js';
import { homeApi } from '../api/home.js';
import { fakeRedis } from './fake-redis.js';
import { ENV } from './raichand-server.js';

const json = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const fixture = json('filephotos.fixture.json'), photos = new URL('../public/photos/', import.meta.url);
const members = [{ id: 'rahul', name: 'Rahul' }, { id: 'krish', name: 'Kite' }];
const pick = (means, used) => pickPhoto(fixture, { means }, members, used);

// What is wrong with a library. `at` says where an entry's large and small pictures are.
function faults(library, at, credits) {
  const seen = new Set();
  return library.flatMap(p => {
    const bad = [];
    if (!/^[\w-]{1,60}$/.test(p.id ?? '') || seen.has(p.id)) bad.push('id');
    seen.add(p.id);
    if (!Array.isArray(p.tags) || !p.tags.length || !p.tags.every(t => typeof t === 'string' && t.trim())) bad.push('tags');
    if (!at(p).every(file => existsSync(new URL(file, photos)))) bad.push('file');
    if (!credits(p)) bad.push('credit');
    return bad.map(what => `${p.id}: ${what}`);
  });
}
const credited = () => {
  const lines = readdirSync(photos, { recursive: true }).filter(f => f.endsWith('CREDITS.txt')).flatMap(f => readFileSync(new URL(f, photos), 'utf8').split('\n'));
  return name => lines.some(l => new RegExp(`^(file/)?${name.replace('.', '\\.')}\\b`).test(l));
};

test('every file photo has its two pictures, its tags, an id of its own and a credit', () => {
  const has = credited();
  assert.deepEqual(faults(json('../src/data/filephotos.json'), p => [`file/${p.id}.jpg`, `file/small/${p.id}.jpg`], p => has(`${p.id}.jpg`)), []);
  // The same check on the stand-in, whose pictures are ones the app already has.
  assert.deepEqual(faults(fixture, p => [p.from, `small/${p.from}`], p => has(p.from)), []);
  assert.deepEqual(faults([{ id: 'a', tags: [] }, { id: 'a', tags: ['x'] }], () => ['no.jpg'], () => false),
    ['a: tags', 'a: file', 'a: credit', 'a: id', 'a: file', 'a: credit']);
});

test('the meaning picks the picture, a longer match first, and nothing is better than a loose one', () => {
  assert.equal(pick('Rahul finally passed his driving test.'), 'fx-driving');
  assert.equal(pick('Rahul lost the scooter key again.'), 'fx-scooter');
  assert.equal(pick('Krish flew two kites.'), 'fx-kite');
  assert.equal(pick('Rahul saw something new at home today.'), undefined);
  // A family member's name is not a thing, and words in another script are not read.
  assert.equal(pick('Kite said hello to Rahul.'), undefined);
  assert.equal(pickPhoto(fixture, { source: 'आज मैंने चाय बनाई' }, members), undefined);
});

test('a picture comes round again only after the other matches', () => {
  const said = 'Rahul went driving.';
  const first = pick(said), second = pick(said, [first]), third = pick(said, [first, second]);
  assert.notEqual(second, first);
  assert.equal(third, first);
  assert.equal(pick('Rahul made kheer.', ['fx-kheer']), 'fx-kheer', 'the only match');
});

test('never for quiet, private, painful or money-trouble news, or a prank', () => {
  const ok = { means: 'Rahul made kheer.', topics: ['food'], show: 'matchbox' };
  assert.equal(mayHaveFilePhoto(ok), true);
  assert.equal(mayHaveFilePhoto({ ...ok, means: 'Rahul got his first salary.', topics: ['money'] }), true, 'good news about money');
  for (const no of [{ photo: 'x.jpg' }, { prank: true }, { sensitive: true }, { show: 'tender' }, { topics: ['health'] },
    ...['Nani died last night.', 'Rahul has a fever.', 'Rahul was fired.', 'Rahul lost his job.', 'Rahul has to repay a loan.', 'Poo is engaged.',
      'Rahul had a fight with Poo.', 'The OTP is 482913.', 'Rahul failed his exam.'].map(means => ({ means }))]) {
    assert.equal(mayHaveFilePhoto({ ...ok, ...no }), false, JSON.stringify(no));
  }
});

test('only an id the library has is kept, and their own photo wins', async () => {
  const things = ['fx-kheer', '../../secret', 'gone'].map(filePhoto => ({ body: { id: 'a', filePhoto } }));
  assert.deepEqual((await onlyKnown(things, async () => fixture)).map(t => t.body.filePhoto), ['fx-kheer', undefined, undefined]);
  assert.equal(pictureOf({ photo: 'data:x', filePhoto: 'fx-kheer' }), 'data:x');
  assert.equal(pictureOf({ filePhoto: 'fx-kheer' }), 'file/fx-kheer.jpg');
  assert.equal(pictureOf({ filePhoto: '../x' }), null);
});

const family = homePeople({ family: 'raichand' });
const library = async () => fixture;
const line = (text, more = {}) => ({ id: 'a', by: 'rahul', text, at: 1, ...more });

test('a line with no photo gets one when it is made, and the reader’s meaning is what counts', async () => {
  const told = [];
  const out = await newsFrom(line('I finally passed my driving test'), family, { library, take: id => told.push(id) });
  assert.equal(out.story.filePhoto, 'fx-driving');
  assert.deepEqual(told, ['fx-driving']);
  const hindi = await newsFrom(line('आज मैंने खीर बनाई'), family, { library, writer: async () => ({ means: 'Rahul made kheer today.', news: true }) });
  assert.equal(hindi.story.filePhoto, 'fx-kheer');
  // Their own photo wins, and private news has none.
  for (const message of [line('I made kheer for everyone today', { photo: 'data:image/jpeg;base64,AA==' }), line('I made kheer at the hospital today')]) {
    assert.equal((await newsFrom(message, family, { library })).story.filePhoto, undefined);
  }
  // The library is not fetched for a story that could not have one.
  await newsFrom(line('I was fired from my job today'), family, { library: () => assert.fail('fetched') });
});

test('the shared home keeps only a file photo the library has, on news for everyone that may have one', async () => {
  const redis = fakeRedis(), home = homeApi({ env: ENV, send: redis.fetch, library });
  const call = async body => (await home(new Request('https://ghar.example/api/home', { method: 'POST', body: JSON.stringify(body) }))).json();
  const { keys } = await call({ op: 'open', family: 'raichand', as: 'rahul' });
  const story = (id, body, to) => call({ op: 'add', key: keys.rahul, thing: { id, kind: 'story', ...(to && { to }), body: { id, headline: 'Rahul made kheer', anchor: 'Rahul made kheer.', ...body } } });
  await story('a', { filePhoto: 'fx-kheer' });
  await story('b', { filePhoto: 'not-in-library' });
  await story('c', { filePhoto: 'fx-kheer', show: 'tender' });
  await story('d', { filePhoto: 'fx-kheer' }, 'dadi');
  const got = (await call({ op: 'since', key: keys.dadi, after: 0 })).things;
  assert.deepEqual(got.map(t => [t.id, t.body.filePhoto]), [['a', 'fx-kheer'], ['b', undefined], ['c', undefined], ['d', undefined]]);
});

test('a picture’s id is not read as words about anybody', () => {
  const thing = { id: 'x', kind: 'story', by: 'rahul', body: { id: 'x', headline: 'Rahul saw Poo dance', anchor: 'Rahul saw Poo dance.', filePhoto: 'baby-hospital' } };
  assert.equal(check(thing, family).thing.body.filePhoto, 'baby-hospital');
});
