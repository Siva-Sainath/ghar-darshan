import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeApi } from '../api/home.js';
import { KEEP_THINGS } from '../api/_store.js';
import { redisFor } from './redis.js';
import { keyFor, readKey, readAgentKey, doorFor, readDoor } from '../api/_key.js';

const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
const DAY = 86400_000;

function server(env = ENV) {
  let now = 0;
  const redis = redisFor(() => now), handle = homeApi({ env, send: redis.fetch });
  const call = async (body, headers = {}) => {
    const res = await handle(new Request('https://ghar.example/api/home', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }));
    return { status: res.status, ...(await res.json()) };
  };
  return { redis, call, wait: ms => { now += ms; } };
}
let count = 0;
const story = (words, more = {}) => ({ id: `s${++count}`, kind: 'story', body: { id: `m-s${count}`, source: words, headline: words, anchor: words, people: [], unsure: [], sensitive: false, ...more } });
const note = (text, more = {}) => ({ id: `n${++count}`, kind: 'note', body: { text }, ...more });
async function raichands() {
  const s = server();
  const { keys, key } = await s.call({ op: 'open', family: 'raichand', as: 'anjali' });
  const add = (who, thing) => s.call({ op: 'add', key: keys[who], thing });
  const since = (who, after = 0) => s.call({ op: 'since', key: keys[who], after });
  return { ...s, keys, key, add, since };
}

test('opening a home gives one key to each person, and yours is the one for who you said', async () => {
  const { keys, key } = await raichands();
  assert.equal(key, keys.anjali);
  assert.ok(Object.keys(keys).includes('rohan'));
  assert.deepEqual(readKey(keys.rohan, ENV.HOME_SECRET), { home: key.split('.')[0], person: 'rohan' });
});

test('a story about Rohan never reaches Rohan, even when the sending phone leaves him out', async () => {
  const { add, since } = await raichands();
  assert.equal((await add('anjali', { ...story('Rohan made chai for everyone'), about: [] })).n, 1);
  for (const asked of [0, 1]) {
    const got = await since('rohan', asked);
    assert.deepEqual(got, { status: 200, next: 1, things: [] });
    assert.ok(!JSON.stringify(got).includes('chai'));
  }
  const [thing] = (await since('dadi')).things;
  assert.equal(thing.by, 'anjali');
  assert.deepEqual(thing.about, ['rohan']);
  assert.deepEqual(thing.body.people, ['anjali', 'rohan']);
  assert.equal((await since('anjali')).things.length, 1);
});

test('a family word, a picture, a note and a reply that name a person are all kept from them', async () => {
  const { add, since } = await raichands();
  await add('rahul', story('Bhai burnt the toast')); // Rahul's bhai is Rohan
  await add('anjali', { id: 'p1', kind: 'picture', body: { words: 'Rohan asleep on the sofa', photo: 'data:image/jpeg;base64,AAAA' } });
  await add('anjali', note('Ro\u200bhan forgot his keys again'));
  await add('anjali', story('I made dal today'));
  await add('nandini', { id: 'r1', kind: 'reply', body: { storyId: `m-s${count}`, text: 'Rohan will love it' } });
  const seen = (await since('rohan')).things.map(t => t.id);
  assert.deepEqual(seen, [`s${count}`]);
  assert.equal((await since('dadi')).things.length, 5);
});

test('`by` and `from` in a request are ignored', async () => {
  const { add, since } = await raichands();
  const thing = { ...note('Lunch is at one'), by: 'dadi' };
  Object.assign(thing.body, { by: 'dadi', from: 'dadi' });
  await add('yash', thing);
  const [got] = (await since('nandini')).things;
  assert.equal(got.by, 'yash');
  assert.equal(got.body.from, 'yash');
  assert.equal(got.body.by, undefined);
});

