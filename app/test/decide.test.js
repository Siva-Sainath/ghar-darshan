import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import actions from '../src/data/actions.json' with { type: 'json' };
import { decide, shortcut, SCREENS } from '../src/core/decide.js';
import { familyOf } from '../src/core/families.js';
import { compose } from '../src/core/together.js';

const home = { members: data.people, viewer: 'rahul', cooks: { dal: ['dadi', 'nandini'] }, advisers: { Career: ['yash'], Money: ['rahul', 'yash'] } };
const said = (words, action, sure = .9, extra = {}) => decide({ words, answer: action && { action, sure }, ...home, ...extra });

// Every screen a plan can reach, however deep its offers go.
// An offer of words is simply said again (suggest.test.js checks each one is understood).
const screens = plan => [plan.open, ...(plan.offer?.plan ? screens(plan.offer.plan) : [])].filter(Boolean);

test('every action, sure or unsure, lands only on screens that exist and always says something', () => {
  for (const action of [...Object.keys(actions.actions), undefined]) for (const sure of [.95, .5, .1]) for (const words of ['dal for Dadi', 'tell me about Rohan', 'hmm']) {
    const plan = said(words, action, sure);
    assert.ok(plan.say, `${action} ${sure}`);
    for (const s of screens(plan)) assert.ok(SCREENS.includes(s), `${action} -> ${s}`);
  }
});

test('sure does it, half sure asks, unsure explains', () => {
  assert.strictEqual(said('anything happen today', 'news', .7).open, 'tv');
  const ask = said('anything happen today', 'news', .5);
  assert.strictEqual(ask.open, undefined);
  assert.match(ask.say, /Did you mean the family news/);
  assert.strictEqual(ask.offer.plan.open, 'tv');
  assert.strictEqual(said('anything happen today', 'news', .39).say, actions.unclear.text);
  assert.strictEqual(said('beam me up to the moon', 'cannot', .5).say, actions.cannot.text);
});

test('names and dishes come from the words', () => {
  assert.strictEqual(said('how is Rohan doing', 'news').params.about, 'rohan');
  assert.strictEqual(said('ring Dadi', 'call').params.person, 'dadi');
  const cooking = said('I am making dal', 'cooking');
  assert.strictEqual(cooking.open, 'cook');
  assert.strictEqual(cooking.params.topic, 'dal');
  assert.strictEqual(cooking.offer.plan.params.person, 'dadi');
  assert.strictEqual(said('I need money advice', 'advice').offer.plan.params.person, 'yash');
  assert.strictEqual(said('tell everyone I got the job', 'share').params.words, 'I got the job');
});

// What a yes would do, however deep the offers go, ends somewhere real.
const leads = plan => Boolean(plan.open && SCREENS.includes(plan.open)) || ['go', 'diya', 'home', 'hush', 'comfort', 'react'].includes(plan.do) || Boolean(plan.offer?.words) || Boolean(plan.offer?.plan && leads(plan.offer.plan));

test('every action leads to a screen that is built or something that happens, and none says it is not ready', () => {
  for (const action of Object.keys(actions.actions)) for (const words of ['please', 'something for Dadi', 'play carrom', 'a diya for the house']) for (const onAir of [false, true]) {
    const plan = said(words, action, .9, { onAir });
    // Help is the one answer that is only words, and they name things to try.
    if (action === 'help') { assert.match(plan.say, /^Try “/); continue; }
    assert.ok(leads(plan), `${action} "${words}" ${JSON.stringify(plan)}`);
    assert.doesNotMatch(JSON.stringify(plan), /ready yet/, action);
    if (plan.open === 'compose') assert.ok(compose(plan.params.type, plan.params.id), `${action} ${plan.params.id}`);
  }
});

