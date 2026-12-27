// Living together in one shared home. What is kept from whom comes first in each part.
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeApi } from '../api/home.js';
import { fakeRedis } from './fake-redis.js';
import { ROOM_IDS, check, homePeople } from '../src/core/homelog.js';
import { ROOMS } from '../src/iso/rooms.js';

const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
const DAY = 86400_000;
async function home(start = Date.parse('2026-12-27T10:00:00+05:30')) {
  let now = start;
  const redis = fakeRedis(() => now), handle = homeApi({ env: ENV, send: redis.fetch, now: () => now });
  const call = async body => { const res = await handle(new Request('https://ghar.example/api/home', { method: 'POST', body: JSON.stringify(body) })); return { status: res.status, ...(await res.json()) }; };
  const { keys, door } = await call({ op: 'open', family: 'raichand', as: 'rahul' });
  const ask = (who, more = {}) => call({ op: 'since', key: keys[who], after: 0, who: true, ...more });
  const add = (who, thing) => call({ op: 'add', key: keys[who], thing });
  const id = door.split('.')[1];
  return { redis, call, keys, door, id, ask, add, wait: ms => { now += ms; }, ends: () => redis.ends.get(`home:${id}`) };
}

// ---- see each other
test('the rooms a phone may name are the rooms the house has', () => assert.deepEqual([...ROOM_IDS].sort(), Object.keys(ROOMS).sort()));

test('who is at home is told only to members who ask, and only known rooms are believed', async () => {
  const { ask, call, keys, door, redis } = await home();
  assert.equal((await ask('rahul', { room: 'living' })).here, undefined);
  assert.deepEqual((await ask('dadi', { room: 'kitchen' })).here, { rahul: 'living' });
  assert.deepEqual((await ask('rahul')).here, { dadi: 'kitchen' });
  for (const room of ['attic', '__proto__', 'living|9999999999999', 7, { a: 1 }]) assert.equal((await ask('yash', { room })).status, 200);
  assert.ok(!('yash' in (await ask('rahul')).here));
  assert.equal((await call({ op: 'since', key: keys.rahul, after: 0 })).here, undefined);
  assert.equal((await call({ op: 'since', key: door, after: 0, who: true, room: 'living' })).status, 403);
  assert.ok(!JSON.stringify([...redis.data]).includes('last'));
});

test('a room is believed for 20 seconds, and presence never makes a home last longer', async () => {
  const { ask, wait, ends, redis, id } = await home();
  const till = ends();
  await ask('dadi', { room: 'chai' });
  assert.equal(ends(), till);
  wait(19_000);
  assert.deepEqual((await ask('rahul', { room: 'living' })).here, { dadi: 'chai' });
  wait(2_000);
  assert.equal((await ask('rahul')).here, undefined);
  assert.equal(ends(), till);
  wait(14 * DAY);
  assert.equal((await ask('rahul')).status, 410);
  assert.equal(redis.data.has(`home:${id}:here`) && redis.ends.get(`home:${id}:here`) > till + 20_000, false);
});

test('a wave is for one person, is handed to them once, and is never kept as news', async () => {
  const { ask, add, wait } = await home();
  const wave = (to, n = 1) => ({ id: `w${n}`, kind: 'wave', to, body: { id: `w${n}` } });
  assert.deepEqual(await add('rahul', wave('dadi')), { status: 200, ok: true });
  assert.equal((await ask('yash')).waves, undefined);
  assert.deepEqual((await ask('dadi')).waves, ['rahul']);
  const again = await ask('dadi');
  assert.equal(again.waves, undefined);
  assert.deepEqual([again.next, again.things], [0, []]);
  // Ten seconds between one person's waves, whoever they are to.
  assert.equal((await add('rahul', wave('yash', 2))).status, 429);
  assert.equal((await add('dadi', wave('rahul', 3))).status, 200);
  wait(10_001);
  assert.equal((await add('rahul', wave('yash', 4))).status, 200);
  // One that nobody comes for is gone after a minute.
  wait(61_000);
  assert.equal((await ask('yash')).waves, undefined);
});

