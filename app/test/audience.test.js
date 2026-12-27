import test from 'node:test';
import assert from 'node:assert/strict';
import { touches, suggest, named, outgoing, readyLines, tonguesFor, became } from '../src/core/audience.js';
import { sharedThings } from '../src/core/submissions.js';
import { check, visibleTo, homePeople } from '../src/core/homelog.js';

const PRIVATE = {
  English: ['Dadi has a fever since morning', 'I lost my job last week', 'He proposed and we are engaged', 'Rohan and I had a big fight'],
  Hindi: ['पापा की तबीयत ठीक नहीं है', 'मुझे पैसे की दिक्कत है', 'घर में शादी की बात चल रही है', 'कल दोनों का झगड़ा हो गया', 'papa ko bukhar hai', 'bhai se jhagda ho gaya'],
  Tamil: ['அம்மாவுக்கு காய்ச்சல்', 'எனக்கு கடன் இருக்கிறது', 'அவளுக்கு கல்யாணம்', 'இருவருக்கும் சண்டை', 'amma ku kaichal', 'kadan adhigam'],
  Telugu: ['అమ్మకి జ్వరం', 'డబ్బు ఇబ్బంది ఉంది', 'అక్క పెళ్లి మాటలు', 'ఇద్దరికీ గొడవ', 'amma ki jwaram', 'pedda godava ayyindi'],
};

test('a private line is never pre-set to Everyone, in any of the four languages, with or without the reader', () => {
  for (const [language, lines] of Object.entries(PRIVATE)) for (const words of lines) for (const reader of [null, { sensitive: false }]) {
    assert.ok(touches(words), `${language}: ${words}`);
    assert.equal(suggest({ words, reader }).to, 'one', `${language}: ${words}`);
  }
});

test('everyday lines go to everyone, and the reader can still call one private', () => {
  for (const words of ['I made mango pickle today', 'मैंने आज खीर बनाई', 'इंट్లో']) assert.equal(touches(words), null, words);
  assert.equal(suggest({ words: 'I made mango pickle today' }).to, 'all');
  assert.equal(suggest({ words: 'आज खीर बनाई', reader: { sensitive: false } }).to, 'all');
  assert.equal(suggest({ words: 'Something quiet happened to me', reader: { sensitive: true } }).to, 'one');
});

test('when nobody can tell what the words say, nothing is pre-set', () => {
  assert.equal(suggest({ words: '' }).to, null);
  assert.equal(suggest({ words: 'आज खीर बनाई' }).to, null);
  assert.equal(suggest({ words: 'whatever it was', reader: { refused: 'abuse' } }).to, null);
});

test('every ready line is one for everyone', () => {
  for (const p of homePeople({ family: 'raichand' })) for (const words of readyLines('raichand', p.id)) {
    assert.equal(suggest({ words }).to, 'all', words);
  }
  assert.ok(readyLines('own', 'p1').length);
});

test('the people a line names are found, in the words or in what they mean', () => {
  const people = homePeople({ family: 'raichand' });
  assert.deepEqual(named('I had a fight with Rohan', null, people, 'rahul'), ['rohan']);
  assert.deepEqual(named('रोहन से झगड़ा', { means: 'Rahul fought with Rohan.' }, people, 'rahul'), ['rohan']);
});

test('to one person it is private: never news, never in the log for anyone else', () => {
  const people = homePeople({ family: 'raichand' });
  for (const photo of [undefined, 'data:image/jpeg;base64,AAAA']) {
    const { path, thing } = outgoing({ mode: 'one', person: 'dadi', words: 'Rohan lost his job', photo });
    assert.equal(path, photo ? 'picture' : 'note');
    assert.deepEqual(sharedThings({ [`${path}s`]: [{ id: 'x1', from: 'rahul', ...thing }] }), []);
    const checked = check({ id: 'x1', kind: path, by: 'rahul', to: thing.to, body: thing }, people);
    assert.ok(checked.ok, checked.why);
    assert.deepEqual(people.filter(p => visibleTo(checked.thing, p.id)).map(p => p.id).sort(), ['dadi', 'rahul']);
  }
});

test('nothing goes anywhere without a choice, and a kept line has no one to go to', () => {
  assert.equal(outgoing({ words: 'x' }), null);
  assert.equal(outgoing({ mode: 'one', words: 'x' }), null);
  const kept = outgoing({ mode: 'keep', words: ' mine ' });
  assert.deepEqual([kept.path, kept.thing.words, kept.thing.to], ['keep', 'mine', undefined]);
});

