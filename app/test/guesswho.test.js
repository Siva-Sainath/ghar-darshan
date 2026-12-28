import test from 'node:test';
import assert from 'node:assert';
import { voicesHeard, guessRound } from '../src/core/guesswho.js';
import { shortcut } from '../src/core/decide.js';
import { familyOf } from '../src/core/families.js';

const f = familyOf('raichand');

test('a round is one voice and a few faces, the speaker among them, never your own', () => {
  const voices = voicesHeard({ viewer: f.you, people: f.people, sample: true });
  assert.ok(voices.length > 10);
  for (let turn = 0; turn < 40; turn++) {
    const r = guessRound(voices, f.people, f.you, turn);
    assert.ok(r.faces.includes(r.answer));
    assert.ok(!r.faces.includes(f.you));
    assert.ok(r.faces.length >= 2 && r.faces.length <= 4);
    assert.strictEqual(new Set(r.faces).size, r.faces.length);
    assert.deepStrictEqual(guessRound(voices, f.people, f.you, turn), r);
  }
});

test('a real voice comes first, and nothing about you or private to someone else is played', () => {
  const people = [{ id: 'dadi' }, { id: 'riya' }, { id: 'yash' }];
  const daily = [{ day: 'd', from: 'dadi', clip: 'blob:1', text: 'Kheer' }, { day: 'd', from: 'yash', clip: 'blob:2', about: ['riya'] }];
  const notes = [{ id: 'n', from: 'yash', to: 'dadi', clip: 'blob:3' }];
  const v = voicesHeard({ viewer: 'riya', people, daily, notes, sample: true });
  assert.deepStrictEqual(v.map(x => x.by), ['dadi']);
  assert.deepStrictEqual(voicesHeard({ viewer: 'riya', people, sample: false }), []);
});

test('saying guess who opens the game', () => {
  assert.strictEqual(shortcut('guess who said it'), 'guess');
  assert.strictEqual(shortcut('play guess who'), 'guess');
  assert.notStrictEqual(shortcut('who said it was raining'), 'guess');
});
