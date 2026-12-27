import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pickPhoto, mayHaveFilePhoto, onlyKnown, pictureOf } from '../src/core/filephoto.js';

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
