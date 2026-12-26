// Yash testing his microphone is not an exam result: it has a programme of its own.
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import data from '../src/data/raichand.json' with { type: 'json' };
import { programmeFor } from '../src/core/programmes.js';
import { POSE_FOR } from '../src/core/stage.js';
import { VOICE_FOR } from '../src/core/director.js';

test('the voice note has its own programme, pose, voice and sound', () => {
  const { show } = data.stories.find(s => s.id === 'voicenote');
  assert.notStrictEqual(show, 'topper');
  assert.strictEqual(programmeFor(show)?.name, 'TESTING, TESTING');
  assert.ok(POSE_FOR[show] && VOICE_FOR[show]);
  assert.match(readFileSync(new URL('../src/voice/sounds.js', import.meta.url), 'utf8'), new RegExp(`\\b${show}: \\(\\) =>`));
});
