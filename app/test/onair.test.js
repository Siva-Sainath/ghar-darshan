import test from 'node:test';
import assert from 'node:assert';
import { onAirPart } from '../src/core/onair.js';

const members = [{ id: 'dadi', name: 'Dadi' }, { id: 'riya', name: 'Riya' }, { id: 'yash', name: 'Yash' }];
const stories = [{ id: 's1', by: 'riya', headline: 'Riya got the job' }];
const reply = { id: 'r1', storyId: 's1', from: 'dadi', to: 'riya', text: 'Shabash beta!', clip: 'blob:x', seconds: 3, at: 1, onAir: true };

test('an answer given on air plays in the teller’s show, in the elder’s own voice', () => {
  const part = onAirPart({ replies: [reply], stories, members, audience: ['riya'] });
  assert.strictEqual(part.headline, 'Dadi answers on air');
  assert.match(part.anchor, /Riya got the job/);
  assert.deepStrictEqual(part.voices.map(v => [v.by, v.clip]), [['dadi', 'blob:x']]);
  assert.deepStrictEqual(part.onAir, ['r1']);
});

test('it stays private: nobody else hears it, not with company in the room, not twice, not an ordinary answer', () => {
  assert.strictEqual(onAirPart({ replies: [reply], stories, members, audience: ['yash'] }), null);
  assert.strictEqual(onAirPart({ replies: [reply], stories, members, audience: ['riya', 'yash'] }), null);
  assert.strictEqual(onAirPart({ replies: [reply], stories, members, audience: ['riya'], heard: ['r1'] }), null);
  assert.strictEqual(onAirPart({ replies: [{ ...reply, onAir: undefined }], stories, members, audience: ['riya'] }), null);
});
