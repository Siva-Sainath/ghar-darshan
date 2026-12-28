import test from 'node:test';
import assert from 'node:assert';
import { lookingToo } from '../src/core/looking.js';

test('only the others in the memories room right now are shown', () => {
  assert.deepStrictEqual(lookingToo({ riya: 'archive', yash: 'kitchen', dadi: 'archive' }, 'dadi'), ['riya']);
  assert.deepStrictEqual(lookingToo({}, 'dadi'), []);
});
