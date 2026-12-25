import test from 'node:test';
import assert from 'node:assert';
import welcome from '../src/data/welcome.json' with { type: 'json' };
import { listenTo, needsIn } from '../src/core/needs.js';
import { stiff } from '../src/core/plain.js';

test('people say it their own way', () => {
  for (const [said, need] of [['my eyes are weak', 'sight'], ['I can’t read small letters', 'sight'], ['I am blind', 'blind'], ['I cannot hear properly', 'hearing'],
    ['I don’t hear well these days', 'hearing'], ['that was too fast beta', 'speed'], ['I forget who is who', 'memory'], ['my hands shake', 'hands'], ['moving pictures make me dizzy', 'motion']])
    assert.ok(needsIn(said).includes(need), `${said} -> ${needsIn(said)}`);
});

test('being fine changes nothing, and nonsense is asked again', () => {
  for (const said of ['I’m fine', 'nothing', 'no problem', 'all good']) assert.strictEqual(listenTo(said).reply, 'fine', said);
  assert.strictEqual(listenTo('where is the remote').reply, 'unclear');
  assert.deepStrictEqual(needsIn('I can hear and see well'), []);
});

test('two troubles are both helped, and earlier ones are kept', () => {
  const first = listenTo('my eyes are weak');
  const then = listenTo('and it is too fast', first.settings);
  assert.deepStrictEqual([then.settings.words, then.settings.slow], ['xl', true]);
});

test('every line Tara says here sounds like a person', () => {
  const lines = [welcome.who, welcome.home, welcome.look, welcome.ask, welcome.private, welcome.fine, welcome.unclear, ...Object.values(welcome.kind), ...Object.values(welcome.replies)];
  for (const { text } of lines) assert.deepStrictEqual(stiff(text), [], text);
});
