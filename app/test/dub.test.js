import test from 'node:test';
import assert from 'node:assert/strict';
import { dubCost, finishDub, startDub } from '../scripts/dub.mjs';

const json = (data, status = 200, message) => new Response(JSON.stringify({ data, message }), { status });
const file = (target_language, export_type, status = 'completed') => ({ target_language, export_type, status, ...(status === 'completed' && { download_url: `https://files/${target_language}.${export_type}` }) });

test('dubbing costs ₹40 a minute in each language', () => assert.equal(dubCost(90, 2), 120));

test('the video goes to storage without the key, and only then is the job started', async () => {
  const calls = [];
  const fetch = async (url, o) => {
    calls.push([url, o]);
    return url.endsWith('/jobs') ? json({ job_id: 'j1', upload_url: 'https://storage/put' }) : url.startsWith('https://storage') ? new Response('') : json({ status: 'queued' });
  };
  assert.equal(await startDub({ key: 'k', bytes: Buffer.from('x'), name: 'demo.mp4', to: ['hi-IN', 'ta-IN'], fetch }), 'j1');
  assert.deepEqual(calls.map(c => c[0]), ['https://api.sarvam.ai/dubbing/jobs', 'https://storage/put', 'https://api.sarvam.ai/dubbing/jobs/j1/start']);
  assert.ok(!JSON.stringify(calls[1][1].headers).includes('api-subscription-key'));
  assert.deepEqual(JSON.parse(calls[0][1].body).target_langs, ['hi-IN', 'ta-IN']);
});

test('a refused upload never starts the job', async () => {
  const urls = [];
  const fetch = async url => { urls.push(url); return url.endsWith('/jobs') ? json({ job_id: 'j1', upload_url: 'https://storage/put' }) : new Response('', { status: 403 }); };
  await assert.rejects(startDub({ key: 'k', bytes: Buffer.from('x'), name: 'demo.mp4', to: ['hi-IN'], fetch }), /refused/);
  assert.ok(!urls.some(u => u.endsWith('/start')));
});

test('it waits for the files as well as the dub', async () => {
  // Hindi can be ready while Tamil is not listed yet.
  const live = [{ status: 'in_progress', progress: 40 }, { status: 'completed', progress: 98 }];
  const out = [{ exports: [] }, { exports: [file('hi-IN', 'video', 'in_progress'), file('hi-IN', 'srt')] }, { exports: [file('hi-IN', 'video'), file('hi-IN', 'srt')] }, { exports: ['hi-IN', 'ta-IN'].flatMap(l => [file(l, 'video'), file(l, 'srt')]) }];
  const fetch = async url => json(url.includes('live-status') ? live.shift() : out.shift());
  const files = await finishDub({ key: 'k', job: 'j1', languages: 2, fetch, wait: async () => {} });
  assert.deepEqual(files.map(f => f.kind), ['video', 'srt', 'video', 'srt']);
});

test('a failed job gives Sarvam’s reason, and part of one still gives its files', async () => {
  await assert.rejects(finishDub({ key: 'k', job: 'j', wait: async () => {}, fetch: async () => json({ status: 'failed', error_message: 'No speech found' }) }), /No speech found/);
  const files = await finishDub({ key: 'k', job: 'j', wait: async () => {}, fetch: async url => json(url.includes('live-status') ? { status: 'partial_failure' } : { exports: [file('hi-IN', 'video'), file('ta-IN', 'video', 'failed')] }) });
  assert.deepEqual(files.map(f => f.language), ['hi-IN']);
});
