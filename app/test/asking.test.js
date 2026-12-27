// Cheap asking: a phone that has heard everything is answered with one command, and nothing arrives late for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeApi } from '../api/home.js';
import { redisFor, realRedis, HAS_REDIS } from './redis.js';
import { gap, asking, heardFrom, TOGETHER, ALONE, SLOW } from '../src/core/asking.js';
import { dayIn } from '../src/core/daily.js';
import { eventsNow } from '../src/core/homeevents.js';

const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
const START = Date.parse('2026-12-27T10:00:00+05:30'), TODAY = dayIn(START);

async function home(opened = { family: 'raichand', as: 'rahul' }, make = redisFor) {
  let now = START, between = null;
  const redis = make(() => now);
  // `between` runs once, after the next script has read and before its answer is back.
  const send = async (url, init) => {
    const res = await redis.fetch(url, init), f = between;
    if (f && JSON.parse(init.body)[0] === 'EVAL') { between = null; await f(); }
    return res;
  };
  const handle = homeApi({ env: ENV, send, now: () => now });
  const call = async body => { const res = await handle(new Request('https://ghar.example/api/home', { method: 'POST', body: JSON.stringify(body) })); return { status: res.status, ...(await res.json()) }; };
  const { keys, door } = await call({ op: 'open', ...opened });
  const ask = (who, more = {}) => call({ op: 'since', key: keys[who], after: 0, who: true, ...more });
  const add = (who, thing) => call({ op: 'add', key: keys[who], thing });
  const leave = who => call({ op: 'leave', key: keys[who] });
  return { redis, call, keys, door, ask, add, leave, now: () => now, wait: ms => { now += ms; }, during: f => { between = f; } };
}
const story = (id, words) => ({ id, kind: 'story', body: { id: `m-${id}`, source: words, headline: words, anchor: words, people: [], unsure: [], sensitive: false } });
const wave = (id, to) => ({ id, kind: 'wave', to, body: { id } });
const answer = text => ({ id: `ans:${TODAY}`, kind: 'answer', body: { id: `ans:${TODAY}`, day: TODAY, text } });

test('a phone that has heard everything is told so, for one command', async () => {
  const { ask, redis } = await home();
  const full = await ask('rahul', { room: 'living' });
  assert.ok(Number.isSafeInteger(full.v));
  redis.calls.length = 0;
  assert.deepEqual(await ask('rahul', { v: full.v }), { status: 200, same: true, v: full.v });
  assert.equal(redis.calls.length, 1);
  assert.notEqual(redis.calls[0][0], 'EVAL');
  // A made-up number is simply answered in full.
  for (const v of [full.v + 1, 0, -1, '1', null]) assert.equal((await ask('rahul', { v })).same, undefined, String(v));
});

// Everything somebody else should see, and what shows it.
const CHANGES = {
  'a story': { do: s => s.add('dadi', story('s1', 'I made dal today.')), seen: got => got.things.some(t => t.id === 's1') },
  // It travels with its story, so the house on every phone draws it from the same words.
  'something that happened at home': { do: s => s.add('dadi', story('s2', 'The dog tore the sofa.')), seen: got => eventsNow(got.things.map(t => ({ ...t.body, by: t.by, at: t.at })), { now: START })[0]?.kind === 'sofa' },
  'a seat taken': { do: s => s.call({ op: 'claim', door: s.door, as: 'yash', token: 'y'.repeat(32) }), seen: got => got.in.includes('yash') },
  'a wave': { do: s => s.add('dadi', wave('w1', 'rahul')), seen: got => got.waves?.includes('dadi') },
  'an answer': { do: s => s.add('dadi', answer('Kheer')), seen: got => got.answered?.includes('dadi') },
  'a lamp': { do: s => s.ask('dadi', { lamp: TODAY }), seen: got => got.lamps?.includes('dadi') },
  'coming home': { do: s => s.ask('dadi', { room: 'chai' }), seen: got => got.here?.dadi === 'chai' },
  'changing room': { first: s => s.ask('dadi', { room: 'chai' }), do: s => s.ask('dadi', { room: 'kitchen' }), seen: got => got.here?.dadi === 'kitchen' },
  'leaving': { first: s => s.ask('dadi', { room: 'chai' }), do: s => s.leave('dadi'), seen: got => !got.here?.dadi },
};
for (const [name, change] of Object.entries(CHANGES)) {
  test(`${name} is seen on the very next ask`, async () => {
    const s = await home();
    // Dadi's seat is marked already, so that what is seen below is the change itself.
    await s.ask('dadi');
    await change.first?.(s);
    const { v } = await s.ask('rahul');
    assert.equal((await s.ask('rahul', { v })).same, true);
    await change.do(s);
    const got = await s.ask('rahul', { v });
    assert.equal(got.same, undefined);
    assert.ok(change.seen(got), JSON.stringify(got));
    assert.ok(got.v > v);
  });
  test(`${name} made while an ask is under way is seen on the next one`, async () => {
    const s = await home();
    await s.ask('dadi');
    await change.first?.(s);
    await s.ask('rahul');
    s.during(() => change.do(s));
    const before = await s.ask('rahul');
    assert.ok(change.seen(await s.ask('rahul', { v: before.v })));
  });
}

