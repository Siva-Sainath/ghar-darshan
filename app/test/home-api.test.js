import test from 'node:test';
import assert from 'node:assert/strict';
import { homeApi } from '../api/home.js';
import { ADD, SINCE, KEEP_THINGS } from '../api/_store.js';
import { SWAP } from '../api/_spend.js';
import { keyFor, readKey } from '../api/_key.js';

// A Redis in memory behind a stand-in for fetch, speaking the REST shape. Each script is played here in
// JavaScript, one command at a time and never two at once, as the real database runs them.
function fakeRedis(clock = () => 0) {
  const data = new Map(), ends = new Map();
  const live = k => { if (ends.has(k) && ends.get(k) <= clock()) { data.delete(k); ends.delete(k); } return data.get(k); };
  const make = (k, empty) => live(k) ?? (data.set(k, empty()), data.get(k));
  const expire = (k, s) => { if (live(k) !== undefined) ends.set(k, clock() + s * 1000); };
  const run = {
    GET: k => live(k) ?? null,
    SET(k, v, ...opts) {
      if (opts.includes('NX') && live(k) !== undefined) return null;
      data.set(k, String(v)); ends.delete(k);
      if (opts.includes('EX')) expire(k, Number(opts[opts.indexOf('EX') + 1]));
      return 'OK';
    },
    INCR(k) { const n = Number(live(k) ?? 0) + 1; data.set(k, String(n)); return n; },
    HGET: (k, f) => live(k)?.get(f) ?? null,
    EVAL(script, count, ...rest) {
      const keys = rest.slice(0, count), args = rest.slice(count).map(String);
      if (script === SWAP) return (live(keys[0]) ?? '') === args[0] ? (data.set(keys[0], args[1]), 1) : 0;
      if (script === ADD) {
        const [family, log, meta, ids] = keys, [sent, thing, most, bytes, seconds, ...refs] = args;
        if (live(family) === undefined) return -1;
        const known = make(ids, () => new Map());
        if (known.has(sent)) return Number(known.get(sent));
        const count_ = make(meta, () => new Map()), list = make(log, () => []), n = Number(count_.get('n') ?? 0) + 1;
        let size = Number(count_.get('bytes') ?? 0) + Buffer.byteLength(thing);
        list.push(thing);
        known.set(sent, String(n));
        for (let i = 0; i < refs.length; i += 2) if (!known.has(refs[i])) known.set(refs[i], refs[i + 1]);
        while (list.length > Number(most) || (size > Number(bytes) && list.length > 1)) size -= Buffer.byteLength(list.shift());
        count_.set('n', String(n)); count_.set('bytes', String(size));
        for (const k of keys) expire(k, Number(seconds));
        return n;
      }
      if (script === SINCE) {
        const [family, log, meta] = keys, [after, budget] = args.map(Number);
        if (live(family) === undefined) return null;
        const n = Number(live(meta)?.get('n') ?? 0), list = live(log) ?? [], first = n - list.length + 1, out = [];
        let at = Math.max(Math.min(after, n) + 1, first), size = 0;
        for (; at <= n; at++) {
          const thing = list[at - first];
          if (out.length && size + Buffer.byteLength(thing) > budget) break;
          out.push(thing); size += Buffer.byteLength(thing);
        }
        return [at - 1, out];
      }
      throw new Error('a script this fake does not know');
    },
  };
  const fake = {
    data, ends, calls: [], down: () => false,
    async fetch(url, init) {
      const [name, ...args] = JSON.parse(init.body);
      fake.calls.push([name, ...args]);
      await null;
      if (fake.down(name, args)) throw new Error('down');
      return new Response(JSON.stringify({ result: run[name](...args) }), { status: 200 });
    },
  };
  return fake;
}
const ENV = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
const DAY = 86400_000;

function server(env = ENV) {
  let now = 0;
  const redis = fakeRedis(() => now), handle = homeApi({ env, send: redis.fetch });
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
  assert.deepEqual((await since('rahul')).things, []);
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
