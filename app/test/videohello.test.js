import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GET, POST } from '../api/own.js';
import { videoSeconds, withLength } from '../api/_video.js';
import { asksForVideo, helloCost } from '../src/core/videohello.js';
import { decide, shortcut, SCREENS } from '../src/core/decide.js';
import data from '../src/data/raichand.json' with { type: 'json' };

const film = name => readFileSync(new URL(`./videos/${name}`, import.meta.url));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1.1, `${a} is not about ${b}`);

test('how long a video is comes from its own bytes, whole, in pieces or as WebM', () => {
  near(videoSeconds(film('plain.mp4')), 4); near(videoSeconds(film('pieces.mp4')), 5); near(videoSeconds(film('live.webm')), 6); near(videoSeconds(film('long.mp4')), 40);
  for (const bad of [Buffer.from('not a video at all'), Buffer.alloc(0), film('plain.mp4').subarray(0, 40)]) assert.equal(videoSeconds(bad), null);
});

// Tried with the real Sarvam on 29 Dec: without this it answers "Video duration (0.0s) is below minimum".
test('a WebM from the browser is told how long it is, once, and other videos are left alone', () => {
  const out = withLength(film('live.webm'), 6), at = out.indexOf(Buffer.from([0x44, 0x89, 0x88]));
  assert.ok(at > 0); assert.equal(out.readDoubleBE(at + 3), 6000);
  near(videoSeconds(out), 6);
  assert.deepEqual(withLength(out, 6), out);
  // A file with an index names its facts there first. That must not be mistaken for them.
  const facts = film('live.webm').indexOf(Buffer.from([0x15, 0x49, 0xa9, 0x66])), index = Buffer.from([0x11, 0x4d, 0x9b, 0x74, 0x8a, 0x4d, 0xbb, 0x87, 0x53, 0xab, 0x84, 0x15, 0x49, 0xa9, 0x66]);
  const whole = Buffer.concat([film('live.webm').subarray(0, facts), index, film('live.webm').subarray(facts)]);
  near(videoSeconds(withLength(whole, 6)), 6); assert.ok(withLength(whole, 6).includes(index));
  assert.deepEqual(withLength(film('pieces.mp4'), 5), film('pieces.mp4'));
});

