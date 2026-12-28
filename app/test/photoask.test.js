import test from 'node:test';
import assert from 'node:assert';
import { talkOn, waitingFor, ownerOf } from '../src/core/photoask.js';

const notes = [
  { id: 'q', from: 'riya', to: 'dadi', room: 'archive', about: 'm1', ask: true, text: 'Who took this?', at: 1 },
  { id: 'x', from: 'yash', to: 'dadi', room: 'archive', about: 'm1', ask: true, text: 'Secret', at: 2 },
  { id: 'a', from: 'dadi', to: 'riya', room: 'archive', about: 'm1', clip: 'blob:1', at: 3 },
];

test('a question and its answer stay on the photo, seen only by the two people', () => {
  assert.deepStrictEqual(talkOn(notes, 'm1', 'riya').map(n => n.id), ['q', 'a']);
  assert.deepStrictEqual(talkOn(notes, 'm1', 'dadi').map(n => n.id), ['q', 'x', 'a']);
  assert.deepStrictEqual(talkOn(notes, 'm2', 'riya'), []);
});

test('the owner sees which questions still wait for an answer', () => {
  assert.deepStrictEqual(waitingFor(notes, 'm1', 'dadi').map(n => n.id), ['x']);
});

test('a photo belongs to whoever hung it, or whoever the page says to ask, never to you', () => {
  const people = [{ id: 'dadi', name: 'Dadi' }, { id: 'yash', name: 'Yash' }];
  assert.strictEqual(ownerOf({ door: true, from: 'yash' }, people, 'dadi'), 'yash');
  assert.strictEqual(ownerOf({ ask: 'Ask Dadi about it.', people: ['dadi'] }, people, 'yash'), 'dadi');
  assert.strictEqual(ownerOf({ ask: 'Ask Dadi about it.', people: ['dadi'] }, people, 'dadi'), null);
});
