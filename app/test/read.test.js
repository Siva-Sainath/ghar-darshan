import test from 'node:test';
import assert from 'node:assert';
import { POST } from '../api/read.js';

const ask = body => POST(new Request('http://x/api/read', { method: 'POST', body: JSON.stringify(body) }));
const page = 'data:image/jpeg;base64,/9j/AAAA';

test('only a photo of a page is read', async () => {
  for (const photo of [undefined, 'hello', 'data:text/html;base64,AAAA', 'https://example.com/a.jpg']) assert.strictEqual((await ask({ photo })).status, 400);
});
test('a letter comes back in reading order, without pictures or marks, with its language and what it means', async () => {
  const real = globalThis.fetch, key = process.env.SARVAM_API_KEY, asked = [];
  process.env.SARVAM_API_KEY = 'test';
  const answers = { parse: { job_id: 'j', status: 'completed' }, results: { documents: [{ pages: [{ blocks: [
    { text: 'తర్వాత ఉప్పు వేయాలి', reading_order: 2, layout_tag: 'paragraph' }, { text: '## గోంగూర పచ్చడి', reading_order: 1, layout_tag: 'section-title' }, { text: 'a drawing of a leaf', reading_order: 3, layout_tag: 'image' }] }] }] },
    completions: { choices: [{ message: { content: '{"english":"Gongura chutney. Then add salt."}' } }] } };
  globalThis.fetch = async url => { const at = url.split('/').at(-1); asked.push(at); return Response.json(answers[at]); };
  try {
    assert.deepStrictEqual(await (await ask({ photo: page })).json(), { text: 'గోంగూర పచ్చడి\nతర్వాత ఉప్పు వేయాలి', tongue: 'te', english: 'Gongura chutney. Then add salt.' });
    assert.deepStrictEqual(asked, ['parse', 'results', 'completions']);
    answers.parse.status = 'failed';
    assert.strictEqual((await ask({ photo: page })).status, 502);
  } finally { globalThis.fetch = real; if (key === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = key; }
});
