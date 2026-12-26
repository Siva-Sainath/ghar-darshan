import { test } from 'node:test';
import assert from 'node:assert/strict';
import { callsFor } from '../src/core/homewords.js';
import { digitsIn, needsReading, wellWritten, TONGUES, plainEnglish, tongueIn } from '../src/core/tongues.js';
import { tell, putInto, same, withoutQuestions } from '../src/core/telling.js';
import desk from '../src/data/tongues.json' with { type: 'json' };
import { treeFrom } from '../src/core/kin.js';

const tree = treeFrom({ id: 'me', sex: 'm' }, [{ id: 'dad', is: 'father' }, { id: 'nm', is: 'dadi' }, { id: 'am', is: 'nani' }, { id: 'b', is: 'bua' }, { id: 'c', is: 'chacha' }]);
const people = [{ id: 'me', name: 'Ravi' }, { id: 'dad', name: 'Suresh' }, { id: 'nm', name: 'Lakshmi' }, { id: 'am', name: 'Nani' }, { id: 'b', name: 'Bua' }, { id: 'c', name: 'Mohan' }];
const word = (viewer, text, to) => callsFor({ tree, viewer, people, text, to }).map(c => c.word);

test('in Telugu each grandmother has her own word, and it depends on who is watching', () => {
  assert.deepEqual(word('me', 'Nani made pickle.', 'te'), ['అమ్మమ్మ']);
  assert.deepEqual(word('me', 'Lakshmi made pickle.', 'te'), ['నానమ్మ']);
  assert.deepEqual(word('dad', 'Lakshmi made pickle.', 'te'), ['అమ్మ'], 'her own son hears Amma');
  assert.deepEqual(word('me', 'Lakshmi and Nani met.', 'ta'), ['பாட்டி', 'பாட்டி']);
});
test('a word that depends on who is older is not guessed', () => assert.deepEqual(word('me', 'Mohan has gone to the market.', 'te'), []));
test('with no tree, a name that is a family word still says the side', () => {
  assert.deepEqual(callsFor({ tree: {}, viewer: 'x', people: [{ id: 'd', name: 'Dadi' }], text: 'Dadi slept.', to: 'te' }).map(c => c.word), ['నానమ్మ']);
});
test('numbers are compared in any script', () => {
  assert.deepEqual(digitsIn('१२ और ౨'), ['12', '2']);
  assert.equal(needsReading('Aaj achaar banaya 🙂 “12”'), false);
  assert.equal(needsReading('ఆవకాయ పెట్టాను'), true);
});
test('every language has a voice made for it', () => { for (const [id, t] of Object.entries(TONGUES)) assert.match(t.voice, new RegExp(`_${id === 'od' ? 'or' : id}_`)); });

const MEANS = 'Nani made pickle today. 12 jars are full.';
const item = { headline: 'Nani makes pickle', anchor: 'Nani made pickle today. She filled 12 jars.', ask: 'Call Nani and ask for one.' };
const said = replies => { let n = 0; return async (s, u, shape) => { const k = Object.keys(shape).join(); const r = replies[k]; return Array.isArray(r) ? r[Math.min(n++, r.length - 1)] : r; }; };
test('a wrong number is never told', async () => {
  const ask = said({ 'headline,anchor,ask': { ...item, anchor: 'Nani made pickle today. She filled 20 jars.' }, 'extra,wrong': { extra: 'none', wrong: false } });
  assert.equal((await tell(ask, { sender: 'Nani', means: MEANS })).anchor, MEANS, 'the plain meaning is read instead');
});
test('a fact nobody sent is never told', async () => {
  const ask = said({ 'headline,anchor,ask': item, 'extra,wrong': { extra: 'she is tired', wrong: true } });
  assert.equal((await tell(ask, { sender: 'Nani', means: MEANS })).anchor, MEANS);
});
test('a translation that changed the story is dropped, and so is one nobody could check', async () => {
  const news = { headline: 'ఆవకాయ', anchor: 'ఆవకాయ 12', ask: 'ఆవకాయ' };
  const go = verdict => putInto(said({ 'headline,anchor,ask': news, english: { english: 'Nani sold 12 jars.' }, 'who,wrong': verdict }), { sender: 'Nani', item, to: 'te' });
  assert.equal(await go({ who: '', wrong: true }), null);
  assert.equal(await go(null), null);
  assert.deepEqual(await go({ who: '', wrong: false }), news);
  assert.equal(await same(said({}), item, news), false);
});
test('Tara has every line of her own in every language, in its own letters', () => {
  for (const id of Object.keys(TONGUES)) for (const line of ['open', 'justin', 'voice', 'end', 'none']) assert.ok(wellWritten(desk[id][line], id), `${id} ${line}`);
  assert.equal(wellWritten('বেশ শান্ত ਮਾਹੌਲ', 'bn'), false, 'a Punjabi word in a Bengali line');
});
test('another language in English letters is not mistaken for English', () => {
  assert.ok(!plainEnglish('Amma, eeroju nenu avakaya pettanu. Nandini vachi sahayam chesindi.'));
  assert.ok(!plainEnglish('Aaj maine achaar banaya, Nandini ne madad ki.'));
  assert.ok(plainEnglish('Amma, today I made avakaya. Nandini came and helped. It turned out really well.'));
  assert.strictEqual(tongueIn('ఈరోజు ఆవకాయ పెట్టాను'), 'te');
  assert.strictEqual(tongueIn('Rajma chawal today'), 'en');
});
test('a question to the listener is not read out as news', () => {
  assert.strictEqual(withoutQuestions('Ammamma made avakaya. Ammamma asked when Ravi would come.'), 'Ammamma made avakaya.');
  assert.strictEqual(withoutQuestions('Dadi made 2.5 kilos of achaar today. When will you come?'), 'Dadi made 2.5 kilos of achaar today.');
  assert.strictEqual(withoutQuestions('Dadi asked how Rohan is.'), 'Dadi asked how Rohan is.');
});

test('a word that trails off into English letters is not said', () => {
  assert.equal(wellWritten('നന്ദിനി ഇന്ന് അവക്കാaya ഉണ്ടാക്കി.', 'ml'), false);
  assert.equal(wellWritten('നന്ദിനി TVയിൽ വന്നു, 10ാം തവണ.', 'ml'), true);
  assert.equal(wellWritten('ఇంట్లో WiFi వచ్చింది.', 'te'), true);
});
