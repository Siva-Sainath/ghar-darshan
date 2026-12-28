import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import home from '../src/data/home.json' with { type: 'json' };
import { route } from '../src/core/intent.js';
import { callWindow } from '../src/core/callwindow.js';
import { createDirector } from '../src/core/director.js';
import { makeGift, open, seenBy } from '../src/core/gifts.js';
import { answersTo } from '../src/core/family.js';
import reactions from '../src/data/reactions.json' with { type: 'json' };

const members = data.people;
const go = text => route(text, members, 'rahul');

test('plain words reach the right room', () => {
  const cases = {
    'put on the TV': 'tv', 'what happened today': 'tv', "I'm making dal": 'cook', 'I burnt the roti': 'cook',
    'I have an interview': 'study', 'who is free?': 'everyone', 'call Dadi': 'person', 'where is Maa': 'person',
    'let us play carrom': 'court', 'put a plant': 'decorate', 'family chat': 'chat', 'show me the newspaper': 'paper',
    'show me March': 'paper', 'when did Anjali run': 'paper', 'show me our year': 'year', 'leave a gift for Dadi': 'gift',
    'hide something for Krish': 'gift', 'tell Anjali well done': 'gift', 'love that': 'react', 'quiet please': 'quiet',
  };
  for (const [text, card] of Object.entries(cases)) assert.strictEqual(go(text).card, card, text);
  assert.strictEqual(go('go home').room, 'home');
  assert.strictEqual(go("I'm making dal").topic, 'dal');
  assert.strictEqual(go('where is Maa').person, 'nandini');
  assert.strictEqual(go('show me March').month, 3);
});

test('words for everyone become a chat line, and the feedback says where you are going', () => {
  assert.strictEqual(go('tell everyone I made dal').words, 'I made dal');
  assert.strictEqual(go("I'm making dal").say, 'Heard: “I\'m making dal”. Going to the Kitchen.');
});

test('nonsense is not guessed at', () => {
  const out = go('purple umbrella seventeen');
  assert.ok(out.miss);
  assert.match(out.say, /didn’t get that/);
});

test('the call window, on the demo clock and across midnight', () => {
  const dadi = members.find(m => m.id === 'dadi');
  const now = callWindow(dadi, home.clocks);
  assert.strictEqual(now.line, 'Good time to call: until 9:00 pm in Delhi (1 h 20 min left).');
  assert.strictEqual(callWindow(dadi, home.clocks, 23 * 60).asleep, true);
  assert.strictEqual(callWindow(dadi, home.clocks, 2 * 60).asleep, true);
  assert.strictEqual(callWindow(dadi, home.clocks, 7 * 60).asleep, false);
  assert.strictEqual(callWindow(members.find(m => m.id === 'rahul'), home.clocks).time, '2:10 pm');
});

test('no tape is played until the news is over, and a silenced presenter is not heard', async () => {
  const spoken = [];
  const director = createDirector({
    say: async line => spoken.push(line), wait: async () => {},
    context: () => ({ audience: ['rahul'], members, stories: data.stories.filter(s => !s.live), tapes: data.tapes, state: {}, desk: data.desk, silent: ['bunty'] }),
  });
  await director.start();
  const tapes = new Set(data.tapes.map(t => t.anchor));
  const anchors = data.stories.map(s => s.anchor);
  const firstTape = spoken.findIndex(l => tapes.has(l.text) || /family album/.test(l.text));
  const lastStory = spoken.findLastIndex(l => anchors.includes(l.text));
  assert.ok(firstTape === -1 || firstTape > lastStory);
  assert.ok(!spoken.some(l => l.role === 'bunty'));
});

test('only the person a gift is for can open it', () => {
  const gift = makeGift({ id: 'g', from: 'rahul', to: 'dadi', kind: 'mithai', words: 'For you' });
  assert.strictEqual(open(gift, 'yash').opened, false);
  assert.strictEqual(open(gift, 'dadi').opened, true);
  assert.strictEqual(seenBy(gift, 'yash').kind, undefined);
  assert.strictEqual(seenBy(gift, 'dadi').words, undefined);
  assert.strictEqual(makeGift({ from: 'rahul', to: 'rahul', kind: 'chai' }), null);
});

test('radio, silent TV and reactions are understood', () => {
  assert.strictEqual(go('radio').card, 'radio');
  assert.strictEqual(go('quiet TV').card, 'see');
  assert.strictEqual(go('scold him').kind, 'scold');
  assert.strictEqual(go('laugh at that').kind, 'laugh');
});

test('the family answers a story, gently when it is big news, and never as you', async () => {
  const chai = data.stories.find(s => s.id === 'londonchai');
  assert.strictEqual(answersTo(chai, 'dadi', reactions).length, 3);
  assert.ok(answersTo(chai, 'yash', reactions).every(r => r.by !== 'yash'));
  assert.ok(answersTo(data.stories.find(s => s.id === 'transfer'), 'dadi', reactions).every(r => reactions.gentleOnly.includes(r.kind)));
});