test('someone added to the family is seen on the very next ask', async () => {
  const own = { name: 'The Raos', home: 'south', city: 'Pune', you: { name: 'Asha', sex: 'f', city: 'Pune' }, people: [{ id: 'p1', name: 'Meera', is: 'mother', city: 'Pune' }] };
  const s = await home({ own, as: 'own-me' });
  const { v } = await s.ask('p1', { knows: 2 });
  await s.call({ op: 'person', key: s.keys['own-me'], person: { name: 'Lakshmi', is: 'nani', call: 'Nani', city: 'Kochi' } });
  assert.equal((await s.ask('p1', { v, knows: 2 })).own.people.length, 2);
});

test('what is not news does not set every phone asking in full', async () => {
  const s = await home();
  await s.add('dadi', story('s1', 'I made dal today.'));
  await s.ask('dadi', { room: 'chai', lamp: TODAY });
  const { v } = await s.ask('rahul', { room: 'living' });
  // The same thing again, the same room, the same lamp, a wave too soon, and somebody who was not there leaving.
  await s.add('dadi', story('s1', 'I made dal today.'));
  await s.ask('dadi', { room: 'chai', lamp: TODAY });
  await s.leave('yash');
  await s.call({ op: 'claim', door: s.door, as: 'dadi' });
  assert.equal((await s.ask('rahul', { v })).same, true);
});

test('a page that is not the last one carries no number, so the rest is asked for', async () => {
  const s = await home();
  const photo = `data:image/jpeg;base64,${'A'.repeat(180_000)}`;
  for (let i = 0; i < 25; i++) assert.equal((await s.add('dadi', { id: `p${i}`, kind: 'picture', body: { words: 'The garden', photo } })).status, 200);
  const first = await s.ask('rahul');
  assert.ok(first.next < 25);
  assert.equal(first.v, undefined);
  const rest = await s.ask('rahul', { after: first.next });
  assert.equal(rest.next, 25);
  assert.ok(Number.isSafeInteger(rest.v));
});

test('a room is believed for 45 seconds, and leaving is said at once and by members only', async () => {
  const s = await home();
  await s.ask('dadi', { room: 'chai' });
  s.wait(44_000);
  assert.deepEqual((await s.ask('rahul')).here, { dadi: 'chai' });
  s.wait(2_000);
  assert.equal((await s.ask('rahul')).here, undefined);
  await s.ask('dadi', { room: 'chai' });
  assert.equal((await s.call({ op: 'leave', key: s.door })).status, 403);
  assert.deepEqual(await s.leave('dadi'), { status: 200, ok: true });
  assert.equal((await s.ask('rahul')).here, undefined);
});

test('a home that has ended says so to a phone that only asks for news', async () => {
  const s = await home();
  const { v } = await s.ask('rahul');
  s.wait(15 * 86400_000);
  assert.equal((await s.ask('rahul', { v })).status, 410);
  assert.equal((await s.leave('rahul')).status, 200);
  assert.equal((await s.ask('rahul')).status, 410);
});

test('how often a phone asks', () => {
  assert.deepEqual([TOGETHER, ALONE, SLOW], [2500, 5000, 60_000]);
  assert.equal(gap({ company: true }), TOGETHER);
  assert.equal(gap({ onAir: true }), TOGETHER);
  assert.equal(gap({}), ALONE);
  assert.equal(gap({ quiet: true, company: true }), SLOW);
});

test('the number goes with an ask only while nothing is due: every 30 seconds, and on any news of this phone’s own, it asks in full', () => {
  const base = { key: 'k', room: 'living' }, heard = heardFrom(asking({ ...base, after: 0 }, null, 1000), { v: 7 });
  assert.equal(asking({ ...base, after: 3 }, heard, 30_999).body.v, 7);
  assert.equal(asking({ ...base, after: 3 }, heard, 31_000).body.v, undefined);
  for (const more of [{ room: 'chai' }, { lamp: TODAY }, { have: [`${TODAY}:dadi`] }, { key: 'other' }]) assert.equal(asking({ ...base, ...more }, heard, 2000).body.v, undefined);
  // Being told nothing changed does not count as saying where it is.
  const cheap = asking(base, heard, 20_000);
  assert.equal(asking(base, heardFrom(cheap, { same: true, v: 7 }), 31_000).body.v, undefined);
  // With no number in the answer there is more to come.
  assert.equal(heardFrom(asking(base, null, 0), {}), null);
});

test('an hour of two quiet phones at home costs at most 4,000 commands a phone', { skip: !HAS_REDIS && 'redis-server is not installed here' }, async () => {
  const s = await home(undefined, realRedis);
  const phones = ['rahul', 'dadi'].map(who => ({ who, after: 0, heard: null, billed: 0, full: 0 }));
  const step = async (p, counting) => {
    const sent = asking({ op: 'since', key: s.keys[p.who], after: p.after, who: true, room: 'living' }, p.heard, s.now());
    const before = s.redis.billed, got = await s.call(sent.body);
    assert.equal(got.status, 200);
    if (counting) p.billed += s.redis.billed - before;
    p.heard = heardFrom(sent, got);
    if (got.same) return;
    p.after = got.next;
    p.full += 1;
    if (counting) assert.equal(Object.keys(got.here ?? {}).length, 1, 'the other is still at home');
  };
  for (let go = 0; go < 2; go++) for (const p of phones) await step(p);
  for (let at = 0; at < 3600_000; at += TOGETHER) { s.wait(TOGETHER); for (const p of phones) await step(p, true); }
  for (const p of phones) console.log(`${p.who}: ${p.billed} commands in the hour, ${p.full} full asks`);
  for (const p of phones) assert.ok(p.billed <= 4000, `${p.who}: ${p.billed}`);
});
