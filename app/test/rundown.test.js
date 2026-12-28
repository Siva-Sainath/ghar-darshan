import test from 'node:test';
import assert from 'node:assert';
import { familyOf } from '../src/core/families.js';
import { peopleIn } from '../src/core/feed.js';
import { rundownFor } from '../src/core/rundown.js';
import special from '../src/data/special.json' with { type: 'json' };

const f = familyOf('raichand'), everyone = f.people.map(p => p.id);
const run = (audience, more = {}) => rundownFor(special, { audience: [audience].flat(), members: f.people, state: { yes: {}, off: [] }, stories: f.stories, ...more });
const ids = out => out.parts.map(p => p.id);
const beats = out => out.parts.flatMap(p => p.beats.map(b => ({ part: p, ...b })));
const texts = out => beats(out).map(b => b.text);
const sent = (id, by) => ({ id, by, people: [by], topics: ['food'], sent: true, show: 'matchbox', headline: id, anchor: `${id}.`, audio: {} });

test('someone the script is not about gets the whole running order, with the kicker in place of the hidden part', () => {
  const out = run('rahul');
  assert.deepStrictEqual(ids(out), ['cold', 'teases', 'case', 'yash', 'wardrobe', 'turn', 'weather', 'sport', 'justin', 'round', 'letters', 'kicker']);
  assert.strictEqual(out.heldBack, true);
  assert.ok(texts(out).includes('I can’t. Someone watching isn’t supposed to know yet.'));
  assert.ok(!texts(out).some(t => /nine laddoos in a box|quality check/.test(t)));
  assert.strictEqual(out.parts[0].story.source, out.parts[0].beats[0].text);
});

test('no beat ever names the person watching, by people or by name, for all eight', () => {
  for (const viewer of everyone) {
    const out = run(viewer), me = f.people.find(p => p.id === viewer);
    assert.ok(out.parts.length > 5, viewer);
    for (const b of beats(out)) {
      assert.ok(!b.people.includes(viewer), `${viewer} is in the people of: ${b.text}`);
      const words = new Set(b.text.toLowerCase().replace(/’s\b/g, '').split(/[^\p{L}]+/u));
      assert.ok(!me.find.some(n => words.has(n)), `${viewer} is named in: ${b.text}`);
    }
    // Krish does report the hidden part and sees it: it is not about him.
    for (const p of out.parts.filter(p => p.id !== 'secret')) assert.ok(!p.people.includes(viewer) && p.caller !== viewer && p.reporter !== viewer, `${viewer} is in part ${p.id}`);
  }
});

// Family words count too. "Beta" is Dadi talking to Tara, the one word that does not mean who it usually would.
test('no line a family member says calls the person watching by a family word', () => {
  for (const viewer of everyone) for (const b of beats(run(viewer))) if (everyone.includes(b.by) && !b.text.startsWith('Beta,'))
    assert.ok(!peopleIn(b.text, f.people, b.by).includes(viewer), `${viewer}: ${b.text}`);
});

test('the hidden part goes to those it is not about, and the kicker only to those it is about', () => {
  for (const viewer of everyone) {
    const got = ids(run(viewer)), about = ['rahul', 'yash'].includes(viewer);
    assert.strictEqual(got.includes('secret'), !about, viewer);
    assert.strictEqual(got.includes('kicker'), about, viewer);
    assert.strictEqual(run(viewer).heldBack, about, viewer);
  }
});

test('in a room, anyone it is about keeps the hidden part from all, and anyone the kicker names keeps the kicker', () => {
  assert.deepStrictEqual(ids(run(['dadi', 'rahul'])).filter(id => ['secret', 'kicker'].includes(id)), ['kicker']);
  const both = run(['rahul', 'krish']);
  assert.deepStrictEqual(ids(both).filter(id => ['secret', 'kicker'].includes(id)), []);
  assert.strictEqual(both.heldBack, false);
});

test('a hidden part that is kept off gives nobody a kicker', () => {
  const out = run('rahul', { state: { off: ['special-secret'] } });
  assert.ok(!ids(out).includes('secret') && !ids(out).includes('kicker'));
  assert.strictEqual(out.heldBack, false);
});

test('each city and each picture drops on its own, and a part with nothing left is gone', () => {
  const weather = viewer => run(viewer).parts.find(p => p.id === 'weather').beats.filter(b => !b.intro).map(b => b.city);
  assert.deepStrictEqual(weather('rahul'), ['Delhi', 'Delhi', 'London']);
  assert.deepStrictEqual(weather('rohan'), ['Delhi', 'Delhi']);
  assert.strictEqual(run('nandini').parts.find(p => p.id === 'round').beats.length, 2);
  assert.ok(!ids(run('dadi')).includes('letters'));
  assert.ok(!ids(run(['dadi', 'krish', 'rohan'])).includes('weather'));
});

test('a part with a real story needs that story to be airable', () => {
  assert.ok(!ids(run('rahul', { state: { off: ['engaged'] } })).includes('justin'), 'kept off');
  assert.ok(!ids(run('rahul', { state: { off: ['laddoo-1'] } })).includes('cold'));
  assert.ok(!ids(run('rahul', { stories: [] })).includes('justin'), 'no such story here');
  assert.ok(!ids(run('poo')).includes('justin'));
});

test('a boundary holds for the script as for any story', () => {
  const members = f.people.map(p => (p.id === 'poo' ? { ...p, prefs: { ...p.prefs, neverAbout: ['celebrations'] } } : p));
  assert.ok(!ids(run('rahul', { members })).includes('justin'));
});

test('news really sent goes in after the teases, and only its sender is not asked for theirs', () => {
  const out = run('rahul', { sent: [sent('m-a', 'dadi')] });
  assert.deepStrictEqual(ids(out).slice(0, 4), ['cold', 'teases', 'm-a', 'case']);
  assert.ok(ids(out).includes('turn'));
  assert.ok(!ids(run('dadi', { sent: [sent('m-a', 'dadi')] })).includes('turn'));
  assert.ok(out.parts[2].sent);
});

test('your own news is never in your show, but it still ends your turn', () => {
  const out = run('rahul', { sent: [sent('m-a', 'rahul')] });
  assert.ok(!ids(out).includes('m-a') && !ids(out).includes('turn'));
});

test('a sample line someone really sent is told once, as theirs', () => {
  const engaged = { ...f.stories.find(s => s.id === 'engaged'), sent: true };
  const out = run('rahul', { sent: [engaged], state: { yes: { engaged: ['poo'] } } });
  assert.ok(ids(out).includes('engaged') && !ids(out).includes('justin'));
});

test('sent news never counts as held back', () => {
  assert.strictEqual(run('dadi', { sent: [sent('m-a', 'dadi')] }).heldBack, false);
});

test('the script is told word for word, with every picture named', () => {
  const all = special.parts.flatMap(p => [p, ...(p.instead ? [p.instead] : [])]);
  assert.ok(!all.some(p => p.beats.some(b => b.text.includes('\''))), 'curly apostrophes only');
  for (const p of all) for (const b of p.beats) if (b.photo) assert.match(b.photo, /^[a-z-]+\.jpg$/);
});