test('what has no screen of its own goes to the nearest thing that is built', () => {
  const gift = said('leave something for Dadi', 'gift');
  assert.deepStrictEqual([gift.open, gift.params.id, gift.params.person], ['compose', 'treat', 'dadi']);
  assert.ok(compose('tell', 'treat').private);
  const hug = said('tell Dadi I am with her', 'support');
  assert.deepStrictEqual([hug.open, hug.params.id, hug.params.person], ['compose', 'with-you', 'dadi']);
  assert.ok(compose('tell', 'with-you').private);
  assert.deepStrictEqual([said('our year', 'year').do, said('our year', 'year').room], ['go', 'archive']);
  assert.match(said('our year', 'year').say, /Tap a year/);
  assert.strictEqual(said('play carrom', 'activity').room, 'chai');
  assert.strictEqual(said('let us cook together', 'activity').open, 'cook');
  assert.strictEqual(said('light a diya', 'activity').do, 'diya');
  assert.strictEqual(said('decorate the house', 'decorate').do, 'diya');
  assert.strictEqual(said('the newspaper', 'newspaper').open, 'paper');
  for (const words of ['newspaper', 'Paper.', 'read the paper', 'show me the family newspaper', 'akhbar please']) assert.strictEqual(shortcut(words), 'newspaper', words);
  // News about a paper is not a request for ours.
  assert.strictEqual(shortcut('I found my paper under the sofa'), null);
});

test('with no server the word matcher stands in', () => {
  assert.strictEqual(said('put on the TV').open, 'tv');
  assert.strictEqual(said('who is free').open, 'everyone');
  assert.strictEqual(said('call Dadi').params.person, 'dadi');
  assert.strictEqual(said('my eyes are weak').do, 'comfort');
  assert.strictEqual(said('scold him', null, 0, { onAir: true }).kind, 'scold');
  assert.strictEqual(said('flibber').miss, true);
  assert.strictEqual(shortcut('Go back.'), 'home');
});

test('the big show is asked for by name, in English or Hindi, and only the Raichands have one', () => {
  for (const words of ['play the big show', 'Watch the big show.', 'I want the full news', 'poora samachar sunao', 'पूरा समाचार']) {
    assert.strictEqual(shortcut(words), 'bigshow', words);
    const plan = said(words, null, 0, { family: 'raichand' });
    assert.deepStrictEqual([plan.open, plan.params.big], ['tv', true], words);
  }
  assert.strictEqual(said('everything that happened', 'bigshow', .9, { family: 'raichand' }).params.big, true);
  assert.strictEqual(said('play the big show', null, 0, { family: 'sharma' }).params?.big, undefined);
  assert.strictEqual(shortcut('tell me the news'), null);
});

test('what was left for you is asked for by voice, with no server', () => {
  for (const words of ['Left for me.', 'What did they leave for me?', 'show my notes']) assert.strictEqual(shortcut(words), 'notes', words);
  assert.strictEqual(shortcut('I left my notes on the bus'), null);
});

// Each of these once turned on the TV: they have the word "news" in them, or nothing a matcher knew.
for (const said of ['Send news from my assistant.', 'Connect my assistant.', 'Let Claude send news.']) {
  test(`“${said}” opens the way in for an assistant, not the TV`, () => {
    assert.strictEqual(shortcut(said), 'anywhere');
    assert.strictEqual(decide({ words: said, members: [], viewer: 'rahul' }).open, 'anywhere');
  });
}

test('an assistant is connected in other words too, and news about one is not an order', () => {
  for (const words of ['send news from Claude', 'please connect Claude', 'let my AI assistant send news']) assert.strictEqual(shortcut(words), 'anywhere', words);
  assert.strictEqual(shortcut('Claude sent news about the dog'), null);
});

test('what the screens say can be said, does what it says with no server', () => {
  const members = familyOf('raichand').people;
  for (const [words, opens] of [['call Dadi', 'person'], ['radio', 'radio'], ['send Dadi a picture', 'picture'], ['share a picture', 'picture'], ['connect my assistant', 'anywhere']])
    assert.strictEqual(decide({ words, members, viewer: 'rahul' }).open, opens, words);
  assert.strictEqual(decide({ words: 'bigger words', members, viewer: 'rahul' }).do, 'change');
});
