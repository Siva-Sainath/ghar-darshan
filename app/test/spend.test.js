import test from 'node:test';
import assert from 'node:assert';
import { createPurse, taking, limits, dayIn, redisPurse, purseStore, SWAP } from '../api/_spend.js';
import { redisFrom } from '../api/_store.js';
import { redisFor } from './redis.js';

const DAY = Date.parse('2026-12-26T10:00:00+05:30');
// A shared file that refuses a write when someone else wrote first, like the real one.
function shared(start = { spent: 0, day: '', today: 0 }) {
  let purse = start, etag = 0;
  return { get now() { return purse; }, read: async () => ({ purse, etag }), write: async (next, was) => { await null; if (was !== etag) throw new Error('changed'); purse = next; etag++; } };
}
test('many servers together never pass the limit', async () => {
  const file = shared(), servers = [1, 2, 3].map(() => createPurse(file, () => DAY, () => ({ all: 10, day: 100 })));
  const said = await Promise.all(Array.from({ length: 60 }, (_, i) => servers[i % 3](.5)));
  assert.ok(file.now.spent <= 10);
  assert.ok(said.filter(Boolean).length * .5 <= 10);
  assert.ok(said.includes(false));
});
test('one busy day cannot use up everything, and the next day opens again', () => {
  const full = { spent: 50, day: dayIn(DAY), today: 50 }, limit = { all: 200, day: 50 };
  assert.strictEqual(taking(full, 2, DAY, limit), null);
  assert.deepStrictEqual(taking(full, 2, DAY + 86400_000, limit), { spent: 52, day: '2026-12-27', today: 2 });
});
test('the judges’ part opens only when the hackathon closes', () => {
  const env = { SARVAM_BUDGET: '300', SARVAM_FOR_JUDGES: '400', SARVAM_PER_DAY: '100' };
  assert.strictEqual(limits(Date.parse('2026-12-29T23:59:00+05:30'), env).all, 300);
  assert.strictEqual(limits(Date.parse('2026-12-30T00:00:00+05:30'), env).all, 700);
  assert.strictEqual(limits(DAY, {}).all, 0);
});
test('if the file cannot be reached, nothing is spent', async () => {
  const purse = createPurse({ read: async () => { throw new Error('down'); } }, () => DAY, () => ({ all: 10, day: 10 }));
  assert.strictEqual(await purse(.1), false);
});

// Only what the purse asks of Redis: read one key, and swap it if it is still the same.
function redisWith(start = null) {
  const env = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't' };
  if (process.env.REDIS === 'real') {
    const redis = redisFor();
    if (start !== null) redis.data.set('purse', start);
    return { send: redis.fetch, env, get now() { const kept = redis.data.get('purse'); return kept ? JSON.parse(kept) : null; }, stop: () => { redis.down = () => true; } };
  }
  let kept = start, up = true;
  const send = async (url, init) => {
    const [name, ...args] = JSON.parse(init.body);
    await null;
    if (!up) return new Response('{"error":"down"}', { status: 500 });
    if (name === 'GET') return new Response(JSON.stringify({ result: kept }));
    assert.equal(args[0], SWAP);
    const [, , , was, next] = args;
    if ((kept ?? '') !== was) return new Response('{"result":0}');
    kept = next;
    return new Response('{"result":1}');
  };
  return { send, env, get now() { return kept && JSON.parse(kept); }, stop: () => { up = false; } };
}
const room = () => ({ all: 10, day: 100 });

test('three servers racing on Redis never overspend', async () => {
  const redis = redisWith(), servers = [1, 2, 3].map(() => createPurse(redisPurse(redisFrom(redis.env, redis.send)), () => DAY, room));
  const said = await Promise.all(Array.from({ length: 60 }, (_, i) => servers[i % 3](.5)));
  assert.ok(redis.now.spent <= 10);
  assert.ok(said.filter(Boolean).length * .5 <= 10);
  assert.ok(said.includes(false));
});
test('the first time, what the file says was spent is carried over', async () => {
  const redis = redisWith(), old = shared({ spent: 8, day: dayIn(DAY), today: 8 });
  const purse = createPurse(redisPurse(redisFrom(redis.env, redis.send), old), () => DAY, room);
  assert.equal(await purse(2), true);
  assert.deepEqual(redis.now, { spent: 10, day: dayIn(DAY), today: 10 });
  assert.equal(await purse(1), false);
  assert.equal(old.now.spent, 8);
});
test('if the old file or Redis cannot be read, or holds nonsense, nothing is spent', async () => {
  const gone = { read: async () => { throw new Error('blocked'); } };
  const none = redisWith(), bad = redisWith('{"spent":"lots","day":"","today":0}'), torn = redisWith('{'), down = redisWith(); down.stop();
  for (const [redis, old] of [[none, gone], [bad, null], [torn, null], [down, shared()], [redisWith(), shared({})]]) {
    assert.equal(await createPurse(redisPurse(redisFrom(redis.env, redis.send), old), () => DAY, room)(.1), false);
  }
  assert.equal(none.now, null);
  assert.equal(taking({ spent: 0, day: '', today: 0 }, 1, DAY, { all: NaN, day: 10 }), null);
});
test('the purse lives in Redis only when both of its settings are there', async () => {
  const redis = redisWith('{"spent":0,"day":"","today":0}');
  assert.equal((await purseStore(redis.env, redis.send).read()).purse.spent, 0);
  for (const env of [{}, { KV_REST_API_URL: 'https://redis.example' }, { BLOB_READ_WRITE_TOKEN: 'b' }]) assert.equal(purseStore(env), purseStore({}));
});
