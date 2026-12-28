import test from 'node:test';
import assert from 'node:assert';
import { onThisDay } from '../src/core/onthisday.js';
import { shortcut } from '../src/core/decide.js';

const list = [{ id: 'a', year: '2011', people: ['yash', 'rohan'] }, { id: 'b', year: '2017', people: ['krish'] }, { id: 'c', year: '2026', people: [] }];

test('one old day a day, the same all day, going round the whole album', () => {
  const day = Date.parse('2026-12-28T03:00:00Z');
  assert.deepStrictEqual(onThisDay(list, day), onThisDay(list, day + 6 * 3600_000));
  const seen = new Set(Array.from({ length: 3 }, (_, i) => onThisDay(list, day + i * 86400_000).memory.id));
  assert.strictEqual(seen.size, 3);
});

test('it says how long ago, and who to ring, never yourself', () => {
  const day = Date.parse('2026-12-28T03:00:00Z');
  for (let i = 0; i < 3; i++) {
    const t = onThisDay(list, day + i * 86400_000, 'yash');
    assert.ok(/ago|This year/.test(t.ago), t.ago);
    assert.notStrictEqual(t.call, 'yash');
  }
  assert.strictEqual(onThisDay([], day), null);
});

test('saying sit with the album opens it', () => { assert.strictEqual(shortcut('sit with the album'), 'slideshow'); });
