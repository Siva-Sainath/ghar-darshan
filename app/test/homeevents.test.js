import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventsIn, eventsNow, inRoom, mayShow } from '../src/core/homeevents.js';

const story = (means, extra = {}) => ({ id: `s-${means.length}-${extra.at ?? 0}`, by: 'rahul', people: [], topics: [], means, ...extra });

test('a plain report of what happened at home is found, from the checked English meaning', () => {
  assert.deepEqual(eventsIn(story('Rahul said the dog tore the sofa.')).happened, ['sofa']);
  assert.deepEqual(eventsIn(story('Sultan ripped the cushions on the couch')).happened, ['sofa']);
  assert.deepEqual(eventsIn(story("Krish broke Dadi's cup")).happened, ['cup']);
  assert.deepEqual(eventsIn(story('The power went off at nine')).happened, ['power']);
  assert.deepEqual(eventsIn(story('We planted a tulsi today')).happened, ['plant']);
  assert.deepEqual(eventsIn(story('Bua and Phupha came over for lunch')).happened, ['guests']);
  assert.deepEqual(eventsIn(story('Rohan got a new job')).happened, []);
});

test('painful, private, held or prank news never changes the house', () => {
  assert.equal(mayShow(story('Dadi fell down and broke the cup, she is in pain')), false);
  assert.equal(mayShow(story('the dog tore the sofa', { sensitive: true })), false);
  assert.equal(mayShow(story('the dog tore the sofa', { prank: true })), false);
  assert.equal(mayShow(story('the dog tore the sofa', { topics: ['health'] })), false);
  assert.deepEqual(eventsIn(story('Dadi fell down and broke her cup')).happened, []);
});

test('a later story that puts it right, or time, takes it away again', () => {
  const now = Date.now();
  const torn = story('the dog tore the sofa', { id: 'a', at: now - 1000 });
  assert.deepEqual(eventsNow([torn], { now }).map(e => e.kind), ['sofa']);
  assert.deepEqual(eventsNow([torn, story('the sofa is fixed now', { id: 'b', at: now })], { now }), []);
  assert.deepEqual(eventsNow([torn], { now: now + 4 * 864e5 }), []);
  assert.deepEqual(eventsNow([torn], { now, fixed: ['a'] }), []);
  assert.deepEqual(eventsNow([story('the power went off', { id: 'p', at: now })], { now })[0], { kind: 'power', room: 'all', story: 'p', by: 'rahul' });
});

test('each event shows in its own room, a power cut in all of them', () => {
  const now = Date.now(), list = eventsNow([story('the dog tore the sofa', { id: 'a', at: now }), story('no power since evening', { id: 'b', at: now }), story('Krish broke a glass', { id: 'c', at: now })], { now });
  assert.deepEqual(inRoom(list, 'living').map(e => e.kind), ['sofa', 'cup', 'power']);
  assert.deepEqual(inRoom(list, 'kitchen').map(e => e.kind), ['power']);
});
