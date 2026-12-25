import test from 'node:test';
import assert from 'node:assert';
import { notice, kindOfNote } from '../src/core/notify.js';
import { familyOf } from '../src/core/families.js';

const member = familyOf('raichand').people.find(p => p.id === 'rahul');   // quiet 22:30 to 07:00
const on = { broadcast: true, voice: true, gift: true, together: false, goodtime: false };
const evening = new Date(2026, 11, 26, 19, 0);
const go = extra => notice({ kind: 'voice', data: { name: 'Dadi' }, on, member, now: evening, ...extra });

test('a kind that is on says its own words', () => {
  assert.deepStrictEqual(go(), { title: 'Dadi left you a voice note', body: 'It\'s waiting on the balcony.', tag: 'ghar-voice' });
  assert.match(go({ kind: 'broadcast', data: { count: 3, name: 'Poo' } }).body, /3 from home.*Poo/);
});

test('each kind is off by itself', () => {
  assert.strictEqual(go({ on: { ...on, voice: false } }), null);
  assert.ok(go({ on: { ...on, gift: false } }));
  assert.strictEqual(go({ kind: 'together' }), null);
});

test('never more than two a day', () => {
  const earlier = [evening.getTime() - 3_600_000, evening.getTime() - 60_000];
  assert.strictEqual(go({ sent: earlier }), null);
  assert.ok(go({ sent: earlier.slice(1) }));
  assert.ok(go({ sent: earlier.map(t => t - 86_400_000) }));
});

test('nothing in quiet hours', () => {
  for (const [h, m] of [[23, 0], [2, 0], [6, 59]]) assert.strictEqual(go({ now: new Date(2026, 11, 26, h, m) }), null);
  assert.ok(go({ now: new Date(2026, 11, 26, 7, 0) }));
});

test('what someone wrote is never in the text', () => {
  const note = { text: 'Today was hard.', private: true };
  const out = go({ kind: kindOfNote(note), data: { name: 'Rahul', text: note.text } });
  assert.ok(!JSON.stringify(out).includes('hard'));
  assert.strictEqual(go({ data: {} }), null);
});