test('a changed, shortened, lengthened or made-up key is refused', async () => {
  const { keys, call } = await raichands();
  const good = keys.dadi, [home, , mac] = good.split('.');
  const bad = [good.slice(0, -1) + (good.endsWith('A') ? 'B' : 'A'), good.slice(0, -1), `${good}A`, `${home}.rohan.${mac}`, `${'0'.repeat(32)}.dadi.${mac}`,
    `${home}.__proto__.${mac}`, keyFor(home, 'dadi', 'y'.repeat(43)), `${home}.dadi.${'é'.repeat(22)}`, '', 'a.b.c', null, 7, { key: good }, [good], good.repeat(100)];
  for (const key of bad) for (const op of ['since', 'add']) assert.equal((await call({ op, key, thing: note('hello there') })).status, 403, String(key).slice(0, 60));
});

test('a thing for one person reaches only them, however the phone wrote that down', async () => {
  const { add, since } = await raichands();
  await add('anjali', note('Your reports are fine, the doctor said', { to: 'dadi' }));
  await add('anjali', { id: 'p2', kind: 'picture', body: { to: 'dadi', photo: 'data:image/webp;base64,AAAA' } });
  assert.equal((await since('dadi')).things.length, 2);
  assert.deepEqual((await since('yash')).things, []);
  assert.equal((await add('anjali', note('private words', { body: { text: 'x', private: true } }))).status, 400);
  assert.equal((await add('anjali', { id: 'n', kind: 'note', to: 'yash', body: { text: 'x', to: 'dadi' } })).status, 400);
});

test('big news about somebody else is not for everyone, and may go to one person', async () => {
  const { add, since } = await raichands();
  for (const thing of [story('Rohan is in hospital'), story('Some quiet news about Rohan', { sensitive: true }), note('Rohan got engaged'), story('He is in hospital', { people: ['rohan'] })]) {
    assert.equal((await add('anjali', thing)).error, 'sensitive');
  }
  assert.equal((await add('anjali', { ...story('Rohan is in hospital'), to: 'dadi' })).n, 1);
  assert.equal((await add('rohan', story('I am in hospital but fine'))).n, 2); // their own news to tell
  assert.equal((await since('yash')).things.length, 1);
});

test('a story still unsure, or words nobody has read into English, are refused', async () => {
  const { add, since } = await raichands();
  assert.equal((await add('anjali', story('Bua is coming', { unsure: ['bua'] }))).error, 'unsure');
  assert.equal((await add('anjali', note('रोहन ने चाय बनाई'))).error, 'unread');
  assert.equal((await add('anjali', { id: 'h1', kind: 'note', body: { text: 'रोहन ने चाय बनाई', means: 'Rohan made chai' } })).n, 1);
  assert.deepEqual((await since('rohan')).things, []);
});

test('a reaction goes only to the one who told the story, and answering hidden news looks like answering none', async () => {
  const { add, since } = await raichands();
  await add('anjali', story('Rohan made chai'));
  const about = `m-s${count}`, react = (storyId, more) => ({ id: `x${++count}`, kind: 'react', body: { storyId, kind: 'love' }, ...more });
  const hidden = await add('rohan', react(about)), none = await add('rohan', react('m-nothing'));
  assert.deepEqual(hidden, none);
  assert.equal(hidden.error, 'no such story');
  assert.deepEqual(await add('rohan', { id: 'r', kind: 'reply', body: { storyId: about, text: 'hm' } }), none);
  assert.equal((await add('dadi', react(about, { to: 'rohan' }))).n, 2);
  assert.deepEqual((await since('anjali', 1)).things.map(t => [t.kind, t.to]), [['react', 'anjali']]);
  assert.deepEqual((await since('nandini', 1)).things, []);
  // A sample story's teller is known without it being in the log: 'train' is Rohan's.
  assert.equal((await add('dadi', react('train'))).n, 3);
  assert.equal((await since('rohan')).things[0].body.storyId, 'train');
});

test('a sample line keeps who it is about, and an answer to something private stays private', async () => {
  const { add, since } = await raichands();
  await add('nandini', { id: 'k', kind: 'story', body: { id: 'kheer', headline: 'Kheer', anchor: 'Ready since morning', photo: 'kheer.jpg' } });
  assert.deepEqual((await since('krish')).things, []);
  await add('dadi', { ...story('My knee is better'), to: 'yash' });
  await add('yash', { id: 'r2', kind: 'reply', body: { storyId: `m-s${count}`, text: 'So glad' } });
  assert.deepEqual((await since('dadi', 1)).things.map(t => t.id), [`s${count}`, 'r2']);
  assert.ok(!(await since('nandini')).things.some(t => t.id === 'r2'));
});

