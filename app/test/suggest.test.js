import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestFor, everyday, near } from '../src/core/suggest.js';
import { decide, shortcut } from '../src/core/decide.js';
import { radioCall } from '../src/core/radiowords.js';

const members = ['Rahul', 'Dadi', 'Rohan'].map(name => ({ id: name.toLowerCase(), name, find: [name.toLowerCase()] }));

test('what the home can’t do is answered with something it can', () => {
  for (const [words, tried] of [['play an old Kishore Kumar song', 'radio'], ['order me a pizza', 'go to the kitchen'], ['send five thousand rupees to Rohan', 'send Rohan a gift'], ['book a train ticket to Agra', 'tell them something'], ['what is the weather in London', 'what’s the news'], ['read my WhatsApp', 'family updates']])
    assert.equal(suggestFor(words, members, 'rahul')?.words, tried, words);
});

test('a misheard or mistyped short order is guessed; a long sentence is left as news', () => {
  assert.equal(suggestFor('kitchan', members, 'rahul').words, 'go to the kitchen');
  assert.equal(suggestFor('rohn', members, 'rahul').words, 'call Rohan');
  assert.equal(suggestFor('we all sat in the kitchen till late last night', members, 'rahul'), null);
  assert.equal(suggestFor('hmm', members, 'rahul'), null);
  assert.ok(near('pranc', 'prank') && !near('dog', 'fog'));
});

test('every suggestion is words the home itself understands without asking anyone', () => {
  for (const words of ['radio', 'go to the kitchen', 'tell them something', 'what’s the news', 'family updates', 'call Dadi']) {
    const out = decide({ words, members, viewer: 'rahul', family: 'raichand' });
    assert.ok(!out.miss, `${words}: ${out.say}`);
  }
});

test('an order nobody can place still offers a way on', () => {
  const out = decide({ words: 'blah', members, viewer: 'rahul', answer: { action: 'unclear', sure: 1 } });
  assert.equal(out.also.label, 'What can I say?');
  assert.ok(out.offer);
  assert.equal(decide({ words: 'order a pizza', members, viewer: 'rahul', answer: { action: 'cannot', sure: 1 } }).offer.words, 'go to the kitchen');
});

test('everyday Hindi and Telugu orders work with nobody to ask, and news with those words is not an order', () => {
  assert.equal(shortcut('खबर सुनाओ।'), 'news');
  assert.equal(shortcut('samachar sunao'), 'news');
  assert.equal(everyday('వార్తలు చెప్పు'), 'news');
  assert.equal(everyday('आज की खबर बहुत अच्छी है, मैं पास हो गया'), null);
});

test('the radio rings somebody only when that is all that was said', () => {
  assert.equal(radioCall('Call Rohan.', members, 'dadi').id, 'rohan');
  assert.equal(radioCall('rohan ko phone lagao', members, 'dadi').id, 'rohan');
  assert.equal(radioCall('call Rohan and tell him I made kheer', members, 'dadi'), null);
});

test('a video asked for somebody who isn’t here says so instead of quietly picking another', () => {
  const home = { members: ['Asha', 'Meera'].map(name => ({ id: name.toLowerCase(), name, find: [name.toLowerCase()] })), viewer: 'asha' };
  const out = decide({ words: 'send Dadi a video', ...home });
  assert.equal(out.open, 'video');
  assert.match(out.say, /no Dadi in this home/);
  assert.match(decide({ words: 'send Meera a video', ...home }).say, /Meera sees it/);
  assert.match(decide({ words: 'video hello', ...home }).say, /They see it/);
});
