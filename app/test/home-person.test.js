import test from 'node:test';
import assert from 'node:assert/strict';
import { homeApi } from '../api/home.js';
import { newsApi } from '../api/_news.js';
import { fakeRedis } from './fake-redis.js';
import { ADD, ANSWER } from '../api/_store.js';
import { readKey } from '../api/_key.js';
import { customFamily, familyOf } from '../src/core/families.js';
import { readInvite, inviteLink } from '../src/core/invite.js';

const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
const person = (id, name, is) => ({ id, name, is, city: 'Pune' });
const RAOS = { name: 'The Raos', home: 'south', city: 'Pune', you: { name: 'Asha', sex: 'f', city: 'Pune' }, people: [person('p1', 'Meera', 'mother'), person('p2', 'Suresh', 'father')] };
const NANI = { name: 'Lakshmi', is: 'nani', call: 'Nani', city: 'Kochi' };

async function raos(own = RAOS) {
  let now = 1_700_000_000_000;
  const redis = fakeRedis(() => now), handle = homeApi({ env: ENV, send: (...a) => redis.fetch(...a), now: () => now });
  const call = async body => {
    const res = await handle(new Request('https://ghar.example/api/home', { method: 'POST', body: JSON.stringify(body) }));
    return { status: res.status, ...(await res.json()) };
  };
  const { keys, door } = await call({ op: 'open', own, as: 'own-me' });
  const add = (who, newcomer = NANI) => call({ op: 'person', key: keys[who], person: newcomer });
  const since = (key, more = {}) => call({ op: 'since', key, after: 0, ...more });
  return { redis, call, keys, door, add, since, wait: ms => { now += ms; } };
}
// Who each one is and looks like, as a phone would build it.
const built = told => {
  const family = familyOf('own', readInvite(inviteLink('', { family: 'own', own: { told, fid: 'f' }, as: 'own-me' }).slice(1)).own);
  return { family, of: Object.fromEntries(family.people.map(p => [p.id, [p.name, p.role, family.sprites[p.id], p.gen, family.elders.includes(p.id)]])) };
};

test('one more person: everybody already there keeps their id, place in the family and looks', async () => {
  const { add, keys } = await raos();
  const before = built(customFamily(RAOS).told);
  const got = await add('own-me');
  assert.equal(got.status, 200);
  assert.equal(got.id, 'p3');
  assert.deepEqual(got.own.people.map(p => [p.id, p.name, p.is]), [['p1', 'Meera', 'mother'], ['p2', 'Suresh', 'father'], ['p3', 'Lakshmi', 'nani']]);
  const after = built(got.own);
  for (const id of Object.keys(before.of)) assert.deepEqual(after.of[id], before.of[id], id);
  assert.equal(after.of.p3[3], 0, 'a grandmother looks like one');
  assert.deepEqual(readKey(got.key, ENV.HOME_SECRET), { home: keys['own-me'].split('.')[0], person: 'p3' });
});

test('a grandparent added later changes nobody else, even where it would have moved every age', async () => {
  const own = { ...RAOS, people: [person('p1', 'Kavya', 'daughter')] };
  const { add } = await raos(own);
  const before = built(customFamily(own).told);
  const got = await add('own-me', { name: 'Meera', is: 'mother' });
  const after = built(got.own);
  for (const id of Object.keys(before.of)) assert.deepEqual(after.of[id], before.of[id], id);
});

test('only whoever started the home may add, and anybody else can ask who that was', async () => {
  const { add, since, keys, redis } = await raos();
  const family = () => redis.data.get(`home:${keys['own-me'].split('.')[0]}`);
  const was = family();
  for (const who of ['p1', 'p2']) {
    const got = await add(who);
    assert.equal(got.status, 403);
    assert.match(got.error, /started/);
    assert.equal(got.key, undefined);
  }
  assert.equal(family(), was);
  assert.equal((await since(keys.p1, { whose: true })).from, 'own-me');
  assert.equal((await since(keys.p1)).from, undefined);
});

