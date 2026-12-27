import { test } from 'node:test';
import assert from 'node:assert';
import { paperFor, beforeSending, listed } from '../src/core/paper.js';

const person = (id, neverAbout = []) => ({ id, name: id, prefs: { cares: ['funny'], close: [], neverAbout, length: 6 } });
const members = ['rahul', 'dadi', 'poo', 'rohan', 'yash'].map(id => person(id, id === 'yash' ? ['money'] : []));
const story = (id, by, extra = {}) => ({ id, by, people: [by], topics: ['funny'], show: 'matchbox', headline: id, anchor: `${id}.`, ask: `Ask ${by}.`, ...extra });
const printed = page => [page.lead, ...page.seconds, page.outfits, ...page.pranks].filter(Boolean).map(s => s.id);

test('nobody reads news about themselves, in any part of the page', () => {
  const stories = [story('mine', 'rahul'), story('about-me', 'dadi', { people: ['dadi', 'rahul'] }), story('other', 'dadi'),
    story('prank-on-me', 'poo', { people: ['poo', 'rahul'], prank: true }), story('style-of-me', 'rahul', { show: 'style' })];
  const page = paperFor('rahul', stories, members, {}, { answers: [{ storyId: 'about-me', kind: 'proud', from: 'poo' }] });
  assert.deepStrictEqual(printed(page), ['other']);
  assert.strictEqual(page.laddoos, 0);
  assert.strictEqual(page.more, 0);
  assert.ok(!page.about.includes('rahul'));
});

test('what waits for a yes, is private or is quiet never appears', () => {
  const stories = [story('waiting', 'dadi', { sensitive: true }), story('yes-but-big', 'poo', { sensitive: true }), story('quiet', 'dadi', { show: 'tender' }),
    story('unsure', 'dadi', { unsure: ['bua'] }), story('kept-off', 'dadi'), story('boundary', 'yash', { topics: ['money'] }), story('fine', 'dadi')];
  const page = paperFor('rahul', stories, members, { off: ['kept-off'], yes: { 'yes-but-big': ['poo'] } });
  assert.deepStrictEqual(printed(page), ['fine']);
});

test('one story makes a paper with a lead and one call', () => {
  const page = paperFor('rahul', [story('only', 'poo', { show: 'style' })], members);
  assert.strictEqual(page.lead.id, 'only');
  assert.deepStrictEqual([page.seconds, page.outfits, page.pranks, page.more], [[], null, [], 0]);
  assert.deepStrictEqual(page.calls.map(c => c.who), ['poo']);
  assert.deepStrictEqual(page.about, ['poo']);
});

test('no story at all makes an empty paper', () => {
  const page = paperFor('rahul', [], members);
  assert.deepStrictEqual([page.lead, page.seconds, page.calls, page.about], [null, [], [], []]);
});

test('twelve stories fill one page: a lead with a picture, three more, the outfits, three calls and the rest counted', () => {
  const by = ['dadi', 'poo', 'rohan', 'yash'];
  const stories = Array.from({ length: 12 }, (_, i) => story(`s${i}`, by[i % 4], { ...(i === 5 && { photo: 'a.jpg' }), ...(i === 1 && { show: 'style' }), ...(i > 9 && { prank: true }) }));
  const page = paperFor('rahul', stories, members, {}, { answers: [{ storyId: 's0', kind: 'proud', from: 'poo' }, { storyId: 's0', kind: 'proud', from: 'poo' }, { storyId: 's2', kind: 'laugh', from: 'dadi' }] });
  assert.strictEqual(page.lead.id, 's5');
  assert.strictEqual(page.outfits.id, 's1');
  assert.strictEqual(page.seconds.length, 3);
  assert.strictEqual(page.pranks.length, 2);
  assert.strictEqual(page.more, 5);
  assert.strictEqual(page.laddoos, 1);
  assert.strictEqual(new Set(page.calls.map(c => c.who)).size, 3);
  assert.strictEqual(new Set(printed(page)).size, printed(page).length);
});

test('a call goes to whoever the question is about', () => {
  const tree = { anjali: { sex: 'f' }, krish: { sex: 'm' } };
  const homework = story('homework', 'anjali', { people: ['anjali', 'krish'], ask: 'Ask him the dog’s name.' });
  assert.deepStrictEqual(paperFor('rahul', [homework], members, {}, { tree }).calls.map(c => c.who), ['krish']);
  // When nobody in it fits, no call is better than a call to the wrong person.
  assert.deepStrictEqual(paperFor('rahul', [{ ...homework, people: ['anjali'] }], members, {}, { tree }).calls, []);
});

test('the question before sending names who the news is about, and only by name', () => {
  assert.strictEqual(beforeSending(['Dadi']), 'There is news about Dadi in here. Send it to anyone but Dadi?');
  assert.strictEqual(beforeSending(['Dadi', 'Poo', 'Yash']), 'There is news about Dadi, Poo and Yash in here. Send it to anyone but them?');
  assert.strictEqual(beforeSending([]), '');
  assert.strictEqual(listed(['Dadi', 'Poo']), 'Dadi and Poo');
});

test('a story still being told leads the page, ahead of an older one with a picture', () => {
  const stories = [story('note', 'yash', { photo: 'a.jpg' }), story('case', 'poo', { photo: 'b.jpg', series: { title: 'The case', part: 1, of: 1 } })];
  assert.strictEqual(paperFor('rahul', stories, members).lead.id, 'case');
});
