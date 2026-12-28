import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/raichand.json' with { type: 'json' };
import { soundsTold } from '../src/core/told.js';
import { decide } from '../src/core/decide.js';

const home = { members: data.people, viewer: 'rahul', family: 'raichand' };
const alone = words => decide({ words, answer: null, ...home });

const NEWS = ['The dog tore the sofa', 'Papa burnt the dal again', 'The TV is broken', 'The radio stopped working', 'Dadi is back from the temple', 'We are coming home for Holi',
  'We got a new plant for the balcony', 'Dadi called me three times today', 'Papa went to the kitchen and made chai', 'The chai spilled on the newspaper', 'Our club won the match', 'Mummy played a prank on Papa',
  'कुत्ते ने सोफा फाड़ दिया', 'आज बिजली चली गई', 'kutte ne sofa phaad diya', 'mummy ne radio tod diya'];
test('with Sarvam resting, what happened at home still goes to the family, in its own words', () => {
  for (const words of NEWS) { const out = alone(words); assert.deepEqual([out.open, out.params?.words], ['say', words], words); }
});

const ASKED = ['go to the kitchen', 'call Dadi', 'play a prank on Poo', 'what happened today', 'is Dadi free', 'who is awake', 'put on the TV', 'I want to talk to Dadi', 'turn on the radio please', 'I am home', 'I am so bored', 'how is Rohan doing',
  'the words are too small', 'it is too fast', 'I can’t see this', 'show me the pictures', 'let’s cook dal', 'has Rohan called', 'दादी कहाँ है', 'रसोई में चलो', 'dadi kahan hai', 'well played dadi', 'the news please', 'take me to the kitchen', 'I miss home', 'what is in the almirah?'];
test('an ask is never taken for news', () => {
  for (const words of ASKED) { assert.equal(soundsTold(words), false, words); assert.notEqual(alone(words).open, 'say', words); }
});

test('what is private is still for one person, and an unsure line can be told with one tap', () => {
  assert.equal(alone('The neighbours are fighting about parking').offer?.label, 'Tell one person');
  const out = alone('sofa phaaducha kutta naughty');
  assert.equal(out.offer.label, 'Tell the family');
  assert.equal(out.offer.plan.params.words, 'sofa phaaducha kutta naughty');
});

test('when Sarvam answers, Sarvam decides', () => {
  assert.equal(decide({ words: 'Dadi made kheer today', answer: { action: 'call', sure: 1, person: 'dadi' }, ...home }).open, 'person');
});