test('other phones are sent the new family once they are behind, and the starter the new key too', async () => {
  const { add, since, keys } = await raos();
  const before = await since(keys.p2, { knows: 3 });
  assert.equal(before.own, undefined);
  await add('own-me');
  const p2 = await since(keys.p2, { knows: 3 });
  assert.equal(p2.own.people.at(-1).name, 'Lakshmi');
  assert.equal(p2.keys, undefined);
  const me = await since(keys['own-me'], { knows: 3 });
  assert.deepEqual(Object.keys(me.keys), ['p3']);
  assert.equal(readKey(me.keys.p3, ENV.HOME_SECRET).person, 'p3');
  assert.equal((await since(keys.p2, { knows: 4 })).own, undefined);
});

test('the same name is refused, whatever its capitals', async () => {
  const { add } = await raos();
  for (const name of ['Meera', ' meera ', 'ASHA']) {
    const got = await add('own-me', { name, is: 'sister' });
    assert.equal(got.status, 400, name);
    assert.match(got.error, /already/);
  }
});

test('the form’s own checks hold on the server', async () => {
  const { add } = await raos();
  for (const bad of [{}, { name: '  ', is: 'sister' }, { name: 'Ravi' }, { name: 'Ravi', is: 'boss' }, { name: 'Ravi', is: '__proto__' }, { name: 'Radha', is: 'mother' }, null, 'Ravi', { name: 7, is: 'sister' }]) {
    assert.equal((await add('own-me', bad)).status, 400, JSON.stringify(bad));
  }
  const got = await add('own-me', { name: 'R'.repeat(60), is: 'cousinf', of: 'p99', city: 'Nowhere' });
  assert.equal(got.status, 200);
  assert.equal(got.own.people.at(-1).name.length, 20);
  assert.equal(got.own.people.at(-1).of, '~chacha');
});

test('twelve people is the most', async () => {
  const { add } = await raos();
  for (let n = 0; n < 9; n++) assert.equal((await add('own-me', { name: `Cousin ${n}`, is: 'cousinm' })).status, 200);
  const got = await add('own-me', { name: 'One more', is: 'cousinm' });
  assert.equal(got.status, 400);
  assert.match(got.error, /12 people/);
});

test('two phones adding at once are both kept', async () => {
  const { add, since, keys } = await raos();
  const [a, b] = await Promise.all([add('own-me'), add('own-me', { name: 'Kavya', is: 'sister' })]);
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.notEqual(a.id, b.id);
  const { own } = await since(keys.p2, { knows: 3 });
  assert.deepEqual(own.people.slice(2).map(p => p.name).sort(), ['Kavya', 'Lakshmi']);
});

test('a wrong key, a family door and a sample family add nobody', async () => {
  const { call, keys, door, redis } = await raos();
  const family = () => redis.data.get(`home:${keys['own-me'].split('.')[0]}`);
  const was = family();
  for (const key of [`${keys['own-me']}x`, door, '', undefined]) assert.equal((await call({ op: 'person', key, person: NANI })).status, 403);
  assert.equal(family(), was);
  const sample = await call({ op: 'open', family: 'raichand', as: 'anjali' });
  assert.equal((await call({ op: 'person', key: sample.key, person: NANI })).status, 400);
});

test('the new person counts from when they are added: nothing earlier reaches them, and nothing about them after', async () => {
  const { add, since, redis, call, keys } = await raos();
  const story = (who, id, words) => call({ op: 'add', key: keys[who], thing: { id, kind: 'story', body: { id: `m-${id}`, headline: words, anchor: words, source: words, people: [], unsure: [] } } });
  await story('p1', 'n1', 'Calling Nani tonight');
  const got = await add('own-me');
  await story('p1', 'n2', 'Lakshmi will love this cake');
  await story('p1', 'n3', 'Dinner is at eight');
  const theirs = await since(got.key);
  assert.deepEqual(theirs.things.map(t => t.id), ['n3']);
  assert.equal(theirs.next, 3);
  // Their own assistant hears no more than they do.
  const { key } = await call({ op: 'agent', key: got.key });
  const res = await newsApi({ env: ENV, send: redis.fetch })(new Request('https://ghar.example/api/news', { headers: { authorization: `Bearer ${key}` } }));
  assert.deepEqual((await res.json()).news.map(n => n.headline), ['Dinner is at eight']);
});