// Sarvam, played by a few fixed answers.
async function withSarvam(answers, run) {
  const real = globalThis.fetch, key = process.env.SARVAM_API_KEY, calls = [];
  process.env.SARVAM_API_KEY = 'test-key';
  globalThis.fetch = async (url, init = {}) => { calls.push({ url: String(url), init }); const a = answers.find(([part]) => String(url).includes(part)); return a ? Response.json(a[1], { status: a[2] ?? 200 }) : new Response('', { status: 201 }); };
  try { return await run(calls); } finally { globalThis.fetch = real; if (key === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = key; }
}
const send = (body, { to = 'hi', agreed = 1, type = 'video/mp4' } = {}) => POST(new Request(`http://x/api/own?as=dub&to=${to}&agreed=${agreed}`, { method: 'POST', headers: { 'content-type': type }, body }));
const JOBS = [['/start', { data: { status: 'queued' } }], ['/dubbing/jobs', { data: { job_id: 'job-1234', upload_url: 'https://store.example/put' } }]];

test('a video goes to Sarvam in their language and the sender’s own voice, and the key never goes to the storage', () => withSarvam(JOBS, async calls => {
  const res = await send(film('live.webm'), { to: 'od', type: 'video/webm;codecs=vp8,opus' });
  assert.deepEqual([res.status, await res.json()], [200, { job: 'job-1234' }]);
  assert.deepEqual(calls.map(c => c.url), ['https://api.sarvam.ai/dubbing/jobs', 'https://store.example/put', 'https://api.sarvam.ai/dubbing/jobs/job-1234/start']);
  const asked = JSON.parse(calls[0].init.body);
  assert.deepEqual([asked.target_langs, asked.voice_cloning, asked.export_options, asked.editor_flow], [['or-IN'], true, ['video'], undefined]);
  assert.ok(!JSON.stringify(calls[1].init.headers).includes('test-key'));
  assert.ok(calls[1].init.body.includes(Buffer.from([0x44, 0x89, 0x88])), 'sent without its length');
}));

test('no yes, a long one, not a video or no such language: refused before anything is spent', () => withSarvam(JOBS, async calls => {
  assert.equal((await send(film('plain.mp4'), { agreed: 0 })).status, 403);
  assert.equal((await send(film('long.mp4'))).status, 413);
  assert.equal((await send(Buffer.alloc(4_300_000))).status, 413);
  assert.equal((await send(Buffer.from('hello'))).status, 400);
  assert.equal((await send(film('plain.mp4'), { to: 'constructor' })).status, 400);
  assert.equal((await send(film('plain.mp4'), { type: 'text/html' })).status, 400);
  assert.equal(calls.length, 0);
  near(helloCost(20), 13.3);
}));

test('a refused upload never starts the job', () => withSarvam([...JOBS, ['store.example', {}, 403]], async calls => {
  assert.equal((await send(film('plain.mp4'))).status, 502);
  assert.ok(!calls.some(c => c.url.endsWith('/start')));
}));

test('it is ready only when the file is, and a failure is said', async () => {
  const state = answers => withSarvam(answers, async () => (await GET(new Request('http://x/api/own?as=dub&job=job-1234'))).json());
  const files = (...exports) => ['/export-status', { data: { exports } }];
  assert.deepEqual(await state([['/live-status', { data: { status: 'in_progress', progress: 40, current_step_label: 'Translating' } }]]), { state: 'working', progress: 40, step: 'Translating' });
  assert.equal((await state([files(), ['/live-status', { data: { status: 'completed', progress: 98 } }]])).state, 'working');
  assert.equal((await state([files({ export_type: 'video', status: 'completed', download_url: 'https://f/x.mp4' }), ['/live-status', { data: { status: 'completed' } }]])).url, 'https://f/x.mp4');
  assert.equal((await state([files({ export_type: 'video', status: 'failed' }), ['/live-status', { data: { status: 'completed' } }]])).state, 'failed');
  assert.equal((await state([['/live-status', { data: { status: 'failed' } }]])).state, 'failed');
  assert.equal((await GET(new Request('http://x/api/own?as=dub&job=../../v1'))).status, 400);
});

test('asked for by voice, and news about a video stays news', () => {
  for (const t of ['send Dadi a video', 'video hello', 'record a video message for my mother', 'Send a video to Dadi.']) { assert.ok(asksForVideo(t), t); assert.equal(shortcut(t), 'video', t); }
  for (const t of ['Papa sent a video', 'we made a video of the wedding', 'send a picture']) assert.notEqual(shortcut(t), 'video', t);
  const out = decide({ words: 'send Dadi a video', members: data.people, viewer: 'rahul' });
  assert.deepEqual([out.open, out.params.to], ['video', 'dadi']);
  assert.ok(SCREENS.includes('video'));
});

// On 29 Dec every "is it ready?" was refused on the live site: a browser sends no Origin with a GET from its own page.
test('online, a page may ask how its own video is getting on, and another site may not', () => withSarvam([['/live-status', { data: { status: 'in_progress', progress: 5 } }]], async () => {
  const was = process.env.VERCEL;
  process.env.VERCEL = '1';
  const ask = headers => GET(new Request('https://ghar.example/api/own?as=dub&job=job-1234', { headers: { host: 'ghar.example', 'x-real-ip': '9.9.9.9', ...headers } }));
  try {
    assert.equal((await ask({ 'sec-fetch-site': 'same-origin' })).status, 200);
    assert.equal((await ask({ referer: 'https://ghar.example/' })).status, 200, 'an older Safari says only where it came from');
    for (const other of [{}, { 'sec-fetch-site': 'cross-site' }, { referer: 'https://evil.example/' }, { origin: 'https://evil.example', 'sec-fetch-site': 'same-origin' }]) assert.equal((await ask(other)).status, 403);
    const post = new Request('https://ghar.example/api/own', { method: 'POST', headers: { host: 'ghar.example', 'sec-fetch-site': 'same-origin' }, body: '{}' });
    assert.equal((await POST(post)).status, 403, 'a POST must still say its origin');
  } finally { if (was === undefined) delete process.env.VERCEL; else process.env.VERCEL = was; }
}));
