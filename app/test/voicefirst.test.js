// Voice first: what arrives waits its turn, two voices at once both arrive, and the server says one order to all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeApi } from '../api/home.js';
import { redisFor } from './redis.js';
import { createFloor, watchPlayers } from '../src/voice/floor.js';
import { createDirector } from '../src/core/director.js';
import { familyOf } from '../src/core/families.js';

const raichand = familyOf('raichand');
const sent = (id, more = {}) => ({ id, by: 'dadi', people: ['dadi'], topics: ['food'], show: 'matchbox', headline: id, anchor: `${id}.`, ask: '', audio: {}, source: `${id} words`, sent: true, ...more });
const tick = () => new Promise(r => setImmediate(r));
async function until(what) { for (let i = 0; i < 2000; i++) { if (what()) return; await tick(); } assert.fail('never happened'); }
function house({ say = async () => {} } = {}) {
  const told = [], cued = [], floor = createFloor();
  const director = createDirector({
    say, floor, wait: tick, cue: name => cued.push(name),
    context: () => ({ audience: ['rahul'], members: raichand.people, stories: [], tapes: [], state: { yes: {}, off: [] }, desk: raichand.desk, onAired: s => told.push(s.id) }),
  });
  return { director, floor, told, cued };
}
// The news is on, with nothing left to tell.
async function on(h) {
  h.director.start();
  await until(() => h.director.get().at === 'idle');
}

test('what arrives while somebody is recording waits, and then plays in the order it came', async () => {
  const h = house();
  await on(h);
  const done = h.floor.take(), also = h.floor.take();
  assert.ok(h.director.breaking(sent('m-a')));
  assert.ok(h.director.breaking(sent('m-b')));
  for (let i = 0; i < 20; i++) await tick();
  assert.equal(h.director.get().at, 'idle');
  assert.deepEqual(h.told, []);
  assert.deepEqual(h.director.get().waiting.map(s => s.id), ['m-a', 'm-b']);
  done();
  done();
  for (let i = 0; i < 20; i++) await tick();
  assert.deepEqual(h.told, [], 'somebody else still has the floor');
  also();
  await until(() => h.told.length === 2);
  assert.deepEqual(h.told, ['m-a', 'm-b']);
});

test('what is queued behind a story does not start while somebody has the floor', async () => {
  let finish;
  const h = house({ say: line => (line.text === 'm-first.' ? new Promise(done => { finish = done; }) : Promise.resolve()) });
  await on(h);
  h.director.breaking(sent('m-first'));
  await until(() => finish);
  h.director.breaking(sent('m-next'));
  const done = h.floor.take();
  finish();
  for (let i = 0; i < 50; i++) await tick();
  assert.equal(h.director.get().story.id, 'm-first');
  assert.deepEqual(h.told, ['m-first']);
  done();
  await until(() => h.told.length === 2);
  assert.deepEqual(h.told, ['m-first', 'm-next']);
});

test('an arrival never cuts into a family voice on the set', async () => {
  let finish, aborted = false;
  const h = house({ say: (line, signal) => (line.clip === 'data:audio/dadi' ? new Promise(done => { finish = done; signal.addEventListener('abort', () => { aborted = true; done(); }); }) : Promise.resolve()) });
  await on(h);
  h.director.play(sent('m-voice', { clip: 'data:audio/dadi' }));
  await until(() => h.director.get().beat === 'voice');
  assert.ok(h.director.breaking(sent('m-a')));
  assert.ok(h.director.breaking(sent('m-b')));
  // The voice itself holds the floor, and letting go of it starts nothing early.
  h.floor.take()();
  for (let i = 0; i < 20; i++) await tick();
  assert.equal(h.director.get().story.id, 'm-voice');
  assert.equal(aborted, false);
  finish();
  await until(() => h.told.length === 3);
  assert.deepEqual(h.told, ['m-voice', 'm-a', 'm-b']);
});

test('with the news off, letting go of the floor starts nothing', async () => {
  const h = house();
  const done = h.floor.take();
  h.director.breaking(sent('m-a'));
  done();
  assert.equal(h.director.get().at, 'off');
  assert.deepEqual(h.director.get().waiting.map(s => s.id), ['m-a']);
});

test('a recording being listened to on the page holds the floor until it stops, however it stops', () => {
  const floor = createFloor(), doc = new EventTarget();
  watchPlayers(doc, floor);
  for (const how of ['pause', 'ended', 'emptied', 'error']) {
    const player = Object.assign(new EventTarget(), { tagName: 'AUDIO' });
    // Media events do not bubble, so the page hears them on the way down, with the player as their target.
    const play = () => { const e = new Event('play'); Object.defineProperty(e, 'target', { value: player }); doc.dispatchEvent(e); };
    play();
    play();
    assert.equal(floor.taken(), true);
    player.dispatchEvent(new Event(how));
    assert.equal(floor.taken(), false, how);
  }
});

test('two people send voice at the same moment: both arrive, once each, in one order for every phone', async () => {
  const redis = redisFor(), handle = homeApi({ env: { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 't', HOME_SECRET: 'x'.repeat(43) }, send: redis.fetch });
  const call = async body => (await handle(new Request('https://ghar.example/api/home', { method: 'POST', body: JSON.stringify(body) }))).json();
  const { keys } = await call({ op: 'open', family: 'raichand', as: 'rahul' });
  const voice = who => ({ op: 'add', key: keys[who], thing: { id: `v-${who}`, kind: 'picture', body: { id: `v-${who}`, words: 'Good morning', clip: `data:audio/webm;base64,${who}AAAA` } } });
  const [a, b] = await Promise.all([call(voice('rahul')), call(voice('dadi'))]);
  assert.deepEqual([a.n, b.n].sort(), [1, 2]);
  // Sent again because the answer was lost: the same number, and nothing new.
  assert.deepEqual(await Promise.all([call(voice('rahul')), call(voice('dadi'))]), [a, b]);
  const heard = [];
  for (const who of ['yash', 'nandini', 'anjali', 'yash']) {
    const got = await call({ op: 'since', key: keys[who], after: 0, who: true });
    heard.push(got.things.map(t => t.id).join());
    assert.equal(got.things.length, 2);
  }
  assert.equal(new Set(heard).size, 1);
});