test('three languages, the family’s own first', () => {
  assert.deepEqual(tonguesFor(), ['hi']);
  assert.deepEqual(tonguesFor({ dadi: { tongue: 'pa' }, yash: { tongue: 'en' } }), ['pa']);
});

// ---- what became of a line sent to everyone, as Say and your turn both tell it
const people = [{ id: 'rahul', name: 'Rahul', prefs: { neverAbout: [] }, find: ['rahul'] }, { id: 'dadi', name: 'Dadi', prefs: { neverAbout: [] }, find: ['dadi'] }, { id: 'yash', name: 'Yash', prefs: { neverAbout: [] }, find: ['yash'] }];
const told = more => ({ id: 'm-1', by: 'rahul', people: ['rahul'], topics: [], show: 'matchbox', headline: 'h', anchor: 'a', unsure: [], ...more });
const of = (result, story, yes = {}) => became({ result, story, viewer: 'rahul', members: people, consent: { yes, off: [] } });

test('a line everyone may see is shown, and every other end says why', () => {
  assert.equal(of({ kind: 'story' }, told()).story.id, 'm-1');
  assert.match(of({ kind: 'unread' }).why, /hasn’t been able to read/);
  assert.equal(of({ kind: 'refused', why: 'No.' }).why, 'No.');
  assert.match(of({ kind: 'chat', why: 'no-words' }).why, /couldn’t write down your words/);
  assert.match(of({ kind: 'unsure' }, told({ unsure: ['bua'] })).why, /who “bua” is/);
  assert.match(of({ kind: 'chat' }).why, /isn’t on TV/);
  // Nobody else may see it: it is about all of them.
  assert.match(of({ kind: 'story' }, told({ people: ['rahul', 'dadi', 'yash'] })).why, /isn’t on TV/);
});

test('big news waits for its own yes: yours is asked for, somebody else’s is theirs to give', () => {
  const mine = told({ sensitive: 'health' });
  assert.equal(of({ kind: 'waiting' }, mine).ask.id, 'm-1');
  assert.equal(of({ kind: 'waiting' }, mine).story, undefined);
  assert.equal(of({ kind: 'waiting' }, mine, { 'm-1': ['rahul'] }).story.id, 'm-1');
  const theirs = of({ kind: 'waiting' }, told({ sensitive: 'health', people: ['dadi'], by: 'rahul' }));
  assert.match(theirs.why, /about Dadi\. Dadi decides/);
  assert.equal(theirs.ask, undefined);
});

const HAPPY_WORK = [
  'I got the job today', 'I got a new job!', 'My new job starts on Monday', 'I got my first salary today', 'First salary came, sweets for everyone',
  'I got a raise', 'My boss gave me a raise today', 'I got a bonus this Diwali', 'The bonus came in today', 'I got promoted!',
  'I got the promotion', 'Anjali got a promotion at work', 'I was selected for the job', 'They offered me the job', 'My salary went up',
  'Finally got a job', 'मेरी नौकरी लग गई', 'naukri mil gayi', 'मेरी पहली सैलरी आई', 'I start my new job tomorrow',
];
const PRIVATE_MONEY = [
  'I lost my job last week', 'I got fired today', 'I was laid off from my job', 'I have to take a loan', 'The loans are piling up',
  'We are in debt', 'I got a pay cut', 'My salary was cut this month', 'The EMI is due and I cannot pay', 'The rent is late again',
  'I did not get the job', 'I didn’t get a raise', 'No bonus this year', 'My first salary is 45000 rupees', 'I got a raise of ₹5,000',
  'The bonus was 2 lakh', 'Can you lend me money for the new job', 'I quit my job today', 'papa ko karz hai', 'नौकरी नहीं मिली',
];

test('good news about work goes to everyone first, with no money warning', () => {
  assert.equal(HAPPY_WORK.length, 20);
  for (const words of HAPPY_WORK) {
    assert.equal(touches(words), null, words);
    assert.equal(suggest({ words, reader: { sensitive: false } }).to, 'all', words);
  }
});

test('money trouble and exact amounts are still private', () => {
  assert.equal(PRIVATE_MONEY.length, 20);
  for (const words of PRIVATE_MONEY) assert.equal(touches(words), 'money', words);
});
