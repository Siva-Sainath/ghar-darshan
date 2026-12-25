import test from 'node:test';
import assert from 'node:assert';
import { FAMILIES, familyOf, customFamily, clockFor } from '../src/core/families.js';
import { mayAir, bulletinFor } from '../src/core/bulletin.js';
import { decide } from '../src/core/decide.js';
import { peopleIn } from '../src/core/feed.js';
import { createDirector } from '../src/core/director.js';
import { callWindow } from '../src/core/callwindow.js';

test('every family loads with people, a viewer, a clock for each city and a cast', () => {
  assert.strictEqual(FAMILIES.length, 4);
  for (const { id } of FAMILIES) {
    const f = familyOf(id);
    assert.ok(f.people.some(p => p.id === f.you), id);
    for (const p of f.people) {
      assert.ok(f.clocks.some(c => c.city === p.city), `${id} ${p.city}`);
      assert.ok(callWindow(p, f.clocks).line);
      assert.ok(f.doing[p.id] && f.rooms[p.id], `${id} ${p.id}`);
    }
    assert.strictEqual(f.cast(f.you).filter(c => c.you).length, 1);
    assert.ok(bulletinFor([f.you], f.stories, f.people).items.length, id);
  }
});

test('nobody in any family sees news about themselves', () => {
  for (const { id } of FAMILIES) {
    const f = familyOf(id);
    for (const viewer of f.people) for (const story of f.stories) {
      if (mayAir(story, [viewer.id], f.people, {})) assert.ok(story.by !== viewer.id && !story.people.includes(viewer.id), `${id} ${viewer.id} ${story.id}`);
    }
  }
});

test('relations and family words come from the chosen family', () => {
  const menon = familyOf('menon'), agarwal = familyOf('agarwal'), saraf = familyOf('saraf');
  assert.strictEqual(menon.relation('arjun', 'leela'), 'your mother');
  assert.strictEqual(menon.relation('arjun', 'ammamma'), 'your grandmother');
  assert.strictEqual(menon.relation('arjun', 'unni'), 'your brother');
  assert.strictEqual(menon.relation('raghavan', 'ammamma'), null); // mother or mother-in-law: not told, not guessed
  assert.strictEqual(agarwal.relation('meenu', 'babuji'), 'your father');
  assert.strictEqual(agarwal.relation('meenu', 'sunita'), "your brother's wife");
  assert.strictEqual(agarwal.relation('sunita', 'maaji'), 'your mother-in-law');
  assert.strictEqual(saraf.relation('pinky', 'kabir'), 'your husband');
  assert.strictEqual(saraf.relation('kabir', 'ronak'), 'your brother');
  assert.deepStrictEqual(peopleIn('call amma and achan', menon.people, 'arjun').sort(), ['leela', 'raghavan']);
  assert.deepStrictEqual(peopleIn('ask bhabhi', agarwal.people, 'meenu'), ['sunita']);
});

test('the home offers people from this family, never the Raichands', () => {
  for (const { id } of FAMILIES.slice(1)) {
    const f = familyOf(id), names = new Set(f.people.map(p => p.name));
    for (const action of ['cooking', 'advice']) {
      const out = decide({ words: 'help with dal', answer: { action, sure: .9 }, members: f.people, viewer: f.you, cooks: f.cooks, advisers: f.advisers });
      assert.ok(names.has(out.offer.label.replace('See when to call ', '')), `${id} ${action} ${out.offer.label}`);
    }
  }
});

test('stories with no recording still play, as text', async () => {
  const f = familyOf('saraf'), spoken = [];
  const director = createDirector({ say: async l => spoken.push(l), wait: async () => {}, context: () => ({ audience: ['kabir'], members: f.people, stories: f.stories, tapes: f.tapes, state: {}, desk: f.desk }) });
  await director.start();
  assert.ok(spoken.some(l => /dabba/.test(l.text)));
  assert.ok(!spoken.some(l => /Kabir/.test(l.text)));
});

test('there is always company in the living room', () => {
  for (const { id, you, home } of FAMILIES) {
    const there = familyOf(id).cast(you).filter(c => c.room === 'living' && !c.you);
    assert.ok(there.length >= (home === 'joint' ? 3 : 2), `${id} ${there.length}`);
  }
});

test('a family you type in starts empty, and borrows a face for each person', () => {
  const own = customFamily({ name: 'The Raos', home: 'south', city: 'Kochi', you: 1, people: [{ name: 'Sita', role: 'mother' }, { name: 'Ravi', role: 'son', city: 'London' }, { name: ' ', role: 'son' }] });
  const f = familyOf('own', own);
  assert.strictEqual(f.people.length, 2);
  assert.strictEqual(f.you, 'own-1');
  assert.strictEqual(f.relation('own-1', 'own-0'), 'your mother');
  assert.strictEqual(f.stories.length, 0);
  assert.strictEqual(new Set(f.cast('own-1').map(c => c.id)).size, 2);
});

test('the demo evening is 7:40 in India', () => {
  assert.deepStrictEqual([clockFor('Kochi').time, clockFor('London').time, clockFor('Toronto').time, clockFor('Dubai').time], ['19:40', '14:10', '09:10', '18:10']);
});
