import test from 'node:test';
import assert from 'node:assert/strict';
import { newsOf } from '../api/_write.js';
import { POST } from '../api/write.js';
import { sarvam } from './raichand-server.js';

test('a message is understood, then told, and the refusals stop there', async () => {
  const told = await newsOf(sarvam(), { sender: 'Rahul', text: 'I made dal' });
  assert.deepEqual(told, { means: 'I made dal', news: true, sensitive: false, headline: 'News at home', anchor: 'I made dal', ask: 'Call and ask.' });
  assert.deepEqual(await newsOf(sarvam({ unkind: true }), { sender: 'Rahul', text: 'x y z' }), { refused: 'abuse' });
  assert.deepEqual(await newsOf(sarvam({ famous: 'A Star' }), { sender: 'Rahul', text: 'x y z' }), { refused: 'public' });
  assert.deepEqual(await newsOf(sarvam({ news: false }), { sender: 'Rahul', text: 'x y z' }), { means: 'x y z', news: false, sensitive: false });
  assert.equal(await newsOf(async () => null, { sender: 'Rahul', text: 'x y z' }), null);
});

test('api/write answers 502 when Sarvam cannot be reached', async () => {
  const res = await POST(new Request('https://ghar.example/api/write', { method: 'POST', body: JSON.stringify({ sender: 'Rahul', text: 'I made dal today' }) }));
  assert.deepEqual([res.status, await res.json()], [502, { error: 'not understood' }]);
});
