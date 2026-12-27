import test from 'node:test';
import assert from 'node:assert';
import { decide, shortcut } from '../src/core/decide.js';

const members = [{ id: 'me', name: 'Arjun', find: [] }, { id: 'p1', name: 'Latha', find: [] }];

test('help names your own people, not the Raichands', () => {
  const { say } = decide({ words: 'what can you do', members, viewer: 'me', family: 'own' });
  assert.match(say, /call Latha/);
  assert.match(say, /prank on Latha/);
  assert.doesNotMatch(say, /Dadi|Rohan/);
});

test('asking to invite family opens the way in; inviting someone to lunch does not', () => {
  for (const words of ['invite my mum', 'Invite my family', 'bring my family in', 'add my dad']) assert.strictEqual(shortcut(words), 'invite', words);
  assert.notStrictEqual(shortcut('invite Dadi for lunch'), 'invite');
  assert.strictEqual(decide({ words: 'invite my mum', members, viewer: 'me', family: 'own' }).open, 'invite');
});