test('a wave to everyone, to yourself, to a stranger or with anything in it is refused', () => {
  const people = homePeople({ family: 'raichand' }), wave = more => check({ id: 'w', kind: 'wave', by: 'rahul', body: { id: 'w' }, ...more }, people);
  assert.equal(wave({ to: 'dadi' }).ok, true);
  for (const bad of [{}, { to: 'all' }, { to: 'rahul' }, { to: 'nobody' }, { to: 'dadi', body: { id: 'w', text: 'Rohan is here' } }]) assert.equal(wave(bad).ok, false, JSON.stringify(bad));
});

// ---- answer each other
const story = (id, words, about = []) => ({ id, kind: 'story', body: { id: `m-${id}`, source: words, headline: words, anchor: words, people: about, unsure: [], sensitive: false } });
const reply = (to, storyId, text) => ({ id: `re:${storyId}:${to}`, kind: 'reply', to, body: { id: `re:${storyId}:${to}`, storyId, text } });
const got = async (ask, who) => (await ask(who)).things.filter(t => t.kind === 'reply').map(t => t.body.text);

test('an answer reaches only the teller, and never the one it is about', async () => {
  const { ask, add, call, door } = await home();
  await add('rahul', story('s1', 'I finished my first marathon today.'));
  assert.equal((await add('dadi', reply('rahul', 'm-s1', 'Yash would have been so proud, I will tell him.'))).status, 200);
  assert.deepEqual(await got(ask, 'rahul'), ['Yash would have been so proud, I will tell him.']);
  for (const who of ['yash', 'nandini', 'anjali']) assert.deepEqual(await got(ask, who), [], who);
  assert.equal((await call({ op: 'add', key: door, thing: reply('rahul', 'm-s1', 'hello') })).status, 403);
});

test('a story hidden from someone cannot be answered to them, or by them', async () => {
  const { ask, add } = await home();
  await add('rahul', story('s2', 'Dadi burnt the toast.', ['dadi']));
  // Dadi cannot see it, so cannot answer it; and nobody can send an answer about it her way.
  assert.deepEqual(await add('dadi', reply('rahul', 'm-s2', 'Did I?')), { status: 400, error: 'no such story' });
  assert.deepEqual(await add('yash', reply('dadi', 'm-s2', 'You burnt the toast')), { status: 400, error: 'no such story' });
  assert.equal((await add('yash', reply('rahul', 'm-s2', 'She did, Dadi really did.'))).status, 200);
  assert.deepEqual(await got(ask, 'dadi'), []);
  assert.deepEqual(await got(ask, 'rahul'), ['She did, Dadi really did.']);
});

test('one answer about one story each way: a second is the first again', async () => {
  const { ask, add } = await home();
  await add('rahul', story('s3', 'I made dal today.'));
  const first = await add('dadi', reply('rahul', 'm-s3', 'Well done'));
  assert.deepEqual(await add('dadi', reply('rahul', 'm-s3', 'And another thing')), first);
  assert.equal((await add('rahul', reply('dadi', 'm-s3', 'Thank you Dadi'))).status, 200);
  assert.deepEqual(await got(ask, 'rahul'), ['Well done', 'Thank you Dadi']);
  assert.deepEqual(await got(ask, 'dadi'), ['Well done', 'Thank you Dadi']);
});

// ---- the question of the day
const answer = (day, text, more = {}) => ({ id: `ans:${day}`, kind: 'answer', body: { id: `ans:${day}`, day, text, ...more } });
const D = '2026-12-27', NEXT = '2026-12-28';
const read = out => (out.answers ?? []).map(t => `${t.by}: ${t.body.text}`).sort();

test('an answer stays sealed until you have answered that day, and then all of them arrive', async () => {
  const { ask, add } = await home();
  assert.equal((await add('dadi', answer(D, 'Kheer, always kheer'))).status, 200);
  assert.equal((await add('yash', answer(D, 'Aloo paratha'))).status, 200);
  const sealed = await ask('rahul');
  assert.deepEqual([sealed.day, sealed.answered.sort(), sealed.answers, sealed.things], [D, ['dadi', 'yash'], undefined, []]);
  assert.ok(!JSON.stringify(sealed).includes('heer'));
  // Asking from the very start, or with nothing held, opens nothing.
  assert.equal((await ask('rahul', { after: 0, have: [] })).answers, undefined);
  await add('rahul', answer(D, 'Maggi'));
  assert.deepEqual(read(await ask('rahul')), ['dadi: Kheer, always kheer', 'rahul: Maggi', 'yash: Aloo paratha']);
  assert.deepEqual(read(await ask('rahul', { have: [`${D}:dadi`, `${D}:rahul`] })), ['yash: Aloo paratha']);
  assert.equal((await ask('anjali')).answers, undefined);
});