test('a thing sent twice is kept once, and two people may use the same id', async () => {
  const { add, since } = await raichands();
  const thing = note('Come for chai');
  assert.equal((await add('yash', thing)).n, 1);
  assert.equal((await add('yash', thing)).n, 1);
  assert.equal((await add('dadi', thing)).n, 2);
  assert.equal((await since('nandini')).next, 2);
});

test('unknown kinds and fields, odd media, prototype names and big bodies are refused', async () => {
  const { add, keys, call } = await raichands();
  const bad = [
    { id: 'a', kind: 'shout', body: {} }, { id: 'a', kind: 'constructor', body: {} }, { ...note('hi'), extra: 1 }, note('hi', { body: { text: 'hi', extra: 1 } }),
    note('hi', { body: JSON.parse('{"text":"hi","__proto__":{"a":1}}') }), note('hi', { body: { text: 'hi', constructor: 'x' } }),
    note('hi', { to: '__proto__' }), note('hi', { about: ['constructor'] }), note('hi', { about: 'rohan' }), note('hi', { body: { text: 5 } }),
    { id: 'a', kind: 'picture', body: { photo: 'data:image/svg+xml;base64,AAAA' } }, { id: 'a', kind: 'picture', body: { photo: 'https://evil.example/x.jpg' } },
    { id: 'a', kind: 'note', body: { clip: 'data:video/mp4;base64,AAAA' } }, { id: 'a', kind: 'number', body: { number: 'javascript:alert(1)' } },
    { id: 'a', kind: 'prank', body: { kind: 'constructor' }, to: 'yash' }, null, [], 'thing',
  ];
  for (const thing of bad) assert.equal((await add('anjali', thing)).status, 400, JSON.stringify(thing));
  assert.equal((await add('anjali', note('x'.repeat(5000)))).status, 400);
  assert.equal((await add('anjali', { id: 'big', kind: 'picture', body: { photo: `data:image/jpeg;base64,${'A'.repeat(200_001)}` } })).status, 413);
  assert.equal((await call(`{"op":"add","key":"${keys.anjali}","pad":"${'A'.repeat(300_000)}"}`)).status, 413);
  assert.equal((await call({ op: 'since', key: keys.anjali }, { 'content-length': '999999' })).status, 413);
  for (const after of [-1, 1.5, '0', 1e99]) assert.equal((await call({ op: 'since', key: keys.anjali, after })).status, 400);
  for (const body of ['', 'not json', 'null', { op: '__proto__' }, { op: 'toString' }]) assert.equal((await call(body)).status, 400);
});

test('the sounds and pictures the app makes are accepted, and so are a number and a prank', async () => {
  const { add, since } = await raichands();
  const clips = ['audio/webm;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mpeg', 'audio/ogg; codecs=opus'];
  for (const [i, type] of clips.entries()) assert.ok((await add('yash', { id: `c${i}`, kind: 'note', body: { clip: `data:${type};base64,AAAA`, seconds: 2 } })).n, type);
  assert.ok((await add('yash', { id: 'num', kind: 'number', body: { number: '+91 98765 43210' } })).n);
  assert.ok((await add('yash', { id: 'pr', kind: 'prank', to: 'rohan', body: { id: 'pr', kind: 'lizard', words: '', found: null } })).n);
  assert.equal((await since('rohan')).things.length, 6);
  assert.equal((await since('dadi')).things.length, 5);
});

test('every sample story has a shape the home accepts', async () => {
  const { FAMILIES, familyOf } = await import('../src/core/families.js');
  const { check, homePeople } = await import('../src/core/homelog.js');
  for (const f of FAMILIES) for (const s of familyOf(f.id).stories) {
    const out = check({ id: s.id, kind: 'story', by: s.by, to: s.people.find(p => p !== s.by) ?? s.by, body: s }, homePeople({ family: f.id }));
    assert.ok(out.ok, `${f.id} ${s.id}: ${out.why}`);
  }
});

