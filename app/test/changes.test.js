import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/raichand.json' with { type: 'json' };
import { changeIn, changeTo, CHANGES } from '../src/core/changes.js';
import { believe, shape } from '../src/core/commands.js';
import { decide, shortcut } from '../src/core/decide.js';

const home = { members: data.people, viewer: 'rahul', family: 'raichand' };
const now = { style: null, own: 'north', big: 0 };

test('a change asked for in so many words is understood on the device', () => {
  for (const [words, change] of [
    ['Make it a village house.', 'home:village'], ['show me the haveli', 'home:north'], ['I want a south Indian house', 'home:south'], ['change the house to a city flat', 'home:modern'],
    ['house in the hills', 'home:hills'], ['try the chawl', 'home:chawl'], ['show me another home', 'home:next'], ['change the house', 'home:next'], ['give me my own house back', 'home:own'],
    ['Can you make the words bigger?', 'words:bigger'], ['smaller letters', 'words:smaller'], ['mute', 'sound:off'], ['turn the sound on', 'sound:on'], ['speak slowly', 'pace:slow'],
    ['stop the animations', 'motion:still'], ['big buttons', 'buttons:big'], ['speak in Telugu', 'tongue:te'], ['talk to me in Tamil from now on', 'tongue:ta'], ['tell me the news in Hindi', 'tongue:hi'], ['change it back', 'undo:last'],
    ['wear blue', 'wear:blue'], ['change my kurta to maroon', 'wear:maroon'], ['another avatar', 'avatar:next'], ['show me the Menons', 'family:menon'], ['switch to the Sarafs family', 'family:saraf'],
    ['corner view', 'view:corner'], ['show me the lateral view', 'view:corner'], ['parallel view', 'view:front'], ['change the view', 'view:other'],
    ['keep listening', 'listen:on'], ['stop listening', 'listen:off'],
  ]) assert.equal(changeIn(words), change, words);
});

test('talk about home is not taken for a change', () => {
  for (const words of ['go home', 'I miss my village home', 'tell mum I want a village house', 'go to the kitchen', 'tell me the news', 'show pictures of the house', 'what is happening at home'])
    assert.equal(changeIn(words), null, words);
  assert.equal(shortcut('go home'), 'home');
});

test('the change is worked out from how things are now', () => {
  assert.deepEqual(changeTo('home:village', now).patch, { style: 'village' });
  assert.deepEqual(changeTo('home:north', { ...now, style: 'village' }).patch, { style: null });
  assert.equal(changeTo('home:north', now).patch, undefined);
  assert.ok(changeTo('home:next', now).patch.style);
  assert.deepEqual(changeTo('words:bigger', now).patch, { big: 1 });
  assert.equal(changeTo('words:smaller', now).patch, undefined);
  assert.deepEqual(changeTo('tongue:ta', now).pref, { tongue: 'ta' });
  assert.equal(changeTo('wear:green', { ...now, look: 'zoya~blue' }).look, 'zoya~green');
  assert.equal(changeTo('avatar:own', { ...now, look: 'zoya~blue' }).look, 'blue');
  assert.equal(changeTo('avatar:next', { ...now, look: 'blue', avatars: ['zoya'] }).look, 'zoya~blue');
  assert.equal(changeTo('family:menon', { ...now, family: 'raichand' }).family, 'menon');
  for (const change of CHANGES.filter(c => c !== 'undo:last')) assert.notEqual(changeTo(change, now).say, 'I can’t change that.', change);
});

test('said any other way, 105B picks from the same fixed list', () => {
  assert.ok(shape([]).change.enum.includes('home:assam'));
  assert.equal(believe({ do: 'change', change: 'delete:everything' }, []).change, null);
  assert.equal(believe({ do: 'radio', change: 'listen:on' }, []).action, 'change');
  assert.equal(believe({ do: 'quiet', change: 'sound:off' }, []).action, 'quiet');
  const out = decide({ words: 'I would love to live somewhere like my grandfather’s farm', answer: { action: 'change', sure: 1, change: 'home:village' }, ...home });
  assert.deepEqual([out.do, out.change], ['change', 'home:village']);
  assert.equal(decide({ words: 'do something different', answer: { action: 'change', sure: 1, change: null }, ...home }).open, 'easy');
});

test('asking for the simple radio opens it, and the ordinary radio stays as it was', async () => {
  const { shortcut } = await import('../src/core/decide.js');
  for (const words of ['simple radio', 'Open the big button radio.', 'easy radio please', 'family radio', 'Dadi’s radio']) assert.equal(shortcut(words), 'easyradio', words);
  assert.notEqual(shortcut('turn on the radio'), 'easyradio');
});