test('an answer to the day’s question given before they came stays from them, and so does who gave it', async () => {
  const { add, since, call, keys } = await raos();
  const day = (await since(keys.p1, { who: true })).day;
  const answer = (key, text) => call({ op: 'add', key, thing: { id: `ans:${day}`, kind: 'answer', body: { day, text } } });
  await answer(keys.p1, 'Calling Nani was the best part');
  const got = await add('own-me');
  await answer(keys.p2, 'The garden');
  const before = await since(got.key, { who: true });
  assert.deepEqual(before.answered, ['p2']);
  await answer(got.key, 'The cake');
  const theirs = await since(got.key, { who: true });
  assert.deepEqual(theirs.answered.sort(), ['p2', 'p3']);
  assert.deepEqual(theirs.answers.map(t => t.by).sort(), ['p2', 'p3']);
  // Everybody else still sees that they answered.
  assert.deepEqual((await since(keys.p2, { who: true })).answered.sort(), ['p1', 'p2', 'p3']);
});

// News that was being checked while the person was added: checked against the family without them, saved after.
test('news checked against the family as it was is checked again, so it never reaches the newcomer', async () => {
  for (const thing of [{ id: 'late', kind: 'note', body: { text: 'Lakshmi will love this cake' } }, { id: 'late', kind: 'answer', body: { text: 'Lakshmi will love this cake' } }]) {
    const { add, since, call, keys, redis } = await raos();
    const day = (await since(keys.p1, { who: true })).day;
    if (thing.kind === 'answer') thing.body.day = day;
    // Hold the write until the person has been added.
    const real = redis.fetch.bind(redis);
    let added = null;
    redis.fetch = async (url, init) => {
      const [name, script] = JSON.parse(init.body);
      if (!added && name === 'EVAL' && script === (thing.kind === 'answer' ? ANSWER : ADD)) added = await add('own-me');
      return real(url, init);
    };
    assert.equal((await call({ op: 'add', key: keys.p1, thing })).status, 200);
    assert.equal(added.status, 200);
    await call({ op: 'add', key: added.key, thing: { id: 'mine', kind: 'answer', body: { day, text: 'Tea' } } });
    const theirs = await since(added.key, { who: true });
    assert.ok(!JSON.stringify([theirs.things, theirs.answers]).includes('cake'), thing.kind);
    assert.ok(!theirs.answered.includes('p1'), thing.kind);
    // It was kept, for the others, with the newcomer named in it.
    const others = await since(keys.p2, { who: true });
    assert.ok(thing.kind === 'answer' ? others.answered.includes('p1') : others.things.some(t => t.id === 'late' && t.about.includes('p3')), thing.kind);
  }
});

test('the family link lets the new person pick their own name, and keeps no notes of ours', async () => {
  const { add, call, door } = await raos();
  await add('own-me');
  const seats = await call({ op: 'seats', door });
  assert.deepEqual(seats.seats.find(s => s.id === 'p3'), { id: 'p3', taken: false });
  const got = await call({ op: 'claim', door, as: 'p3', token: 't'.repeat(24) });
  assert.equal(got.status, 200);
  assert.equal(readKey(got.key, ENV.HOME_SECRET).person, 'p3');
});

test('a home that has ended takes nobody', async () => {
  const { add, wait } = await raos();
  wait(15 * 86400_000);
  assert.equal((await add('own-me')).status, 410);
});
