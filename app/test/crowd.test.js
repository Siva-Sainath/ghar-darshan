// Many families at once, on a real Redis with the real scripts: 12 families of 6 phones, all talking together.
// It needs redis-server on this machine and is skipped where there is none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { connect } from 'node:net';
import { homeApi } from '../api/home.js';
import { familyOf } from '../src/core/families.js';
import { dayIn } from '../src/core/daily.js';

const PORT = 6411, FAMILIES = 12, LINES = 5;
const there = spawnSync('redis-server', ['--version']).status === 0;

// One connection that speaks to Redis itself, behind the REST shape the server uses.
function redisWire() {
  const socket = connect(PORT, '127.0.0.1'), waiting = [];
  let left = Buffer.alloc(0);
  const parse = at => {
    const end = left.indexOf('\r\n', at);
    if (end < 0) return null;
    const kind = String.fromCharCode(left[at]), text = left.toString('utf8', at + 1, end), next = end + 2;
    if (kind === '+') return [text, next];
    if (kind === '-') return [{ error: text }, next];
    if (kind === ':') return [Number(text), next];
    const n = Number(text);
    if (n < 0) return [null, next];
    if (kind === '$') return left.length < next + n + 2 ? null : [left.toString('utf8', next, next + n), next + n + 2];
    const list = [];
    for (let i = 0, p = next; ; i++) { if (i === n) return [list, p]; const one = parse(p); if (!one) return null; list.push(one[0]); p = one[1]; }
  };
  socket.on('data', more => {
    left = Buffer.concat([left, more]);
    for (let one = left.length && parse(0); one; one = left.length ? parse(0) : null) { left = left.subarray(one[1]); waiting.shift()(one[0]); }
  });
  const fetch = (url, init) => new Promise(done => {
    const words = JSON.parse(init.body).map(String);
    waiting.push(got => done(new Response(JSON.stringify(got?.error ? { error: got.error } : { result: got }))));
    socket.write(`*${words.length}\r\n${words.map(w => `$${Buffer.byteLength(w)}\r\n${w}\r\n`).join('')}`);
  });
  return { fetch, close: () => socket.destroy() };
}
const up = () => new Promise((done, fail) => { const s = connect(PORT, '127.0.0.1'); s.on('connect', () => { s.destroy(); done(); }); s.on('error', fail); });

