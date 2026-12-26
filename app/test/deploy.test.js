import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { POST, GET } from '../api/agent.js';

const app = new URL('../', import.meta.url);

test('the free plan runs twelve functions, and refuses the whole deploy at thirteen', () => {
  const functions = readdirSync(new URL('api/', app), { recursive: true }).filter(f => /\.[cm]?[jt]s$/.test(f) && !/(^|\/)[_.]/.test(f));
  assert.ok(functions.length <= 12, `${functions.length} functions: ${functions.join(', ')}`);
});

test('/api/news is answered by the function vercel.json sends it to', async () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('vercel.json', app)));
  const { destination } = rewrites.find(r => r.source === '/api/news');
  assert.ok(existsSync(new URL(`${destination.split('?')[0].slice(1)}.js`, app)));
  const said = async (handler, path, init) => (await handler(new Request(`https://ghar.example${path}`, init))).status;
  // The assistants' address has no GET. The plain API does, and gets as far as looking for the database.
  assert.equal(await said(GET, '/api/agent?key=x'), 405);
  for (const path of ['/api/news', destination]) assert.notEqual(await said(GET, path), 405, path);
  assert.equal(await said(POST, '/api/agent', { method: 'POST', headers: { origin: 'https://elsewhere.example' }, body: '{}' }), 403);
});