test('an answer that names somebody is not theirs, not even as a count', async () => {
  const { ask, add } = await home();
  await add('yash', answer(D, 'Rohan makes me laugh every single day'));
  await add('rohan', answer(D, 'My cycle'));
  const rohan = await ask('rohan');
  assert.deepEqual([rohan.answered, read(rohan)], [['rohan'], ['rohan: My cycle']]);
  await add('dadi', answer(D, 'The window'));
  assert.ok(read(await ask('dadi')).includes('yash: Rohan makes me laugh every single day'));
  // Big news about somebody else is theirs to tell, here as everywhere.
  assert.deepEqual(await add('nandini', answer(D, 'Rohan got engaged')), { status: 400, error: 'sensitive' });
});

test('an answer needs its words, one person answers once, and only for today or yesterday', async () => {
  const { ask, add, call, door } = await home();
  const voice = { id: `ans:${D}`, kind: 'answer', body: { id: `ans:${D}`, day: D, clip: 'data:audio/webm;base64,AAAA' } };
  assert.equal((await add('dadi', voice)).status, 400);
  assert.equal((await add('dadi', { ...answer(D, 'x'), to: 'rahul' })).status, 400);
  assert.deepEqual(await add('dadi', answer(D, 'रोज़ खीर')), { status: 400, error: 'unread' });
  assert.deepEqual(await add('dadi', answer('2026-12-25', 'Old')), { status: 400, error: 'too late' });
  assert.deepEqual(await add('dadi', answer(NEXT, 'Early')), { status: 400, error: 'too late' });
  await add('dadi', answer(D, 'First'));
  await add('dadi', answer(D, 'Second'));
  assert.deepEqual(read(await ask('dadi')), ['dadi: First']);
  assert.equal((await call({ op: 'add', key: door, thing: answer(D, 'hi') })).status, 403);
});

test('across midnight in India, yesterday’s answers still arrive, and today’s start sealed', async () => {
  // 23:59 in India is 18:29 in London: the home has one day, whatever a phone's own clock says.
  const { ask, add, wait } = await home(Date.parse('2026-12-27T23:59:00+05:30'));
  await add('rahul', answer(D, 'Poha'));
  wait(2 * 60_000);
  // Dadi answers yesterday's from a card that was still open, and Yash answers today's.
  assert.equal((await add('dadi', answer(D, 'Upma'))).status, 200);
  assert.equal((await add('yash', answer(NEXT, 'Idli'))).status, 200);
  const rahul = await ask('rahul');
  assert.deepEqual([rahul.day, rahul.answered, read(rahul)], [NEXT, ['yash'], ['dadi: Upma', 'rahul: Poha']]);
  assert.deepEqual(read(await ask('yash')), ['yash: Idli']);
});

test('the answers do not fill the news log, and a home with them still ends', async () => {
  const { ask, add, wait } = await home();
  await add('dadi', answer(D, 'Kheer'));
  assert.equal((await ask('dadi')).next, 0);
  wait(14 * DAY + 1);
  assert.equal((await ask('dadi')).status, 410);
});

// ---- lamps
test('one lamp a day each: who has lit theirs, by India’s day, and a lamp does not make the home last longer', async () => {
  const { ask, wait, call, door } = await home(Date.parse('2026-12-27T23:58:00+05:30'));
  assert.equal((await ask('rahul')).lamps, undefined);
  assert.deepEqual((await ask('rahul', { lamp: D })).lamps, ['rahul']);
  await ask('rahul', { lamp: D });
  assert.deepEqual((await ask('dadi', { lamp: D })).lamps.sort(), ['dadi', 'rahul']);
  assert.deepEqual((await ask('yash')).lamps.sort(), ['dadi', 'rahul']);
  assert.equal((await call({ op: 'since', key: door, lamp: D })).status, 403);
  wait(3 * 60_000);
  // A new day: yesterday's lamps are out, and a phone still saying yesterday lights nothing.
  assert.equal((await ask('yash', { lamp: D })).lamps, undefined);
  assert.deepEqual((await ask('yash', { lamp: NEXT })).lamps, ['yash']);
  wait(14 * DAY);
  assert.equal((await ask('yash', { lamp: NEXT })).status, 410);
});
