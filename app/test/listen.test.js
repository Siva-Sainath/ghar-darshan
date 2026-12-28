import test from 'node:test';
import assert from 'node:assert';
import { speechGate, HEARING, whyNot } from '../src/voice/listen.js';

test('a quiet laptop mic still counts as speaking once someone talks', () => {
  const gate = speechGate();
  for (let i = 0; i < 20; i++) gate(.01);
  assert.strictEqual(gate(.012), false);
  assert.strictEqual(gate(.07), true);
});

test('a loud room is not taken for speech, but a voice over it is', () => {
  const gate = speechGate();
  for (let i = 0; i < 20; i++) assert.strictEqual(gate(.1 + (i % 2) * .01), false);
  assert.strictEqual(gate(.45), true);
});

test('every way the mic can fail has words to say', () => {
  for (const why of ['silent', 'server', 'resting', 'blocked', 'nomic', 'unsupported', 'mic']) assert.ok(HEARING[why], why);
  assert.strictEqual(whyNot({ name: 'NotAllowedError' }), 'blocked');
  assert.strictEqual(whyNot({ name: 'NotFoundError' }), 'nomic');
});

test('a long sentence stays speech all the way through', () => {
  const gate = speechGate();
  for (let i = 0; i < 10; i++) gate(.01);
  for (let i = 0; i < 250; i++) assert.strictEqual(gate(.09 + (i % 5) * .01), true, `tick ${i}`);
});