test('a typed-in family is cleaned like an invitation, and every part of a name counts', async () => {
  const { call } = server();
  const own = { name: 'Ours', home: 'modern', city: 'Delhi', you: { name: 'Asha', sex: 'f' }, people: [{ id: 'p0', name: 'Aunty Meena', is: 'mother' }, { id: 'p1', name: 'Vik', is: 'brother', junk: 'x' }] };
  const made = await call({ op: 'open', own, as: 'own-me' });
  assert.deepEqual(Object.keys(made.keys).sort(), ['own-me', 'p0', 'p1']);
  await call({ op: 'add', key: made.key, thing: note('Meena is baking') });
  assert.deepEqual((await call({ op: 'since', key: made.keys.p0 })).things, []);
  assert.equal((await call({ op: 'since', key: made.keys.p1 })).things.length, 1);
  for (const body of [{ own: {}, as: 'own-me' }, { own: 'x', as: 'own-me' }, { family: 'nobody', as: 'dadi' }, { family: '__proto__', as: 'dadi' },
    { family: 'raichand', as: 'constructor' }, { family: 'raichand' }, { own: { ...own, people: [null] }, as: 'own-me' }, { own: { ...own, people: [own.people[0], own.people[0]] }, as: 'own-me' }]) {
    assert.equal((await call({ op: 'open', ...body })).status, 400, JSON.stringify(body));
  }
});

test('past 400 things the oldest go, and the number to ask after stays right', async () => {
  const { add, since, redis } = await raichands();
  for (let i = 1; i <= KEEP_THINGS + 5; i++) await add('yash', { id: `t${i}`, kind: 'note', body: { text: `line ${i}` } });
  assert.equal(redis.data.get([...redis.data.keys()].find(k => k.endsWith(':log'))).length, KEEP_THINGS);
  const all = await since('dadi');
  assert.equal(all.next, 405);
  assert.equal(all.things[0].id, 't6');
  assert.deepEqual((await since('dadi', 403)).things.map(t => t.id), ['t404', 't405']);
  assert.deepEqual(await since('dadi', 405), { status: 200, next: 405, things: [] });
  assert.equal((await since('dadi', 9000)).next, 405);
});

test('big things come a page at a time, and one home cannot fill the database', async () => {
  const { add, since, redis } = await raichands();
  const photo = `data:image/jpeg;base64,${'A'.repeat(190_000)}`;
  for (let i = 1; i <= 50; i++) await add('yash', { id: `b${i}`, kind: 'picture', body: { photo } });
  const list = redis.data.get([...redis.data.keys()].find(k => k.endsWith(':log')));
  assert.ok(list.join('').length <= 8_000_000);
  const got = [];
  for (let after = 0; after < 50;) {
    const page = await since('dadi', after);
    assert.ok(JSON.stringify(page).length < 4_000_000);
    got.push(...page.things.map(t => t.id));
    after = page.next;
  }
  assert.deepEqual(got, Array.from({ length: list.length }, (_, i) => `b${51 - list.length + i}`));
});

test('a home lasts 14 days after the last thing written, and then is gone', async () => {
  const { add, since, wait, redis } = await raichands();
  await add('yash', note('one'));
  wait(13 * DAY);
  await add('yash', note('two'));
  wait(13 * DAY);
  assert.equal((await since('dadi')).things.length, 2);
  wait(2 * DAY);
  assert.equal((await since('dadi')).status, 410);
  assert.equal((await add('yash', note('three'))).status, 410);
  assert.equal([...redis.data.keys()].filter(k => redis.ends.get(k) > 28 * DAY).length, 0);
});

test('a database that fails part way answers "resting" and keeps nothing by halves', async () => {
  const { add, since, redis } = await raichands();
  redis.down = name => name === 'EVAL';
  assert.equal((await add('yash', note('lost'))).status, 503);
  assert.equal((await since('dadi')).status, 503);
  redis.down = () => false;
  assert.deepEqual(await since('dadi'), { status: 200, next: 0, things: [] });
});

