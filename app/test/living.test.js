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
