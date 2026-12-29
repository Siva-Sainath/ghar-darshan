import test from 'node:test';
import assert from 'node:assert/strict';
import { radioKey, radioAnswer } from '../src/core/radiowords.js';

const members = [{ id: 'rahul', name: 'Rahul' }, { id: 'dadi', name: 'Dadi' }];

test('short commands work the radio keys, in a few languages', () => {
  for (const [words, key] of [['Next.', 'next'], ['say it again', 'again'], ['रुको', 'stop'], ['Play the news, please', 'news'], ['my messages', 'you'], ['close', 'close']])
    assert.equal(radioKey(words), key, words);
});

test('something to tell the family is never taken as a command', () => {
  for (const words of ['I will stop by on Sunday', 'The news is that I passed my exam', 'Next week we come home', 'Play with the dog for me'])
    assert.equal(radioKey(words), null, words);
});

test('who should hear it can be answered aloud, and anything unclear chooses nobody', () => {
  assert.deepEqual(radioAnswer('Everyone!', members, 'rahul'), { mode: 'all' });
  assert.deepEqual(radioAnswer('only Dadi', members, 'rahul'), { mode: 'one', person: 'dadi' });
  assert.deepEqual(radioAnswer('keep it with me', members, 'rahul'), { mode: 'keep' });
  assert.equal(radioAnswer('send it', members, 'rahul'), 'send');
  assert.equal(radioAnswer('don’t send it', members, 'rahul'), 'cancel');
  assert.equal(radioAnswer('I don’t know, everyone was out', members, 'rahul'), null);
  assert.equal(radioAnswer('Rahul', members, 'rahul'), null);
});

test('the radio is a grandparent\u2019s: their own, or the first one in the home, or nobody\u2019s', async () => {
  const { radioOwner } = await import('../src/core/radiowords.js');
  const home = [{ id: 'rahul', role: 'elder son' }, { id: 'dadi', role: 'grandmother' }, { id: 'nana', role: 'grandfather' }];
  assert.equal(radioOwner(home, 'rahul').id, 'dadi');
  assert.equal(radioOwner(home, 'nana').id, 'nana');
  assert.equal(radioOwner([home[0]], 'rahul'), null);
  assert.equal(radioOwner([{ id: 'me', gen: 2 }, { id: 'p1', gen: 0 }], 'me', true).id, 'p1');
});