test('with no database or no secret the door answers 503', async () => {
  for (const env of [{}, { ...ENV, HOME_SECRET: undefined }, { ...ENV, HOME_SECRET: 'short' }, { ...ENV, KV_REST_API_TOKEN: undefined }]) {
    assert.equal((await server(env).call({ op: 'open', family: 'raichand', as: 'dadi' })).status, 503);
  }
  const upstash = { UPSTASH_REDIS_REST_URL: 'https://r.example', UPSTASH_REDIS_REST_TOKEN: 't', HOME_SECRET: ENV.HOME_SECRET };
  assert.equal((await server(upstash).call({ op: 'open', family: 'raichand', as: 'dadi' })).status, 200);
});

test('online, one address opens five homes an hour, on however many servers, and only this site may call', async () => {
  process.env.VERCEL = '1';
  try {
    const { redis, wait } = server();
    const open = (ip, origin = 'https://ghar.example') => homeApi({ env: ENV, send: redis.fetch })(new Request('https://ghar.example/api/home', { method: 'POST', headers: { origin, host: 'ghar.example', 'x-real-ip': ip }, body: '{"op":"open","family":"raichand","as":"dadi"}' })).then(r => r.status);
    assert.equal(await open('9.9.9.9', 'https://other.example'), 403);
    for (let i = 0; i < 5; i++) assert.equal(await open('9.9.9.9'), 200);
    assert.equal(await open('9.9.9.9'), 429);
    assert.equal(await open('8.8.8.8'), 200);
    wait(3600_001);
    const seen = [...redis.data.keys()].filter(k => k.startsWith('opened:'));
    assert.ok(seen.every(k => !k.includes('9.9.9.9')));
  } finally { delete process.env.VERCEL; }
});

// ---- the family door: one link for the whole group
const opened = async () => {
  const s = await raichands();
  const { door } = await s.call({ op: 'open', family: 'raichand', as: 'anjali' });
  const seats = async (d = door) => s.call({ op: 'seats', door: d });
  const claim = (as, d = door) => s.call({ op: 'claim', door: d, as });
  const free = async () => (await seats()).seats.filter(x => !x.taken).map(x => x.id);
  return { ...s, door, seats, claim, free };
};

test('the door lists seats and nothing else, and the one who opened the home is already in', async () => {
  const { door, seats } = await opened();
  assert.match(door, /^f\.[a-f0-9]{32}\.[\w-]{22}$/);
  const got = await seats();
  assert.deepEqual(Object.keys(got).sort(), ['family', 'from', 'seats', 'status']);
  assert.equal(got.from, 'anjali');
  assert.deepEqual(got.seats.filter(x => x.taken).map(x => x.id), ['anjali']);
  assert.ok(got.seats.every(x => Object.keys(x).join() === 'id,taken'));
  const own = { name: 'The Raos', home: 'modern', city: 'Delhi', you: { name: 'Asha', sex: 'f', city: 'Delhi' }, people: [{ id: 'p1', name: 'Meera', is: 'mother', city: 'Delhi' }] };
  const { call } = server();
  const typed = await call({ op: 'open', own, as: 'own-me' });
  const theirs = await call({ op: 'seats', door: typed.door });
  assert.equal(theirs.own.you.name, 'Asha');
  assert.deepEqual(theirs.seats, [{ id: 'own-me', taken: true }, { id: 'p1', taken: false }]);
});

test('claiming a seat gives that person’s key, once', async () => {
  const { claim, free, call } = await opened();
  const got = await claim('rohan');
  assert.deepEqual(readKey(got.key, ENV.HOME_SECRET).person, 'rohan');
  assert.ok((await call({ op: 'since', key: got.key, after: 0 })).status === 200);
  assert.deepEqual(await claim('rohan'), { status: 409, error: 'taken' });
  assert.deepEqual(await claim('anjali'), { status: 409, error: 'taken' });
  assert.ok(!(await free()).includes('rohan'));
  assert.equal((await claim('nobody')).status, 400);
  assert.equal((await claim('__proto__')).status, 400);
  assert.equal((await claim(undefined)).status, 400);
});

