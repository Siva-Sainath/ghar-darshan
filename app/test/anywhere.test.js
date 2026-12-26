import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSISTANTS, waitingTitle, WAITED, waitingFor, keepWaiting, chosen, covered, curlFor, PLACEHOLDER } from '../src/core/anywhere.js';
import { answerWords, failureWords } from '../src/core/sending.js';
import { raichands, ALL } from './raichand-server.js';

test('every listed app has steps, an honest status and a link to a page', () => {
  assert.deepEqual(ASSISTANTS.map(a => a.name), ['Claude', 'Grok Bot', 'ChatGPT', 'Muse', 'Claude Duet', 'Instinct']);
  for (const a of ASSISTANTS) {
    assert.ok(a.steps.length && a.steps.every(s => s.length > 10), a.name);
    assert.ok(a.status.length > 15, a.name);
    assert.match(a.link.href, /^https:\/\/[\w.-]+\//, a.name);
    assert.ok(a.link.label, a.name);
    // Nobody here has run one of them, so no line may say it was tested.
    assert.doesNotMatch(a.status, /we tested|we have tried it|tested by us/i, a.name);
  }
});

test('the address is shown with its key covered, and the example never holds a key', () => {
  assert.equal(covered('https://x.example/api/agent?key=a.secret.rahul.1.seal'), 'https://x.example/api/agent?key=••••••••');
  assert.ok(curlFor('https://x.example').includes(`Bearer ${PLACEHOLDER}`));
});

const PRIVATE = 'I have a doctor’s appointment, the blood report came';

test('private news waits for its sender alone, and is kept once on their phone', async () => {
  const { say, log, read } = await raichands();
  const out = await say('rahul', PRIVATE);
  assert.equal(out.status, 'waiting');
  const mine = await log('rahul');
  assert.deepEqual(mine.map(t => t.kind), ['held']);
  for (const other of ALL.filter(p => p !== 'rahul')) {
    assert.deepEqual(await log(other), [], other);
    assert.ok(!JSON.stringify(await read(other)).match(/blood report/), other);
  }
  // It arrives, and arrives again: still one.
  let held = keepWaiting([], [], mine[0], 'rahul');
  held = keepWaiting(held, [], mine[0], 'rahul');
  assert.equal(held.length, 1);
  assert.deepEqual({ ...held[0], id: 0, at: 0 }, { id: 0, at: 0, from: 'rahul', text: PRIVATE, via: 'shortcut', why: 'sensitive' });
  // Somebody else's waiting news is never taken in, and from another seat it is not shown.
  assert.deepEqual(keepWaiting([], [], mine[0], 'dadi'), []);
  assert.equal(waitingFor(held, 'dadi').length, 0);
  assert.equal(waitingFor(held, 'rahul').length, 1);
  // After a choice it does not come back, however often the server sends it.
  const after = chosen(held, [], held[0].id);
  assert.deepEqual(after.held, []);
  assert.deepEqual(keepWaiting(after.held, after.settled, mine[0], 'rahul'), []);
});

test('each way in is named, and each reason has a plain sentence', () => {
  assert.equal(waitingTitle('claude'), 'Your Claude wants to tell the family:');
  assert.equal(waitingTitle('other'), 'Your phone wants to tell the family:');
  assert.equal(waitingTitle('whatsapp'), 'From your WhatsApp, waiting for you:');
  for (const why of ['sensitive', 'unsure', 'unread']) assert.ok(WAITED[why], why);
});

test('the sending page says what really happened', () => {
  assert.equal(answerWords({ status: 'on air', headline: 'Rahul made dal' }).title, 'On air');
  assert.equal(answerWords({ status: 'waiting' }).title, 'Waiting for your yes, in the app');
  assert.equal(answerWords({ status: 'sent', headline: 'A note for Dadi' }).title, 'Sent to Dadi');
  assert.deepEqual(answerWords({ status: 'refused', why: 'Unkind words are not read out.' }), { tone: 'no', title: 'Not sent', why: 'Unkind words are not read out.' });
  assert.match(failureWords(0), /No internet/);
  assert.match(failureWords(503), /resting/);
  assert.match(failureWords(429), /Too many/);
});
