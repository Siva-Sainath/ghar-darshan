import test from 'node:test';
import assert from 'node:assert';
import { fitText, mayLeave, toSend, kickerFor, gagFor, newsOf } from '../src/ui/broadcast.js';
import { captions, timeline, videoKind } from '../src/ui/exportShow.js';

// Every letter is half as wide as the type is tall.
const measure = (text, size) => text.length * size * .5;

test('words shrink until they fit in two lines, and none are lost', () => {
  const headline = 'The dog ate Krish’s homework, and nobody at home can say which dog';
  const out = fitText(measure, headline, 400, 2, 60);
  assert.ok(out.lines.length <= 2 && out.size < 60);
  assert.ok(out.lines.every(l => measure(l, out.size) <= 400));
  assert.strictEqual(out.lines.join(' '), headline);
  const long = fitText(measure, 'Aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 100, 2, 60);
  assert.ok(measure(long.lines[0], long.size) <= 100);
});
test('two lines are evened out, so no word sits alone', () => {
  assert.deepStrictEqual(fitText(measure, 'Six outfits for one lunch', 260, 2, 20).lines, ['Six outfits for one lunch']);
  // Plain wrapping would leave "lunch" by itself.
  assert.deepStrictEqual(fitText(measure, 'Six outfits for one lunch', 230, 2, 20).lines, ['Six outfits', 'for one lunch']);
});

const story = (id, more) => ({ id, headline: id, anchor: `${id}.`, show: 'matchbox', people: [], ...more });
test('big news and quiet news never leave home', () => {
  assert.ok(mayLeave(story('dal')));
  assert.ok(!mayLeave(story('engaged', { sensitive: true, show: 'card' })));
  assert.ok(!mayLeave(story('letters', { show: 'tender' })));
  assert.ok(!mayLeave(null));
});
test('the video takes at most three of tonight’s stories, without those left out', () => {
  const items = [story('a'), story('b', { sensitive: true }), story('c'), story('d', { show: 'tender' }), story('e'), story('f')].map(s => ({ story: s }));
  assert.deepStrictEqual(toSend(items).map(s => s.id), ['a', 'c', 'e']);
  // Leaving one out does not quietly bring another in.
  assert.deepStrictEqual(toSend(items, ['c']).map(s => s.id), ['a', 'e']);
});
test('the tab, the sticker and the photo suit the story', () => {
  assert.strictEqual(kickerFor(story('a')), 'BREAKING NEWS');
  assert.strictEqual(kickerFor(story('a'), { justIn: true }), 'JUST IN');
  assert.strictEqual(kickerFor(story('a'), { tape: { year: '2014' } }), 'FROM THE ALBUM, 2014');
  assert.strictEqual(kickerFor(story('a', { show: 'tender' })), 'FROM HOME');
  assert.strictEqual(gagFor(story('a', { gag: 'Which dog?', scene: { tag: 'old' } })), 'Which dog?');
  assert.strictEqual(gagFor(story('a', { scene: { tag: 'Venue: home' } })), 'Venue: home');
  assert.strictEqual(gagFor(story('a', { show: 'tender', gag: 'no' })), '');
  assert.strictEqual(newsOf(story('a', { photo: 'kheer.jpg', sample: true })).src, '/photos/kheer.jpg');
  // An old tape never borrows tonight's photo.
  assert.strictEqual(newsOf(story('a', { photo: 'kheer.jpg' }), { tape: { id: 't', year: '1999', headline: 'Old' } }).src, null);
});

test('captions follow the sound a sentence at a time', () => {
  const out = captions('He made dal. He ate it anyway!', 2, 4);
  assert.deepStrictEqual(out.map(c => c.words), ['He made dal.', 'He ate it anyway!']);
  assert.strictEqual(out[0].from, 2);
  assert.ok(Math.abs(out[1].to - 6) < 1e-9);
});
test('the video opens, tells each story with its joke, and closes', () => {
  const lines = [{ text: 'One.' }, { text: 'Two.', joke: true }];
  const plan = timeline([{ story: {}, lines }, { story: {}, lines: [lines[0]] }], () => 4);
  const [a, b] = plan.parts;
  assert.strictEqual(a.from, 3);
  assert.strictEqual(a.gagAt, a.sounds[1].at);
  assert.ok(b.from === a.to && b.gagAt < b.to && plan.closing === b.to && plan.total > plan.closing);
});
test('mp4 first, then webm', () => {
  assert.match(videoKind(() => true), /^video\/mp4/);
  assert.match(videoKind(k => k.includes('webm')), /vp9/);
  assert.strictEqual(videoKind(() => false), null);
});