test('12 families of 6 phones talk at once: nothing is lost, doubled or heard next door, and nobody hears about themselves', { skip: !there }, async () => {
  const server = spawn('redis-server', ['--port', PORT, '--save', '', '--appendonly', 'no', '--bind', '127.0.0.1'], { stdio: 'ignore' });
  let wire;
  try {
    for (let go = 0; go < 50; go++) { try { await up(); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    wire = redisWire();
    const env = { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) };
    const handle = homeApi({ env, send: wire.fetch });
    const ask = async body => { const r = await handle(new Request('https://ghar.example/api/home', { method: 'POST', body: JSON.stringify(body) })); return { status: r.status, ...await r.json() }; };
    const people = familyOf('raichand').people.map(p => p.id).slice(0, 6);
    // Every other family is one that was typed in, all of them with the very same names.
    const own = { name: 'The Raos', home: 'modern', city: 'Delhi', you: { name: 'Asha', sex: 'f', city: 'Delhi' }, people: ['mother', 'father', 'sister', 'brother', 'friend'].map((is, i) => ({ id: `p${i + 1}`, name: ['Meera', 'Suresh', 'Kavya', 'Nikhil', 'Farah'][i], is, city: 'Delhi' })) };
    const homes = await Promise.all([...Array(FAMILIES)].map((_, n) => ask(n % 2 ? { op: 'open', own, as: 'own-me' } : { op: 'open', family: 'raichand', as: 'rahul' })));
    for (const h of homes) assert.equal(h.status, 200);
    // Half the families (one of each kind in every four) come in by the family link: everybody taps their name at the
    // same moment, and two phones tap the very same one. Exactly one of the two gets it.
    const linked = n => n % 4 >= 2;
    const joined = await Promise.all(homes.map(async (h, n) => {
      const ids = n % 2 ? Object.keys(h.keys) : people;
      if (!linked(n)) return ids.map(id => ({ n, id, key: h.keys[id] }));
      const starter = n % 2 ? 'own-me' : 'rahul', others = ids.filter(id => id !== starter);
      const token = (id, i) => `${h.door.slice(2, 26)}-${id}-${i}`;
      const tries = await Promise.all(others.flatMap(id => [[id, 0], [id, 1]]).map(async ([as, i]) => ({ as, i, ...await ask({ op: 'claim', door: h.door, as, token: token(as, i) }) })));
      for (const id of others) {
        const two = tries.filter(t => t.as === id);
        assert.deepEqual(two.map(t => t.status).sort(), [200, 409], `home ${n}, ${id}: exactly one wins`);
        // Its answer lost, the winner asks again and gets the same key; the other still does not.
        const again = await Promise.all(two.map(t => ask({ op: 'claim', door: h.door, as: id, token: token(id, t.i) })));
        assert.deepEqual(again.map(x => x.key), two.map(t => t.key));
      }
      const seats = (await ask({ op: 'seats', door: h.door })).seats;
      assert.deepEqual(seats.filter(s => s.taken).map(s => s.id).sort(), [...ids].sort());
      return [{ n, id: starter, key: h.key }, ...others.map(id => ({ n, id, key: tries.find(t => t.as === id && t.status === 200).key }))];
    }));
    const phones = joined.flat().map(p => ({ ...p, after: 0, got: [] }));
    assert.equal(phones.length, FAMILIES * 6);

    const heard = async p => { const out = await ask({ op: 'since', key: p.key, after: p.after }); assert.equal(out.status, 200); p.after = out.next; p.got.push(...out.things); };
    const say = async (p, i) => {
      const about = phones.filter(q => q.n === p.n && q.id !== p.id)[i % 5].id, words = `home ${p.n} line ${i} from ${p.id}`;
      const thing = { id: `s${i}`, kind: 'story', at: Date.now(), body: { id: `s${i}-${p.id}`, headline: words, anchor: words, people: [p.id, about] } };
      // Sent twice at the same moment, as a phone on a bad line does.
      const [a, b] = await Promise.all([ask({ op: 'add', key: p.key, thing }), ask({ op: 'add', key: p.key, thing })]);
      assert.equal(a.status, 200, a.error); assert.equal(a.n, b.n, 'one number for one thing');
      return { n: p.n, by: p.id, about, words };
    };
    const lines = (await Promise.all(phones.flatMap(p => [...Array(LINES)].map(async (_, i) => { const out = await say(p, i); await heardOnce(p); return out; })))).flat();
    // A phone asks one thing at a time.
    async function heardOnce(p) { p.turn = (p.turn ?? Promise.resolve()).then(() => heard(p)); return p.turn; }
    await Promise.all(phones.map(heardOnce));

    // Everybody is at home at once, each in a room, and each waves to the one beside them.
    const ROOMS = ['living', 'chai', 'kitchen', 'archive', 'pets', 'bedroom'];
    const mates = p => phones.filter(q => q.n === p.n), roomOf = p => ROOMS[mates(p).indexOf(p)], next = p => mates(p)[(mates(p).indexOf(p) + 1) % 6];
    const at = p => ask({ op: 'since', key: p.key, after: p.after, who: true, room: roomOf(p) });
    await Promise.all(phones.map(at));
    const sent = await Promise.all(phones.map(p => ask({ op: 'add', key: p.key, thing: { id: `w-${p.id}`, kind: 'wave', to: next(p).id, body: { id: `w-${p.id}` } } })));
    assert.ok(sent.every(s => s.status === 200));
    for (const [i, out] of (await Promise.all(phones.map(at))).entries()) {
      const p = phones[i];
      assert.deepEqual(out.here, Object.fromEntries(mates(p).filter(q => q !== p).map(q => [q.id, roomOf(q)])), `home ${p.n}, ${p.id}: who is here`);
      assert.deepEqual(out.waves, mates(p).filter(q => next(q) === p).map(q => q.id));
    }

    // Everybody tells one thing and answers the one before them. An answer reaches the two of them and nobody else.
    const before = p => mates(p)[(mates(p).indexOf(p) + 5) % 6];
    await Promise.all(phones.map(p => ask({ op: 'add', key: p.key, thing: { id: `news-${p.id}`, kind: 'story', body: { id: `news-${p.id}`, headline: 'The tulsi has new leaves', anchor: 'The tulsi has new leaves' } } })));
    const answered = await Promise.all(phones.map(p => { const to = before(p).id; return ask({ op: 'add', key: p.key, thing: { id: `re-${to}`, kind: 'reply', to, body: { id: `re-${to}`, storyId: `news-${to}`, text: `home ${p.n} answer from ${p.id}` } } }); }));
    assert.ok(answered.every(a => a.status === 200), JSON.stringify(answered.find(a => a.status !== 200)));
    for (const p of phones) {
      const out = await ask({ op: 'since', key: p.key, after: p.after });
      assert.deepEqual(out.things.filter(t => t.kind === 'reply').map(t => t.body.text).sort(), [p, next(p)].map(q => `home ${p.n} answer from ${q.id}`).sort(), `home ${p.n}, ${p.id}: answers`);
    }

    // Each home knows its own six are in, and only its own.
    for (const p of phones) {
      const who = await ask({ op: 'since', key: p.key, after: p.after, who: true });
      assert.deepEqual(who.in.sort(), phones.filter(q => q.n === p.n).map(q => q.id).sort());
    }

    // The day's question, in all twelve homes at once. Half of each home answers; the other half sees who has, and
    // not a word of it. Then they answer, and everybody has all six, and nobody a word from next door.
    const day = dayIn(), answering = p => ask({ op: 'add', key: p.key, thing: { id: `ans:${day}`, kind: 'answer', body: { id: `ans:${day}`, day, text: `home ${p.n} day from ${p.id}` } } });
    const peek = p => ask({ op: 'since', key: p.key, after: p.after, who: true });
    const early = phones.filter(p => mates(p).indexOf(p) < 3), late = phones.filter(p => !early.includes(p));
    assert.ok((await Promise.all(early.map(answering))).every(a => a.status === 200));
    for (const [i, out] of (await Promise.all(late.map(peek))).entries()) {
      const p = late[i];
      assert.deepEqual(out.answered.sort(), early.filter(q => q.n === p.n).map(q => q.id).sort());
      assert.equal(out.answers, undefined, `home ${p.n}, ${p.id}: sealed`);
    }
    // Answering and asking cross each other: nothing is opened for anyone who has not yet answered.
    await Promise.all(late.flatMap(p => [answering(p), peek(p).then(out => { if (out.answers) assert.ok(out.answers.some(t => t.by === p.id)); })]));
    for (const [i, out] of (await Promise.all(phones.map(peek))).entries()) {
      const p = phones[i];
      assert.deepEqual(out.answers.map(t => t.body.text).sort(), mates(p).map(q => `home ${p.n} day from ${q.id}`).sort(), `home ${p.n}, ${p.id}: the day`);
    }

    // Every phone lights its lamp at once; each home counts its own six.
    await Promise.all(phones.map(p => ask({ op: 'since', key: p.key, after: p.after, who: true, lamp: day })));
    for (const p of phones) {
      const out = await ask({ op: 'since', key: p.key, after: p.after, who: true, lamp: day });
      assert.deepEqual(out.lamps.sort(), mates(p).map(q => q.id).sort(), `home ${p.n}: lamps`);
    }

    for (const p of phones) {
      const want = lines.filter(l => l.n === p.n && (l.by === p.id || l.about !== p.id)).map(l => l.words).sort();
      assert.deepEqual(p.got.map(t => t.body.headline).sort(), want, `home ${p.n}, ${p.id}`);
    }
  } finally { wire?.close(); server.kill(); }
});
