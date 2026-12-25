import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import actions from '../src/data/actions.json' with { type: 'json' };
import { decide, shortcut, SCREENS } from '../src/core/decide.js';

const home = { members: data.people, viewer: 'rahul', cooks: { dal: ['dadi', 'nandini'] }, advisers: { Career: ['yash'], Money: ['rahul', 'yash'] } };
const said = (words, action, sure = .9, extra = {}) => decide({ words, answer: action && { action, sure }, ...home, ...extra });

// Every screen a plan can reach, however deep its offers go.
const screens = plan => [plan.open, ...(plan.offer ? screens(plan.offer.plan) : [])].filter(Boolean);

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
  assert.strictEqual(said('order me a pizza', 'cannot', .5).say, actions.cannot.text);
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

test('something not built is said plainly, with something real offered', () => {
  for (const action of ['newspaper', 'year', 'gift', 'support', 'activity', 'decorate']) {
    const plan = said('please', action);
    assert.strictEqual(plan.open, undefined, action);
    assert.match(plan.say, /isn’t ready yet/, action);
    assert.ok(plan.offer.plan.open, action);
  }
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
