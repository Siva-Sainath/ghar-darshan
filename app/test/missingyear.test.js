import test from 'node:test';
import assert from 'node:assert';
import { missingYear } from '../src/core/missingyear.js';

test('the first decade the album has nothing from becomes the question', () => {
  assert.strictEqual(missingYear([{ year: '2011' }, { year: '2014' }, { year: '2023' }], 2026), '1975');
  assert.strictEqual(missingYear([{ year: '1972' }, { year: '1988' }, { year: '1999' }, { year: '2004' }, { year: '2014' }, { year: '2023' }], 2026), null);
  assert.strictEqual(missingYear([{ year: '1972' }, { year: '1988' }], 2026), '1995');
});
