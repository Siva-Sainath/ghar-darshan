import test from 'node:test';
import assert from 'node:assert';
import { secretsFor, wordSecret, tapSecret, foundCount, nextPrank } from '../src/core/eggs.js';
import { familyOf } from '../src/core/families.js';
import { PRANKS, makePrank } from '../src/core/share.js';

const { people } = familyOf('raichand');

test('nobody is shown a secret about themselves', () => {
  for (const { id } of people) for (const s of secretsFor('raichand', id)) assert.ok(!s.about.includes(id), `${s.id} shown to ${id}`);
  for (const s of secretsFor('raichand', 'nobody')) for (const p of people) {
    if (new RegExp(`\\b${p.name}\\b`).test(s.line)) assert.ok(s.about.includes(p.id), `${s.id} names ${p.name}`);
  }
});

test('a magic word counts only on its own, and only in the sample family', () => {
  assert.strictEqual(wordSecret('Laddoo!', 'raichand', 'rahul').id, 'laddoo');
  assert.strictEqual(wordSecret('light gayi', 'raichand', 'rahul').id, 'bijli');
  assert.strictEqual(wordSecret('I made kheer today', 'raichand', 'rahul'), null);
  assert.strictEqual(wordSecret('kheer', 'raichand', 'nandini'), null);
  assert.strictEqual(wordSecret('laddoo', 'saraf', 'rahul'), null);
  assert.strictEqual(tapSecret('q-carrom', 'raichand', 'rahul').id, 'carrom');
  assert.strictEqual(foundCount(['laddoo', 'carrom', 'gone'], 'raichand', 'rahul'), 2);
});

test('the cousins take turns, one at a time, and never prank themselves', () => {
  for (const { id } of people) {
    const pranks = [];
    for (let i = 0; i < 8; i++) {
      const next = nextPrank(id, pranks);
      if (!next) break;
      assert.ok(PRANKS[next.kind] && next.from !== id && people.some(p => p.id === next.from));
      const made = makePrank({ ...next, at: i });
      assert.ok(made, next.id);
      assert.strictEqual(nextPrank(id, [...pranks, made]), null);
      pranks.push({ ...made, found: 1 });
    }
    assert.ok(pranks.length >= 4, `${id} ${pranks.length}`);
  }
});
