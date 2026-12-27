// The question of the day: its date, its list, and when the family's answers may go on the news.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayIn, dayBefore, questionFor, familyPart } from '../src/core/daily.js';
import { createDirector } from '../src/core/director.js';
import questions from '../src/data/daily.json' with { type: 'json' };

const D = '2026-12-27';
const said = (from, about = [], more = {}) => ({ day: D, from, about, text: `${from} says`, at: from.length, ...more });

test('one day by India’s clock, a question for each, and about twenty before one comes round', () => {
  assert.equal(dayIn(Date.parse('2026-12-27T18:29:00Z')), D);
  assert.equal(dayIn(Date.parse('2026-12-27T18:31:00Z')), '2026-12-28');
  assert.equal(dayBefore('2027-01-01'), '2026-12-31');
  assert.equal(questions.length, 20);
  assert.equal(new Set(Array.from({ length: 20 }, (_, i) => questionFor(dayIn(Date.parse(D) + i * 86400_000)))).size, 20);
});

test('the family answers go on the news after three, or everyone, and only once you have', () => {
  const part = (answers, joined, audience = ['rahul']) => familyPart({ answers, day: D, me: 'rahul', joined, audience });
  const three = [said('rahul'), said('dadi'), said('yash')];
  assert.equal(part(three.slice(1).concat(said('maa')), []), null);
  assert.equal(part(three.slice(0, 2), ['rahul', 'dadi', 'yash']), null);
  assert.equal(part([said('rahul')], ['rahul']), null);
  assert.equal(part(three.slice(0, 2), ['rahul', 'dadi']).voices.length, 2);
  assert.equal(part(three, ['rahul', 'dadi', 'yash', 'anjali']).voices.length, 3);
  assert.equal(part(three.map(a => ({ ...a, day: '2026-12-26' })), []), null);
});

test('nobody in the room hears an answer about themselves', () => {
  const answers = [said('rahul'), said('dadi', ['yash']), said('maa')];
  const by = audience => familyPart({ answers, day: D, me: 'rahul', audience }).voices.map(v => v.by).sort();
  assert.deepEqual(by(['rahul']), ['dadi', 'maa', 'rahul']);
  assert.deepEqual(by(['rahul', 'yash']), ['maa', 'rahul']);
});

test('on air it plays each recording once, after the stories, and Next moves past it', async () => {
  const part = familyPart({ answers: [said('rahul', [], { clip: 'data:audio/webm;base64,AA', seconds: 1 }), said('dadi'), said('maa')], day: D, me: 'rahul', audience: ['rahul'] });
  const played = [];
  const members = ['rahul', 'dadi', 'maa'].map(id => ({ id, name: id, prefs: {} }));
  const director = createDirector({
    say: async line => { played.push(line.clip ?? line.text); },
    wait: async () => {},
    context: () => ({ audience: ['rahul'], members, stories: [], tapes: [], state: { yes: {}, off: [] }, desk: { open: { text: 'Good evening.' }, end: { text: 'Goodnight.' }, none: { text: 'No news.' } }, extra: () => part }),
  });
  await director.start();
  assert.deepEqual(played.slice(0, 2), ['Good evening.', `The family answers. ${part.anchor}`]);
  assert.ok(played.includes('data:audio/webm;base64,AA') && played.includes('dadi says: dadi says') && played.includes('maa says: maa says'));
  assert.equal(played.filter(x => x === 'data:audio/webm;base64,AA').length, 1);
});
