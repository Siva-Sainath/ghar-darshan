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

test('a homemade trap travels with its photo and sound, and only with parts it may have', () => {
  const trap = more => check(thing({ kind: 'prank', to: 'yash', body: { id: 'p-1', kind: 'own', act: 'bounce', thing: 'me', noise: 'boing', bait: 'Count the spoons.', photo: 'data:image/jpeg;base64,AAAA', clip: 'data:audio/webm;codecs=opus;base64,AAAA', seconds: 2, ...more } }), people);
  const out = trap();
  assert.ok(out.ok, out.why);
  assert.equal(out.thing.body.photo, 'data:image/jpeg;base64,AAAA');
  assert.equal(out.thing.to, 'yash');
  for (const bad of [{ act: 'explode' }, { thing: 'gun' }, { noise: 'constructor' }, { photo: 'https://a.b/c.jpg' }, { photo: 'kitchen-fridge.jpg' }, { clip: 'javascript:1' }, { bait: 'x'.repeat(91) }]) assert.equal(trap(bad).ok, false, JSON.stringify(bad).slice(0, 40));
});
