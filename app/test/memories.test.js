import test from 'node:test';
import assert from 'node:assert';
import { allMemories, neighbours, withPerson, nearest, goodYear, titleFrom } from '../src/core/memories.js';

const family = { memories: [{ id: 'b', year: '2017', people: ['yash'] }, { id: 'a', year: '2011', people: ['yash', 'dadi'] }] };
const added = [{ id: 'u', year: '1975', door: true, people: ['dadi'] }, { id: 'line', itemId: 'a', words: 'I remember' }];

test('the album holds the family’s own pages and the ones hung here, oldest first', () => {
  assert.deepStrictEqual(allMemories(family, added).map(m => m.id), ['u', 'a', 'b']);
  assert.deepStrictEqual(allMemories({}, []), []);
});

test('each page knows the one before and after, and the ends stop', () => {
  const list = allMemories(family, added);
  assert.strictEqual(neighbours(list, 'a').before.id, 'u');
  assert.strictEqual(neighbours(list, 'a').after.id, 'b');
  assert.strictEqual(neighbours(list, 'u').before, null);
  assert.strictEqual(neighbours(list, 'b').after, null);
  assert.deepStrictEqual(neighbours(list, 'nowhere'), { before: null, after: null });
});

test('with one person, only their pages stay', () => {
  const list = allMemories(family, added);
  assert.deepStrictEqual(withPerson(list, 'dadi').map(m => m.id), ['u', 'a']);
  assert.strictEqual(withPerson(list, undefined), list);
  assert.strictEqual(nearest(withPerson(list, 'dadi'), 2017).id, 'a');
});

test('a year is four digits, from 1930 to this one', () => {
  assert.strictEqual(goodYear(1975, 2026), '1975');
  for (const bad of ['1929', '2027', '75', 'long ago', '']) assert.strictEqual(goodYear(bad, 2026), null);
});

test('a memory is named in the teller’s own words', () => {
  assert.strictEqual(titleFrom('We lost the bus. Then it rained.', '1990'), 'We lost the bus');
  assert.strictEqual(titleFrom('', '1990'), 'A day in 1990');
  assert.ok(titleFrom('Papa carried the whole suitcase on his head all the way to the station that night', '1990').length <= 41);
});
