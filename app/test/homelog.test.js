import test from 'node:test';
import assert from 'node:assert/strict';
import { check, homePeople, visibleTo } from '../src/core/homelog.js';

const people = homePeople({ family: 'raichand' });
const thing = (more = {}) => ({ id: 't1', kind: 'note', by: 'anjali', about: [], body: { text: 'Tea is ready' }, ...more });

test('your own things are yours, a thing for one person is theirs, and nobody else reads news about themselves', () => {
  const t = thing({ about: ['rohan'] });
  assert.equal(visibleTo(t, 'anjali'), true);
  assert.equal(visibleTo(t, 'rohan'), false);
  assert.equal(visibleTo(t, 'dadi'), true);
  assert.equal(visibleTo(thing({ to: 'dadi' }), 'dadi'), true);
  assert.equal(visibleTo(thing({ to: 'dadi' }), 'yash'), false);
  assert.equal(visibleTo({ ...t, about: undefined }, 'dadi'), false);
  assert.equal(visibleTo(t, undefined), false);
  assert.equal(visibleTo({ kind: 'react', by: 'dadi', about: [] }, 'yash'), false);
});
test('what the phone says about a story is added to, never taken away', () => {
  const out = check(thing({ kind: 'story', about: ['yash'], body: { id: 'm-1', headline: 'Lunch with Nandini', anchor: 'Lunch.', source: 'Dadi came too', people: ['krish'] } }), people);
  assert.deepEqual(out.thing.about.sort(), ['dadi', 'krish', 'nandini', 'yash']);
});
test('a finished thing carries its sender from the key and drops what stays on the phone', () => {
  const out = check(thing({ kind: 'picture', body: { from: 'dadi', words: '', photo: 'data:image/jpeg;base64,AAAA', said: [], heardBy: [] } }), people);
  assert.deepEqual(out.thing.body, { words: '', photo: 'data:image/jpeg;base64,AAAA', from: 'anjali', to: 'all', hide: [] });
});
test('a sender nobody knows is refused', () => {
  assert.equal(check(thing({ by: 'someone' }), people).ok, false);
});
