import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam } from '../api/_sarvam.js';

// Sarvam answers with these statuses in turn; `calls` counts how often it was asked.
async function ask(statuses) {
  const was = { fetch: globalThis.fetch, key: process.env.SARVAM_API_KEY };
  let calls = 0;
  process.env.SARVAM_API_KEY = 'test';
  globalThis.fetch = async () => {
    const status = statuses[Math.min(calls++, statuses.length - 1)];
    if (status === 'drop') throw new TypeError('fetch failed');
    return { ok: status === 200, status, headers: new Headers({ 'retry-after': '0.01' }), json: async () => ({ fine: true }) };
  };
  try { return { ...await sarvam('/x', { headers: {} }), calls }; }
  finally { globalThis.fetch = was.fetch; was.key === undefined ? delete process.env.SARVAM_API_KEY : process.env.SARVAM_API_KEY = was.key; }
}

test('a fault on Sarvam’s side or a dropped connection is asked again', async () => {
  for (const first of [429, 500, 502, 503, 'drop']) {
    const out = await ask([first, 200]);
    assert.deepEqual([out.data, out.calls], [{ fine: true }, 2], String(first));
  }
});

test('a bad request or an empty wallet is not asked again, and no credits reads as resting', async () => {
  assert.equal((await ask([400])).calls, 1);
  const empty = await ask([402]);
  assert.deepEqual([empty.calls, empty.error.status, (await empty.error.json()).error], [1, 429, 'resting']);
});

test('it gives up after three goes', async () => {
  const out = await ask([503]);
  assert.deepEqual([out.calls, out.error.status], [3, 502]);
});
