import test from 'node:test';
import assert from 'node:assert';
import { POST } from '../api/own.js';
import { POST as phrase } from '../api/phrase.js';
import { needsOwn } from '../src/voice/own.js';
import { questionFor, setFor } from '../src/core/questions.js';
import { makePrank } from '../src/core/share.js';

const ask = body => POST(new Request('http://x/api/own', { method: 'POST', body: JSON.stringify(body) }));
const good = { clip: 'data:audio/wav;base64,UklGRg==', text: 'ఈరోజు ఆవకాయ పెట్టాను', to: 'en', agreed: true };

test('no voice is ever copied without a yes', async () => {
  for (const agreed of [undefined, false, 'yes', 1]) assert.strictEqual((await ask({ ...good, agreed })).status, 403);
  assert.ok(!needsOwn({ clip: 'x', words: good.text }, 'en'));
  assert.ok(needsOwn({ clip: 'x', own: true, words: good.text }, 'en'));
  assert.ok(!needsOwn({ clip: 'x', own: true, words: 'I made pickle' }, 'en'));
});
test('only a short recording with its words, in a language we have', async () => {
  for (const bad of [{ clip: 'data:text/html;base64,AAAA' }, { text: '' }, { to: 'fr' }, { text: 'x'.repeat(700) }]) assert.strictEqual((await ask({ ...good, ...bad })).status, 400);
  assert.strictEqual((await phrase(new Request('http://x', { method: 'POST', body: JSON.stringify({ text: 'hi', to: 'en' }) }))).status, 400);
});
test('a line for your grandmother is not asked for in the style that keeps English words', async () => {
  const real = globalThis.fetch, key = process.env.SARVAM_API_KEY, modes = [];
  process.env.SARVAM_API_KEY = 'test';
  globalThis.fetch = async (_, { body }) => { modes.push(JSON.parse(body).mode); return Response.json({ translated_text: 'x' }); };
  try {
    for (const formal of [false, true]) assert.strictEqual((await phrase(new Request('http://x', { method: 'POST', body: JSON.stringify({ text: 'I miss your cooking', to: 'kn', formal }) }))).status, 200);
    assert.deepStrictEqual(modes, ['classic-colloquial', 'classic-colloquial', 'formal']);
  } finally { globalThis.fetch = real; if (key === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = key; }
});
test('words that came back untranslated, or with something added, are never spoken', async () => {
  const real = globalThis.fetch, key = process.env.SARVAM_API_KEY, asked = [];
  process.env.SARVAM_API_KEY = 'test';
  let said = 'Eeroju avakaya pettanu nanna', wrong = false;
  globalThis.fetch = async url => { asked.push(url.split('/').at(-1)); return Response.json(url.endsWith('clone') ? { audio_b64: 'AAAA' } : { choices: [{ message: { content: JSON.stringify({ said, wrong }) } }] }); };
  try {
    assert.strictEqual((await ask(good)).status, 502);
    said = 'I made avakaya today and I won a prize.'; wrong = true;
    assert.strictEqual((await ask(good)).status, 502);
    assert.ok(!asked.includes('clone'));
    said = 'I made avakaya today.'; wrong = false;
    assert.deepStrictEqual(await (await ask(good)).json(), { text: said, audio: 'AAAA' });
  } finally { globalThis.fetch = real; if (key === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = key; }
});
test('a question fits who it is for, and "Another one" always moves on', () => {
  assert.deepStrictEqual(['grandmother', 'father', 'cousin', undefined].map(setFor), ['elder', 'parent', 'close', 'close']);
  const at = skip => questionFor({ short: 'grandmother', person: 'dadi', day: 20000, skip });
  assert.strictEqual(new Set([0, 1, 2, 3, 4].map(at)).size, 5);
});
test('the railway prank always has its Hindi, even with no server', () => {
  const plain = makePrank({ id: 'p', from: 'a', to: 'b', kind: 'station', words: 'Bring back my charger' });
  assert.match(plain.hindi, /^यात्रीगण कृपया ध्यान दें/);
  // Without a translation the board and the reveal still say the same thing.
  assert.match(plain.words, /laddoo/);
  assert.strictEqual(makePrank({ id: 'p', from: 'a', to: 'b', kind: 'station', words: 'Bring back my charger', hindi: 'मेरा चार्जर लौटा दीजिए।' }).words, 'Bring back my charger');
});
