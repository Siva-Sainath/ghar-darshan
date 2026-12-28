import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import { placeIn } from '../src/core/places.js';
import { decide, shortcut } from '../src/core/decide.js';

const home = { members: data.people, viewer: 'rahul', family: 'raichand', room: 'living' };
const said = words => decide({ words, answer: null, ...home });

test('asking to go somewhere goes there, however it is put', () => {
  for (const [words, room] of [['Go to the archive.', 'archive'], ['Take me to the kitchen.', 'kitchen'], ["Let's go to the kitchen.", 'kitchen'], ['Can you take me to the memory room please?', 'archive'], ['show me Sultan', 'pets'], ['open the courtyard', 'pets'], ['evening chai', 'chai'], ['Go to the living room', 'living'], ['memories', 'archive'], ['go to the next room', 'chai']]) {
    assert.deepStrictEqual([said(words).do, said(words).room], ['go', room], words);
  }
});

test('screens open by name', () => {
  assert.strictEqual(said('go to the TV').open, 'tv');
  assert.strictEqual(said('show me the family pictures').open, 'pictures');
  assert.strictEqual(said('open the radio').open, 'radio');
});

test('news that mentions a room is still news', () => {
  for (const words of ['I made dal in the kitchen', 'Sultan ate my chappal', 'I took the dog to the courtyard', 'what happened in the kitchen']) assert.strictEqual(placeIn(words), null, words);
});

test('help and hints answer without the server, and playing a prank still opens pranks', () => {
  assert.match(said('what can I say?').say, /go to the kitchen/);
  assert.match(said('give me a hint').say, /secrets found\. Try saying/);
  assert.strictEqual(shortcut('where are the pranks'), 'hint');
  assert.strictEqual(shortcut('play a prank on Rohan'), 'prank');
});

test('the bedroom is a room you can be taken to', () => {
  for (const words of ['go to the bedroom', 'take me to the bed room', 'show me the bedroom']) assert.deepEqual(placeIn(words), { room: 'bedroom' });
});
