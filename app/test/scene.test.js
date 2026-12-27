import test from 'node:test';
import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { familyOf } from '../src/core/families.js';
import { rundownFor } from '../src/core/rundown.js';
import { sceneFor, localTime } from '../src/core/scene.js';
import special from '../src/data/special.json' with { type: 'json' };

const f = familyOf('raichand');
const clocks = [{ city: 'Delhi', time: '21:14' }, { city: 'London', time: '15:44' }];
const parts = viewer => rundownFor(special, { audience: [viewer], members: f.people, stories: f.stories }).parts;
const part = (id, viewer = 'rahul') => parts(viewer).find(p => p.id === id);
const scene = (p, beat, speaker = p.beats[beat].by, at = 'part') => sceneFor({ at, part: p, beat, speaker, line: p.beats[beat].text }, { people: f.people, clocks });

test('each part has its own kind of picture', () => {
  const kinds = Object.fromEntries(parts('rahul').filter(p => p.kind !== 'cold').map(p => [p.id, scene(p, 0).kind]));
  assert.deepStrictEqual(kinds, { teases: 'teases', case: 'live', yash: 'phone', wardrobe: 'live', turn: 'turn', weather: 'weather', sport: 'phone', justin: 'justin', round: 'round', letters: 'letters', kicker: 'live' });
  // Their own message, and news the family has really sent, keep the pictures the news already has.
  assert.strictEqual(sceneFor({ at: 'cold', part: part('cold'), beat: 0 }, { people: f.people, clocks }), null);
  assert.strictEqual(sceneFor({ at: 'part', part: { ...part('justin'), sent: true, beats: [] }, beat: 0 }, { people: f.people, clocks }), null);
});
test('good news told with a yes has their photograph, their face, their words and the stamp', () => {
  const s = scene(part('justin'), 2, 'tara');
  assert.deepStrictEqual([s.photo, s.who.id, s.words, s.stamp.words, s.headline, s.note], ['sweet-hands.jpg', 'poo', 'He asked. I said yes!!', 'SHE SAID YES!', 'Poo is engaged!', 'Poo said we may tell you']);
  assert.deepStrictEqual(s.photos, ['sweet-hands.jpg']);
});
test('a photograph holds until the next one in the same part, and each is a real file', () => {
  const p = part('case');
  assert.deepStrictEqual(p.beats.map((b, i) => scene(p, i).photo), ['laddoo-box.jpg', 'laddoo-clue.jpg', 'laddoo-clue.jpg', 'laddoo-clue.jpg']);
  for (const x of parts('rahul')) for (const b of x.beats) if (b.photo) assert.ok(existsSync(`public/photos/${b.photo}`), b.photo);
});
test('the teases have a few huge words each, and end on the name of the channel', () => {
  const p = part('teases');
  const all = p.beats.map((b, i) => scene(p, i));
  assert.deepStrictEqual(all.map(s => s.words), ['Laddoos, missing', 'Fourteen lehengas', 'Ten kilometres', 'Dada’s letters', '']);
  assert.ok(all.every(s => s.hard));
  assert.strictEqual(all[4].kind, 'title');
});
test('who is talking is one of the two on the line, and nobody moves when nobody speaks', () => {
  const p = part('yash');
  assert.strictEqual(scene(p, 1).talking, 'yash');
  assert.strictEqual(scene(p, 0).talking, 'tara');
  assert.strictEqual(scene(p, 0, null).talking, null);
  assert.strictEqual(scene(p, 0).who.name, 'Yash');
  assert.strictEqual(scene(p, 0).who.city, 'Delhi');
  assert.strictEqual(scene(p, 0).who.time, '9:14 pm');
});
test('prints pile up only from the lines this viewer has heard', () => {
  const p = part('round');
  assert.deepStrictEqual(scene(p, 2).prints.map(x => x.photo), ['dabba.jpg', 'fan.jpg', 'kheer.jpg']);
  const rohans = part('round', 'rohan');
  assert.ok(!scene(rohans, rohans.beats.length - 1).prints.some(x => x.photo === 'fan.jpg'));
  assert.ok(scene(p, 2).prints.every(x => x.title));
});
test('the weather is drawn over a city only once its line has been said to this viewer', () => {
  const p = part('weather');
  assert.deepStrictEqual(scene(p, 0).skies, []);
  assert.deepStrictEqual(scene(p, 2).skies, ['sun', 'wind']);
  assert.deepStrictEqual(scene(p, 3).skies, ['sun', 'wind', 'rain']);
  assert.strictEqual(scene(p, 3).city, 'London');
  const hers = part('weather', 'rohan');
  assert.ok(!scene(hers, hers.beats.length - 1).skies.includes('rain'));
});
test('each city is day or night by its own clock', () => {
  assert.deepStrictEqual(scene(part('weather'), 0).cities, [{ city: 'Delhi', time: '9:14 pm', night: true }, { city: 'London', time: '3:44 pm', night: false }]);
  assert.deepStrictEqual(localTime([{ city: 'Delhi', time: '06:00' }], 'Delhi'), { time: '6:00 am', night: false });
});
test('the letters are quiet: no line crawls along the bottom', () => {
  assert.strictEqual(scene(part('letters'), 1).ticker, false);
  assert.strictEqual(scene(part('yash'), 1).ticker, true);
});
test('the box is stamped, the score is given, and somebody sits behind Krish', () => {
  assert.strictEqual(scene(part('secret', 'dadi'), 0).stamp.words, 'MACHINE PARTS');
  assert.strictEqual(scene(part('secret', 'dadi'), 1).stamp.words, 'MACHINE PARTS');
  assert.strictEqual(scene(part('wardrobe'), 2).stamp, null);
  assert.strictEqual(scene(part('wardrobe'), 3).stamp.words, '7/10');
  assert.strictEqual(scene(part('case'), 2).behind, null);
  assert.strictEqual(scene(part('case'), 3).behind, 'yash');
  // Yash is never shown the part he would be peeking into.
  assert.strictEqual(part('case', 'yash'), undefined);
});
test('between parts there is a title card, silent and blank before the letters', () => {
  assert.strictEqual(sceneFor({ at: 'between', part: part('case'), beat: null }, { people: f.people, clocks }).words, 'CASE FILE');
  assert.strictEqual(sceneFor({ at: 'between', part: part('letters'), beat: null }, { people: f.people, clocks }).words, '');
});
