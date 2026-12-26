import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CALLS } from '../src/core/calls.js';
import { step, ringing } from '../src/core/poocall.js';
import audio from '../src/data/callaudio.json' with { type: 'json' };

test('every caller answers in their own lines, turn by turn', () => {
  for (const { id, lines } of CALLS) {
    let s = step(ringing(lines), { type: 'answer' });
    assert.equal(s.line, lines.hello, id);
    for (const e of [{ type: 'said' }, { type: 'heard', text: 'All fine here' }, { type: 'followup' }]) s = step(s, e);
    assert.equal(s.line, lines.more, id);
    for (const e of [{ type: 'said' }, { type: 'heard', text: 'Very cold' }]) s = step(s, e);
    assert.equal(s.line, lines.who, id);
    assert.equal(step(s, { type: 'choose', to: 'all' }).line, lines.bye, id);
  }
});

test('every fixed line is recorded, so a call starts at once and costs nothing', () => {
  for (const c of CALLS) for (const text of Object.values(c.lines)) assert.ok(existsSync(new URL(`../public/audio/${audio[text]}.mp3`, import.meta.url)), text);
});

test('the judge, who is Rahul, is rung by Yash and Krish', () => {
  assert.deepEqual(CALLS.filter(c => c.to === 'rahul').map(c => c.from), ['yash', 'krish']);
});
