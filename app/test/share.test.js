import test from 'node:test';
import assert from 'node:assert';
import { checkPicture, canSee, picturesFor, newFor, makePrank, waitingPrank, prankNews, PRANKS } from '../src/core/share.js';
import { familyOf } from '../src/core/families.js';
const people = familyOf('raichand').people, check = x => checkPicture({ from: 'anjali', to: 'all', people, ...x });

test('a picture for everyone is kept from the people it is about', () => {
  const out = check({ words: 'Rohan asleep in the train' });
  assert.deepStrictEqual(out, { ok: true, hide: ['rohan'] });
  const p = { id: '1', from: 'anjali', to: 'all', hide: out.hide, at: 1 };
  assert.ok(!canSee(p, 'rohan') && canSee(p, 'dadi') && canSee(p, 'anjali'));
  assert.deepStrictEqual(check({ to: 'rohan', words: 'Rohan, look' }), { ok: true, hide: [] });
});
test('big news about someone else waits for them; your own does not', () => {
  assert.strictEqual(check({ words: 'Poo got engaged!' }).ok, false);
  assert.ok(check({ words: 'I got engaged!' }).ok);
  assert.ok(check({ to: 'poo', words: 'Poo got engaged!' }).ok);
  assert.ok(!check({ words: 'you idiot' }).ok);
});
test('a private picture is seen by two people only, newest first', () => {
  const list = [{ id: 'a', from: 'dadi', to: 'rahul', at: 1 }, { id: 'b', from: 'yash', to: 'all', at: 2, about: 'moti' }];
  assert.deepStrictEqual(picturesFor(list, 'rahul').map(p => p.id), ['b', 'a']);
  assert.deepStrictEqual(picturesFor(list, 'poo').map(p => p.id), ['b']);
  assert.deepStrictEqual(newFor(list, 'rahul', ['b']).map(p => p.id), ['a']);
  assert.deepStrictEqual(picturesFor(list, 'rahul', 'moti').map(p => p.id), ['b']);
});
test('a prank waits for one person, in its room, once, and never for someone who said no', () => {
  const p = makePrank({ id: 'p', from: 'rohan', to: 'rahul', kind: 'lizard' });
  assert.strictEqual(waitingPrank([p], 'rahul', 'living'), null);
  assert.strictEqual(waitingPrank([p], 'rahul', 'kitchen'), p);
  assert.strictEqual(waitingPrank([p], 'dadi', 'kitchen'), null);
  assert.strictEqual(waitingPrank([p], 'rahul', 'kitchen', ['rahul']), null);
  assert.strictEqual(waitingPrank([{ ...p, found: 5 }], 'rahul', 'kitchen'), null);
  assert.strictEqual(prankNews([{ ...p, found: 5 }], 'rohan').id, 'p');
  assert.strictEqual(makePrank({ from: 'rohan', to: 'rahul', kind: 'lizard', noPranks: ['rahul'] }), null);
  assert.strictEqual(makePrank({ from: 'rohan', to: 'rohan', kind: 'lizard' }), null);
  assert.strictEqual(makePrank({ from: 'rohan', to: 'rahul', kind: 'names', words: 'idiot' }), null);
  for (const k of Object.values(PRANKS)) assert.ok(k.name && k.does && k.reveal);
});
test('nothing sudden reaches someone who should not get it, even if it was set before they said so', () => {
  const base = { id: 'j', from: 'rohan', to: 'dadi', at: 1, gentle: ['dadi'] };
  assert.strictEqual(makePrank({ ...base, kind: 'jump' }), null);
  assert.strictEqual(makePrank({ ...base, kind: 'chappal' }), null);
  assert.strictEqual(makePrank({ ...base, kind: 'own', scene: { act: 'jump' } }), null);
  assert.ok(makePrank({ ...base, kind: 'bounce' }) && makePrank({ ...base, kind: 'own', scene: { act: 'bounce' } }));
  const p = makePrank({ ...base, to: 'rahul', kind: 'jump' });
  assert.strictEqual(waitingPrank([p], 'rahul', 'living'), p);
  assert.strictEqual(waitingPrank([p], 'rahul', 'living', [], ['rahul']), null);
});
test('a homemade trap keeps only what it knows, and stays kind', () => {
  const make = scene => makePrank({ id: 'o', from: 'rohan', to: 'rahul', kind: 'own', at: 1, scene });
  assert.deepStrictEqual(make({ act: 'explode', thing: 'gun', noise: 'x', bait: ' Count the spoons. ', photo: 'https://a.b/c.jpg', clip: 'javascript:1' }).scene, { act: 'jump', thing: 'me', noise: 'boo', bait: 'Count the spoons.' });
  assert.strictEqual(make({ photo: 'data:image/jpeg;base64,AA' }).scene.photo, 'data:image/jpeg;base64,AA');
  assert.strictEqual(make({ bait: 'you idiot' }), null);
});

test('two pictures sent in the same instant stand in the same order on every phone', () => {
  const a = { id: 'p-a', from: 'dadi', to: 'all', at: 5 }, b = { id: 'p-b', from: 'rahul', to: 'all', at: 5 }, c = { id: 'p-c', from: 'dadi', to: 'all', at: 9 };
  const ids = list => picturesFor(list, 'nandini').map(p => p.id);
  assert.deepEqual(ids([a, b, c]), ids([b, c, a]));
  assert.equal(ids([a, b, c])[0], 'p-c');
});
