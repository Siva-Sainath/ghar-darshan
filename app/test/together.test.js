import test from 'node:test';
import assert from 'node:assert';
import { TELL, MISS, findTell, findMiss, isPrivate, compose, choicesFor, sundayTimes } from '../src/core/together.js';
import { clockWords } from '../src/core/callwindow.js';
import { familyOf } from '../src/core/families.js';
import { decide, shortcut } from '../src/core/decide.js';

const f = familyOf('raichand');
const home = { members: f.people, viewer: 'rahul', cooks: f.cooks, advisers: f.advisers };

test('every item to tell or miss can be made, with a reason and a source', () => {
  for (const [kind, list] of [['tell', TELL], ['miss', MISS]]) for (const item of list) {
    const c = compose(kind, item.id);
    assert.ok(c.title && c.room, item.id);
    assert.ok(c.why?.url.startsWith('https://'), item.id);
    assert.ok(!/proven/i.test(c.why.line + (c.about ?? '')), item.id);
    if (!c.open && !c.diya) assert.ok(c.line && c.button && c.to, item.id);
  }
});

test('private things are known on the device and are never sent off to be understood', () => {
  for (const words of ['today was hard', 'I miss you', 'I’m so sorry', 'I am not feeling well', 'I need some advice']) {
    const id = findTell(words);
    assert.ok(id && isPrivate(id), words);
    assert.strictEqual(shortcut(words), 'private', words);
    const plan = decide({ words, answer: { action: 'share', sure: .99 }, ...home });
    assert.strictEqual(plan.open, 'compose', words);
  }
  for (const id of ['bad-day', 'miss-you', 'sorry', 'need-advice', 'unwell']) {
    const c = compose('tell', id);
    assert.ok(c.private && c.to === 'one', id);
  }
});

test('words find the thing missed', () => {
  assert.strictEqual(findMiss('I miss Maa’s food'), 'maa-food');
  assert.strictEqual(findMiss('I miss evening chai'), 'chai');
  assert.strictEqual(findMiss('I miss slow Sundays'), 'sundays');
  const plan = decide({ words: 'I miss eating together', answer: { action: 'miss', sure: .9 }, ...home });
  assert.deepStrictEqual([plan.open, plan.params.id], ['compose', 'eating']);
  assert.strictEqual(decide({ words: 'what do you miss', answer: null, ...home }).open, 'miss');
  // Missing a person is a message to them.
  const dadi = decide({ words: 'I miss Dadi', answer: null, ...home });
  assert.deepStrictEqual([dadi.params.id, dadi.params.person], ['miss-you', 'dadi']);
});

test('elders are offered for things meant for a parent, and never yourself', () => {
  assert.deepStrictEqual(choicesFor('parent', f.people, 'rahul').map(p => p.id), ['dadi', 'yash', 'nandini']);
  assert.ok(choicesFor('one', f.people, 'rahul').every(p => p.id !== 'rahul'));
});

test('a Sunday time is daytime in both places', () => {
  const times = sundayTimes(0, 330, clockWords);
  assert.deepStrictEqual(times[0], { here: '9:00 am', there: '2:30 pm' });
  assert.strictEqual(times.at(-1).there, '8:30 pm');
});
