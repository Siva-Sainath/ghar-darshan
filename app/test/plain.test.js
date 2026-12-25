import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import { stiff } from '../src/core/plain.js';

test('the line that nobody understood is caught', () => {
  assert.ok(stiff('Rohan has booked it. He is home on Sunday, and he asks for no fuss.').length);
});

test('every spoken line sounds like a person', () => {
  const lines = [...data.stories, ...data.tapes].flatMap(s => [s.headline, s.anchor, s.sidekick]).filter(Boolean);
  for (const line of lines) assert.deepStrictEqual(stiff(line), [], line);
});
