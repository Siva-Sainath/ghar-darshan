import test from 'node:test';
import assert from 'node:assert';
import { createVoice } from '../src/voice/voice.js';

// Just enough of a browser: one audio element that plays when the test says it has.
let player, hidden = false;
const listeners = new Set();
globalThis.window = { AudioContext: class { createAnalyser() { return { connect: x => x }; } createMediaElementSource() { return { connect: x => x }; } resume() {} } };
globalThis.document = { get hidden() { return hidden; }, addEventListener: (_, f) => listeners.add(f), removeEventListener: (_, f) => listeners.delete(f) };
globalThis.Audio = class {
  constructor() { player = this; this.paused = true; this.ended = false; this.currentTime = 0; this.muted = false; this.plays = 0; }
  play() { this.paused = false; this.plays++; return Promise.resolve(); }
  pause() { this.paused = true; }
};
globalThis.fetch = async () => new Response('', { status: 500 });
const settle = () => new Promise(done => setImmediate(done));

const start = (muted = () => false) => {
  const voice = createVoice({ isMuted: muted });
  voice.unlock();
  const signal = new AbortController().signal;
  let over = false;
  voice.say({ text: 'Hello.', role: 'tara', audio: 'x' }, signal).then(() => { over = true; });
  return { voice, over: () => over };
};

test('sound off in the middle of a line silences that line, and on brings it back', async () => {
  let muted = false;
  const { voice } = start(() => muted);
  await settle();
  assert.strictEqual(player.muted, false);
  muted = true; voice.hush();
  assert.strictEqual(player.muted, true);
  muted = false; voice.hush();
  assert.strictEqual(player.muted, false);
  player.onended();
});

test('a line the browser stopped carries on when the page is looked at again', async () => {
  const { voice } = start();
  await settle();
  player.pause();
  hidden = true; listeners.forEach(f => f());
  hidden = false; listeners.forEach(f => f());
  assert.strictEqual(player.paused, false);
  player.onended();
  await settle();
  assert.strictEqual(listeners.size, 0);
});

test('a recording that never moves is given up, and the words are still waited out', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const { over } = start();
  const tick = async ms => { for (let i = 0; i < ms / 500; i++) { t.mock.timers.tick(500); await settle(); } };
  await tick(6000);
  assert.strictEqual(over(), false);
  await tick(60_000);
  assert.strictEqual(over(), true);
});
