import test from 'node:test';
import assert from 'node:assert/strict';
import { GET, settings, callCost } from '../api/call.js';

const env = { SARVAM_VOICE_KEY: 'k', SARVAM_ORG_ID: 'o', SARVAM_WORKSPACE_ID: 'w', SARVAM_APP_ID: 'a', SARVAM_APP_VERSION: '2', SARVAM_CALL_MINUTES: '2' };
const ask = (query = '') => GET(new Request(`http://home.test/api/call${query}`));

test('without its settings the screen is told there is no live line', async () => {
  assert.equal(settings({}), null);
  assert.deepEqual(await (await ask()).json(), { live: false });
  assert.equal((await ask('?p=anything')).status, 503);
});

test('the live line stays shut unless the longest call is said, and is short', () => {
  assert.equal(settings({ ...env, SARVAM_CALL_MINUTES: undefined }), null);
  assert.equal(settings({ ...env, SARVAM_CALL_MINUTES: '60' }), null);
  assert.equal(callCost(2), 7);
});

test('the key stays on the server, and only our own agent can be reached', async () => {
  Object.assign(process.env, env);
  const real = globalThis.fetch;
  let called;
  globalThis.fetch = async (url, init) => { called = { url, key: init.headers['X-API-Key'] }; return new Response('{"url":"wss://x","reference_id":"r"}'); };
  try {
    const info = await (await ask()).json();
    assert.equal(info.live, true);
    assert.ok(!JSON.stringify(info).includes('"k"'));
    const out = await (await ask('?p=orgs/evil/apps/other/url')).json();
    assert.equal(out.reference_id, 'r');
    assert.equal(called.url, 'https://apps.sarvam.ai/api/app-runtime/orgs/o/workspaces/w/apps/a/url?interaction_type=call&version=2');
    assert.equal(called.key, 'k');
  } finally {
    globalThis.fetch = real;
    for (const name of Object.keys(env)) delete process.env[name];
  }
});
