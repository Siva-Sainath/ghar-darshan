import test from 'node:test';
import assert from 'node:assert/strict';
import { familyOf } from '../src/core/families.js';
import { endingFor, kinWord, PEEK } from '../src/core/ending.js';
import special from '../src/data/special.json' with { type: 'json' };

const f = familyOf('raichand');
const name = id => f.people.find(p => p.id === id).name;
const end = more => endingFor({ viewer: 'rahul', relation: f.relation, name, heldBack: true, peeked: false, draft: false, ...more });

test('you call him what you call him', () => {
  const word = viewer => kinWord(viewer, PEEK.call, f.relation, name);
  assert.deepEqual(['rahul', 'anjali', 'krish', 'dadi', 'nandini', 'poo'].map(word), ['Papa', 'Papa', 'Dada', 'Yash', 'Yash', 'Yash']);
});

test('the big show ends with a call, then what Dadi saw, then your news, then again and the paper: at most two large', () => {
  const out = end();
  assert.deepEqual(out.buttons.map(b => [b.id, b.label, Boolean(b.big)]), [['call', 'Call Papa', true], ['peek', 'See what Dadi saw', true], ['tell', 'Tell your own news', false], ['again', 'Watch again', false], ['paper', 'Read the paper', false]]);
  assert.equal(out.buttons[0].person, 'yash');
  assert.deepEqual(end({ heldBack: false }).buttons.map(b => [b.id, Boolean(b.big)]), [['call', true], ['tell', true], ['again', false], ['paper', false]]);
  assert.equal(end({ draft: true }).buttons.find(b => b.id === 'tell').label, 'Finish telling your news');
});

test('the one it is about calls the other', () => {
  const out = end({ viewer: 'yash' });
  assert.deepEqual([out.buttons[0].label, out.buttons[0].person], ['Call Rahul', 'rahul']);
});

test('after the peek there is one line for you, a call, and your own seat again', () => {
  const out = end({ peeked: true, heldBack: false });
  assert.equal(out.line, 'Yash hasn’t told Rahul yet. Now you know why he asks about the weather.');
  assert.deepEqual(out.buttons.map(b => [b.id, b.label, Boolean(b.big)]), [['call', 'Call Papa', true], ['back', 'Back to being Rahul', false]]);
  assert.match(end({ viewer: 'yash', peeked: true }).line, /^You haven’t told Rahul yet/);
});

test('the peek is the hidden part of the script, seen by somebody it is not about', () => {
  const hidden = special.parts.find(p => p.instead).instead;
  assert.equal(PEEK.part, hidden.id);
  assert.ok(!hidden.people.includes(PEEK.as) && f.people.some(p => p.id === PEEK.as));
});
