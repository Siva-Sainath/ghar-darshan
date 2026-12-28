import test from 'node:test';
import assert from 'node:assert';
import { spacesOf, lookIn, asksForRooms } from '../src/core/memoryrooms.js';

const notes = [
  { id: 's1', at: 1, from: 'rahul', to: 'all', room: 'space', text: 'Hostel room 214, 2012', look: 'hostel' },
  { id: 'm1', at: 2, from: 'rohan', to: 'all', room: 'space', about: 's1', text: 'The night the fuse blew during the India match' },
  { id: 's2', at: 3, from: 'poo', to: 'all', room: 'space', text: 'Gully cricket club', look: 'nope' },
  { id: 'h1', at: 4, from: 'poo', to: 'all', room: 'help', text: 'Not a room' },
];

test('rooms come with what was brought into them, and take their look from their name', () => {
  const seen = spacesOf(notes, 'dadi');
  assert.deepStrictEqual(seen.map(s => s.id), ['s2', 's1']);
  assert.deepStrictEqual(seen[1].memories.map(m => m.id), ['m1']);
  assert.strictEqual(seen[0].look, 'ground');
  assert.strictEqual(seen[1].look, 'hostel');
});

test('the look is read from the name, and the rooms can be asked for in words', () => {
  assert.strictEqual(lookIn('Hostel room 214'), 'hostel');
  assert.strictEqual(lookIn('Goa trip 2018'), 'trip');
  assert.strictEqual(lookIn('Gully cricket'), 'ground');
  assert.strictEqual(lookIn('Football goal gang'), 'ground');
  assert.strictEqual(lookIn('Classic car club'), 'club');
  assert.ok(asksForRooms('open our memory rooms'));
  assert.ok(!asksForRooms('Dadi made kheer'));
});