test('of many claims of one seat at the same moment, exactly one wins', async () => {
  const { claim } = await opened();
  const all = await Promise.all([...Array(8)].map(() => claim('dadi')));
  assert.equal(all.filter(x => x.status === 200).length, 1);
  assert.equal(all.filter(x => x.status === 409 && x.error === 'taken' && !x.key).length, 7);
});

test('a personal link marks its seat the first time it is used', async () => {
  const s = server();
  const { keys, door } = await s.call({ op: 'open', family: 'raichand', as: 'anjali' });
  const taken = async () => (await s.call({ op: 'seats', door })).seats.filter(x => x.taken).map(x => x.id).sort();
  assert.deepEqual(await taken(), ['anjali']);
  await s.call({ op: 'since', key: keys.dadi, after: 0 });
  assert.deepEqual(await taken(), ['anjali', 'dadi']);
  assert.equal((await s.call({ op: 'claim', door, as: 'dadi' })).status, 409);
});

test('who is in is told to a member who asks, and to nobody who does not', async () => {
  const s = server();
  const { key, keys, door } = await s.call({ op: 'open', family: 'raichand', as: 'anjali' });
  assert.deepEqual(await s.call({ op: 'since', key, after: 0 }), { status: 200, next: 0, things: [] });
  await s.call({ op: 'claim', door, as: 'rohan' });
  assert.deepEqual((await s.call({ op: 'since', key, after: 0, who: true })).in.sort(), ['anjali', 'rohan']);
  assert.deepEqual((await s.call({ op: 'since', key: keys.dadi, after: 0, who: true })).in.sort(), ['anjali', 'dadi', 'rohan']);
});

test('a door can never read, send, open the agent key, or pass for a person or an agent', async () => {
  const { door, call, keys } = await opened();
  const home = door.split('.')[1], seal = door.split('.')[2];
  assert.equal(readKey(door, ENV.HOME_SECRET), null);
  assert.equal(readAgentKey(door, ENV.HOME_SECRET), null);
  const asKeys = [door, `${home}.anjali.${seal}`, `a.${home}.anjali.1.${seal}`, `${home}.door.${seal}`];
  for (const key of asKeys) {
    for (const body of [{ op: 'since', key, after: 0 }, { op: 'add', key, thing: note('hello') }, { op: 'agent', key }]) {
      assert.deepEqual(await call(body), { status: 403, error: 'bad key' }, `${body.op} with ${key}`);
    }
    assert.equal((await call({ op: 'since', door: key, after: 0 })).status, 403);
  }
  // Nor does a person's key, or an agent's, open the door.
  const made = await call({ op: 'agent', key: keys.anjali });
  for (const other of [keys.anjali, made.key]) {
    assert.equal(readDoor(other, ENV.HOME_SECRET), null);
    for (const op of ['seats', 'claim']) assert.deepEqual(await call({ op, door: other, key: other, as: 'rohan' }), { status: 403, error: 'bad key' });
  }
});

test('a changed, shortened, lengthened or made-up door is refused', async () => {
  const { door, call } = await opened();
  const [, home, seal] = door.split('.');
  const bad = [door.slice(0, -1) + (door.endsWith('A') ? 'B' : 'A'), door.slice(0, -1), `${door}A`, `f.${'0'.repeat(32)}.${seal}`, `g.${home}.${seal}`, `${home}.${seal}`,
    doorFor(home, 'y'.repeat(43)), `f.${home}.${'é'.repeat(22)}`, '', 'f..', null, 7, { door }, [door], door.repeat(100)];
  for (const d of bad) for (const op of ['seats', 'claim']) assert.deepEqual(await call({ op, door: d, as: 'rohan' }), { status: 403, error: 'bad key' }, `${op} ${JSON.stringify(d)?.slice(0, 60)}`);
});

