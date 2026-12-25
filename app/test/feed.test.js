import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import { feedFor, peopleIn, isNews, needsYes } from '../src/core/feed.js';

test('nobody gets a story that is by them or names them', () => {
  for (const viewer of data.people)
    for (const s of feedFor(viewer.id, [...data.stories, ...data.tapes])) assert.ok(s.by !== viewer.id && !s.people.includes(viewer.id), `${viewer.id} got ${s.id}`);
});

test('family words hide a story from that person', () => {
  assert.deepStrictEqual(peopleIn('Maa made kheer today', data.people, 'rahul'), ['nandini']);
  assert.deepStrictEqual(peopleIn('Maa made kheer today', data.people, 'yash'), ['dadi']);
});

test('names are found', () => {
  assert.deepStrictEqual(peopleIn('I had tea with Dadi', data.people, 'poo'), ['dadi']);
});

test('chat stays chat and big news needs a yes', () => {
  assert.strictEqual(isNews('good morning all'), false);
  assert.strictEqual(isNews('where is everyone?'), false);
  assert.strictEqual(isNews('I made my first roti'), true);
  for (const big of ['I got engaged', 'We are expecting a baby', 'Wedding is in May']) assert.strictEqual(needsYes(big), true, big);
  assert.strictEqual(needsYes('I made my first roti'), false);
});
