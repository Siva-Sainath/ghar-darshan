const test = require('node:test');
const assert = require('node:assert');
const { feedFor, peopleIn, isNews } = require('../prototype/feed.js');
const { FAMILIES } = require('../prototype/data/registry.js');

test('nobody is shown a story that is by them or names them', () => {
  for (const { FAMILY, STORIES } of Object.values(FAMILIES))
    for (const viewer of FAMILY)
      for (const s of feedFor(viewer.id, STORIES)) assert.ok(s.by !== viewer.id && !s.people.includes(viewer.id), `${viewer.id} sees ${s.id}`);
});

test('a person named in a message is found', () => {
  const family = [{ id: 'dadi', find: ['dadi'] }];
  assert.deepStrictEqual(peopleIn('I made tea with Dadi today', family), ['dadi']);
});

test('greetings and questions stay chat', () => {
  assert.strictEqual(isNews('good morning everyone'), false);
  assert.strictEqual(isNews('where are you all?'), false);
  assert.strictEqual(isNews('I made my first roti'), true);
});