test('seats end with the home, and a door to an ended home says it is gone', async () => {
  const { claim, seats, call, wait, redis, door } = await opened();
  await claim('rohan');
  const meta = `home:${door.split('.')[1]}:meta`;
  assert.equal(redis.ends.get(meta), redis.ends.get(`home:${door.split('.')[1]}`));
  wait(14 * DAY + 1);
  assert.deepEqual(await seats(), { status: 410, error: 'gone' });
  assert.deepEqual(await claim('dadi'), { status: 410, error: 'gone' });
  assert.equal(redis.data.has(meta) && redis.ends.get(meta) > 14 * DAY + 1, false);
});

test('with no database a door gets 503, like everything else', async () => {
  const { call } = server({});
  const door = doorFor('0'.repeat(32), ENV.HOME_SECRET);
  for (const op of ['seats', 'claim']) assert.deepEqual(await call({ op, door, as: 'dadi' }), { status: 503, error: 'not set up' });
});

test('a claim whose answer was lost is given again to the same phone, and to no other', async () => {
  const { door, call, seats } = await opened();
  const claim = (as, token) => call({ op: 'claim', door, as, ...(token && { token }) });
  const mine = 'a'.repeat(48), theirs = 'b'.repeat(48);
  const first = await claim('rohan', mine);
  assert.equal(first.status, 200);
  assert.deepEqual(await claim('rohan', mine), first);
  for (const token of [theirs, undefined, 'short', mine.toUpperCase(), '1']) assert.deepEqual(await claim('rohan', token), { status: 409, error: 'taken' }, String(token));
  // Seats nobody claimed with a token, the starter's among them, are never handed out again.
  for (const token of [mine, '1', undefined]) assert.equal((await claim('anjali', token)).status, 409);
  assert.ok(!JSON.stringify(await seats()).includes(mine));
  const race = await Promise.all([claim('dadi', mine), claim('dadi', theirs)]);
  assert.deepEqual(race.map(x => x.status).sort(), [200, 409]);
});

test('a video of one’s own reaches the person it is for, and nobody else', async () => {
  const film = readFileSync(new URL('./videos/live.webm', import.meta.url)).toString('base64');
  const { keys, call } = await raichands(), put = (who, more = {}) => call({ op: 'film', key: keys[who], id: 'film-0001', to: 'dadi', type: 'video/webm', data: film, ...more });
  assert.equal((await put('rahul')).status, 200);
  assert.equal((await put('rahul')).status, 200, 'sent again after a lost answer');
  assert.equal((await put('yash')).status, 400, 'written over by somebody else');
  const see = who => call({ op: 'seefilm', key: keys[who], id: 'film-0001' });
  assert.equal((await see('dadi')).data, film);
  assert.equal((await see('rahul')).status, 200);
  for (const who of ['anjali', 'yash']) assert.equal((await see(who)).status, 404);
  assert.equal((await call({ op: 'seefilm', key: keys.dadi, id: '../home' })).status, 404);
  const long = readFileSync(new URL('./videos/long.mp4', import.meta.url)).toString('base64');
  assert.equal((await put('rahul', { id: 'film-0002', type: 'video/mp4', data: long })).status, 413);
  for (const bad of [{ id: 'a/b' }, { to: 'nobody' }, { type: 'text/html' }, { data: 'bm90IGEgdmlkZW8=' }, { data: 7 }]) assert.equal((await put('rahul', { id: 'film-0003', ...bad })).status, 400);
  // The note that names it is taken in, and a strange one is not.
  const leave = video => call({ op: 'add', key: keys.rahul, thing: note('A video hello from Rahul.', { to: 'dadi', body: { text: 'A video hello from Rahul.', video, private: true } }) });
  assert.equal((await leave('own:film-0001')).status, 200);
  assert.equal((await leave('beae91f9-2525-4d11-94ea-fbbad8555049')).status, 200);
  assert.equal((await leave('javascript:alert(1)')).status, 400);
  assert.equal((await leave('https://evil.example/x.mp4')).status, 400);
  // Eight a day from one home.
  for (let i = 0; i < 7; i++) await put('rahul', { id: `more-${i}xx` });
  assert.equal((await put('rahul', { id: 'one-too-many' })).status, 429);
});
