import test from 'node:test';
import assert from 'node:assert/strict';
import { step, told, isNo, RINGING, LINES } from '../src/core/poocall.js';
import { followUp } from '../src/core/followup.js';

const run = (...events) => events.reduce(step, RINGING);
const answer = { type: 'answer' }, said = { type: 'said' };
const heard = (text, meaning) => ({ type: 'heard', text, meaning });

test('a whole call: two answers, a choice, and both answers are told', () => {
  const s = run(answer, said, heard('I made pickle'), { type: 'followup', question: 'Mango or lime?' }, said, heard('Mango'));
  assert.equal(s.at, 'choosing');
  assert.equal(told(s), 'I made pickle. Mango.');
  const end = step(s, { type: 'choose', to: 'all' });
  assert.equal(end.at, 'done');
  assert.equal(end.to, 'all');
});

test('silence is asked about once, then she rings off', () => {
  const once = run(answer, said, { type: 'silent' });
  assert.equal(once.line, LINES.again);
  const twice = step(step(once, said), { type: 'silent' });
  assert.equal(twice.at, 'done');
  assert.equal(told(twice), '');
});

test('“no”, in English or through its meaning, tells nothing', () => {
  assert.ok(isNo('nahi') && isNo('Nothing much.') && !isNo('No school today, so I cooked'));
  const s = run(answer, said, heard('नहीं', 'No.'));
  assert.equal(s.at, 'done');
  assert.equal(told(s), '');
});

test('a silent or “no” answer to the follow-up keeps the first news', () => {
  for (const last of [{ type: 'silent' }, heard('no')]) {
    const s = run(answer, said, heard('I made pickle'), { type: 'followup' }, said, last);
    assert.equal(s.at, 'choosing');
    assert.equal(told(s), 'I made pickle.');
  }
});

test('hanging up from anywhere throws the words away', () => {
  const s = run(answer, said, heard('I made pickle'), { type: 'hangup' });
  assert.equal(s.at, 'stopped');
  assert.equal(told(s), '');
  assert.equal(step(s, { type: 'followup', question: 'Really?' }).at, 'stopped');
});

test('a live call keeps only what Dadi said; a line that fails falls back', () => {
  const live = run({ type: 'answer', live: true });
  assert.equal(live.at, 'live');
  const s = [{ type: 'turn', text: 'I planted tulsi' }, { type: 'over' }].reduce(step, live);
  assert.equal(s.at, 'choosing');
  assert.equal(told(s), 'I planted tulsi.');
  assert.equal(step(live, { type: 'over' }).at, 'done');
  assert.equal(step(live, { type: 'fallback' }).line, LINES.hello);
});

test('a follow-up that is long, not a question, or about health or money is dropped', () => {
  assert.equal(followUp('Mango or lime?'), 'Mango or lime?');
  assert.equal(followUp('How is your health?'), '');
  assert.equal(followUp('Did the pension money come?'), '');
  assert.equal(followUp('Tell me more.'), '');
  assert.equal(followUp(undefined), '');
});
