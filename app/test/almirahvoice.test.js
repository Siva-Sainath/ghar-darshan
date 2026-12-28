import test from 'node:test';
import assert from 'node:assert';
import { voicesFor, askedAbout } from '../src/core/almirahvoice.js';
import { almirahFor } from '../src/core/almirah.js';
import { familyOf } from '../src/core/families.js';

test('a story told about a thing stays with it, in the teller’s voice, for whoever may hear it', () => {
  const notes = [
    { id: 'a', from: 'dadi', to: 'all', room: 'almirah', about: 'sari', clip: 'blob:1', at: 2 },
    { id: 'b', from: 'dadi', to: 'all', room: 'almirah', about: 'tin', clip: 'blob:2', at: 1 },
    { id: 'c', from: 'riya', to: 'dadi', room: 'almirah', about: 'sari', ask: true, text: 'Will you tell it?', at: 3 },
    { id: 'd', from: 'dadi', to: 'yash', room: 'almirah', about: 'sari', clip: 'blob:3', at: 4 },
  ];
  assert.deepStrictEqual(voicesFor(notes, 'sari', 'riya').map(n => n.id), ['a']);
  assert.deepStrictEqual(voicesFor(notes, 'sari', 'yash').map(n => n.id), ['a', 'd']);
  assert.ok(askedAbout(notes, 'sari', 'riya', 'dadi'));
  assert.ok(!askedAbout(notes, 'tin', 'riya', 'dadi'));
});

test('every thing knows who keeps it, even when that is the one looking, and still never asks yourself', () => {
  const f = familyOf('raichand');
  for (const viewer of f.people.map(p => p.id)) for (const t of almirahFor(f, viewer).shelves.flat()) {
    assert.ok(t.keeper, t.id);
    assert.notStrictEqual(t.ask, viewer, t.id);
  }
});
