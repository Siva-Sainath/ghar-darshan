import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/raichand.json' with { type: 'json' };
import { brief, believe, peopleFrom } from '../src/core/commands.js';
import { homeFor } from '../src/voice/ask.js';
import { decide } from '../src/core/decide.js';

const home = { members: data.people, viewer: 'rahul', family: 'raichand' };
const { people } = homeFor(data.people, 'rahul');

test('the brain is told who is at home and what the speaker calls them', () => {
  const text = brief({ people: peopleFrom(people), speaker: 'Rahul' });
  assert.match(text, /nandini: Nandini, mother, the speaker calls them maa/);
  assert.doesNotMatch(text, /^rahul:/m);
});

test('only what is on the home’s own lists is believed', () => {
  assert.equal(believe({ do: 'send_money' }, people), null);
  const out = believe({ do: 'call', person: 'the-pm', room: 'roof', reaction: 'x', then: 'call', reply: 'Ok' }, people);
  assert.deepEqual([out.person, out.room, out.reaction, out.then], [null, null, null, null]);
});

test('who and where come from the brain when the words do not name them, and two asks are both done', () => {
  const ring = decide({ words: 'I want to hear my grandmother', answer: { action: 'call', sure: 1, person: 'dadi' }, ...home });
  assert.deepEqual([ring.open, ring.params.person], ['person', 'dadi']);
  const two = decide({ words: 'see where the food is made and phone nani', answer: { action: 'walk', sure: 1, room: 'kitchen', then: { action: 'call', person: 'dadi' } }, ...home });
  assert.deepEqual([two.do, two.room, two.then.open, two.then.params.person], ['go', 'kitchen', 'person', 'dadi']);
});

test('who is ringing opens the calls, without asking the server', () => {
  assert.equal(decide({ words: 'Who is ringing?', ...home }).open, 'poo');
});

test('a second action is dropped when only one thing was asked, and a message keeps its words', () => {
  assert.equal(believe({ do: 'who', then: 'pictures' }, people, 'what has my brother been up to').then, null);
  assert.equal(believe({ do: 'walk', then: 'call' }, people, 'show me the kitchen and then ring dad').then.action, 'call');
  const tell = decide({ words: 'tell mum I reached the office', answer: { action: 'tell', sure: 1, person: 'nandini' }, ...home });
  assert.deepEqual([tell.open, tell.params.words], ['say', 'I reached the office']);
});

test('“mum and dad” is one request, and a stray brace does not lose 105B’s answer', async () => {
  assert.equal(believe({ do: 'pictures', then: 'call' }, people, 'show pictures of mum and dad').then, null);
  assert.equal(believe({ do: 'walk', then: 'call' }, people, 'go to the kitchen and call Dadi').then.action, 'call');
  const { objectIn } = await import('../api/_sarvam.js');
  assert.deepEqual(objectIn('a { b ```json\n{"do":"news"}\n```'), { do: 'news' });
  assert.equal(objectIn('no object here'), null);
});
