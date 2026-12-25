import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import data from '../src/data/raichand.json' with { type: 'json' };
import reactions from '../src/data/reactions.json' with { type: 'json' };
import { stiff } from '../src/core/plain.js';

test('every reaction is from someone else in the family, on a real story, in a known way', () => {
  for (const r of reactions.seeded) {
    const story = data.stories.find(s => s.id === r.on);
    assert.ok(story, r.on);
    assert.ok(data.people.some(p => p.id === r.by) && r.by !== story.by, `${r.by} on ${r.on}`);
    assert.ok(reactions.kinds[r.kind], r.kind);
    if (story.show === 'tender') assert.ok(reactions.gentleOnly.includes(r.kind), `${r.kind} on a quiet story`);
    assert.deepStrictEqual(stiff(r.text), [], r.text);
    if (r.audio) assert.ok(fs.existsSync(new URL(`../public/audio/${r.audio}.mp3`, import.meta.url)), r.audio);
  }
});
