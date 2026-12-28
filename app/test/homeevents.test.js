import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventsIn, eventsNow, inRoom, mayShow } from '../src/core/homeevents.js';

const story = (means, extra = {}) => ({ id: `s-${means.length}-${extra.at ?? 0}`, by: 'rahul', people: [], topics: [], means, ...extra });

test('a plain report of what happened at home is found, from the checked English meaning', () => {
  assert.deepEqual(eventsIn(story('Rahul said the dog tore the sofa.')).happened, ['sofa']);
  assert.deepEqual(eventsIn(story('Bruno ripped the cushions on the couch')).happened, ['sofa']);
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

test('many ways of saying it are caught, and things that only sound like it are not', () => {
  const lines = [
    [['sofa'], "Bruno ripped the sofa to pieces"],
    [['sofa'], "The puppy chewed up our couch"],
    [['sofa'], "The sofa got torn by the dog"],
    [['sofa'], "The cat scratched the new sofa"],
    [['sofa'], "Our dog destroyed the sofa cushions"],
    [['sofa'], "The dog has eaten the sofa"],
    [['sofa'], "The dog ate half of the sofa"],
    [['sofa'], "The dog shredded the sofa"],
    [[], "We bought a new sofa"],
    [[], "We sat on the sofa and tore open the gifts"],
    [['cup'], "Rohan broke Dadi's favourite cup"],
    [['cup'], "The blue cup is broken"],
    [['cup'], "Someone dropped a glass in the kitchen"],
    [['cup'], "Papa broke two plates"],
    [[], "Chacha dropped by for a cup of tea"],
    [[], "Mummy broke her glasses"],
    [[], "Papa's glasses broke"],
    [[], "India broke the record in the world cup"],
    [[], "The glass window is clean"],
    [['power'], "The power went out for three hours"],
    [['power'], "There was a power cut"],
    [['power'], "The lights went out during dinner"],
    [['power'], "We had no electricity all evening"],
    [['power'], "The electricity is gone"],
    [['power'], "Current went off in the match"],
    [[], "We put up lights for Diwali and went to bed"],
    [[], "Anjali switched off the light and slept"],
    [[], "The electricity bill came"],
    [['plant'], "We got a new plant for the balcony"],
    [['plant'], "Dadi planted tulsi"],
    [['plant'], "Mummy brought home a money plant"],
    [[], "I got a new job at the power plant"],
    [[], "Papa visited the car plant"],
    [['guests'], "Guests came from Pune"],
    [['guests'], "My cousins are staying with us"],
    [['guests'], "Chacha and Chachi came over"],
    [['guests'], "Bua is visiting for two weeks"],
    [['guests'], "Uncle dropped in for dinner"],
    [[], "Mama called and said he is not coming"],
    [[], "Uncle's phone is here"],
    [[], "Our cousins could not come"],
    [[], "Dadi did not break any cup"],
    [[], "The dog did not tear the sofa"],
  ];
  for (const [want, words] of lines) assert.deepEqual(eventsIn(story(words)).happened, want, words);
});
