import test from 'node:test';
import assert from 'node:assert';
import { problemsOf, waitingForHelp, asksForHelpCorner } from '../src/core/helpcorner.js';

const notes = [
  { id: 'p1', at: 1, from: 'poo', to: 'all', room: 'help', text: 'My hostel heater keeps tripping the fuse' },
  { id: 'o1', at: 2, from: 'yash', to: 'all', room: 'help', about: 'p1', text: 'Check if it is above 1500 watts. Call me.' },
  { id: 'p2', at: 3, from: 'dadi', to: 'all', room: 'help', text: 'I can’t find the video call button' },
  { id: 'd2', at: 4, from: 'dadi', to: 'all', room: 'help-done', about: 'p2', text: 'Sorted' },
  { id: 'p3', at: 5, from: 'rahul', to: 'anjali', room: 'help', text: 'Only for Anjali' },
  { id: 'n1', at: 6, from: 'krish', to: 'all', room: 'chai', text: 'Not a problem, a note' },
];

test('problems are listed with their offers, open ones first, and only for those they were sent to', () => {
  const seen = problemsOf(notes, 'krish');
  assert.deepStrictEqual(seen.map(p => p.id), ['p1', 'p2']);
  assert.deepStrictEqual(seen[0].offers.map(o => o.id), ['o1']);
  assert.strictEqual(seen[1].sorted, true);
  assert.ok(problemsOf(notes, 'anjali').some(p => p.id === 'p3'));
});

test('someone else marking a problem sorted does not count', () => {
  const more = [...notes, { id: 'd1', at: 7, from: 'yash', to: 'all', room: 'help-done', about: 'p1' }];
  assert.strictEqual(problemsOf(more, 'krish').find(p => p.id === 'p1').sorted, false);
});

test('waiting for help leaves out your own, the sorted, and the ones you already answered', () => {
  assert.deepStrictEqual(waitingForHelp(notes, 'krish').map(p => p.id), ['p1']);
  assert.deepStrictEqual(waitingForHelp(notes, 'yash').map(p => p.id), []);
  assert.deepStrictEqual(waitingForHelp(notes, 'poo').map(p => p.id), []);
});

test('asking for the help corner in plain words', () => {
  for (const t of ['I need help with my laptop', 'open the help corner', 'can someone help me', 'I have a problem', 'I’m stuck with my visa form'.replace('’', "'")]) assert.ok(asksForHelpCorner(t), t);
  for (const t of ['Dadi made kheer', 'give me a hint', 'help']) assert.ok(!asksForHelpCorner(t), t);
});

test('saying you need a hand opens the help corner', async () => {
  const { shortcut } = await import('../src/core/decide.js');
  assert.strictEqual(shortcut('I need help with my laptop'), 'helpcorner');
  assert.strictEqual(shortcut('help me'), 'help');
});
