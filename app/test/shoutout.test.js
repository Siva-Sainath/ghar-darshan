import test from 'node:test';
import assert from 'node:assert';
import { isShoutout, PROGRAMMES } from '../src/core/programmes.js';

test('thank-yous, wishes and well-dones count as shout-outs, ordinary news does not', () => {
  for (const s of ['Happy birthday Dadi!', 'Thank you Papa for the lift', 'Congrats on the new job Riya', 'This one is for Nani', 'So proud of you beta', 'Shabash, well done'])
    assert.ok(isShoutout(s), s);
  for (const s of ['The milk came late today', 'I made dal for dinner', 'Rain in Pune again'])
    assert.ok(!isShoutout(s), s);
});

test('the shout-out corner has its own look', () => {
  assert.strictEqual(PROGRAMMES.shoutout.name, 'SHOUT-OUTS');
});
