import test from 'node:test';
import assert from 'node:assert';
import { FAMILIES, familyOf, customFamily, clockFor } from '../src/core/families.js';
import { mayAir, bulletinFor } from '../src/core/bulletin.js';
import { decide } from '../src/core/decide.js';
import { peopleIn } from '../src/core/feed.js';
import { createDirector } from '../src/core/director.js';
import { callWindow } from '../src/core/callwindow.js';

test('every family loads with people, a viewer, a clock for each city and a cast', () => {
  assert.strictEqual(FAMILIES.length, 5);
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
  assert.strictEqual(menon.relation('arjun', 'leela').line, 'your mother');
  assert.strictEqual(menon.relation('arjun', 'ammamma').line, 'your grandmother');
  assert.strictEqual(menon.relation('arjun', 'unni').line, 'your brother');
  assert.strictEqual(menon.relation('raghavan', 'ammamma').line, 'your mother-in-law');
  assert.strictEqual(agarwal.relation('meenu', 'babuji').line, 'your father');
  assert.strictEqual(agarwal.relation('meenu', 'sunita').line, 'your brother’s wife');
  assert.strictEqual(agarwal.relation('sunita', 'maaji').line, 'your mother-in-law');
  assert.strictEqual(saraf.relation('pinky', 'kabir').line, 'your husband');
  assert.strictEqual(saraf.relation('kabir', 'ronak').line, 'your brother');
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
  // A short evening: three of their stories, read out in full.
  assert.strictEqual(f.stories.filter(s => spoken.some(l => l.text === s.anchor)).length, 3);
  assert.ok(!spoken.some(l => /Kabir/.test(l.text)));
});

test('there is always company in the living room', () => {
  for (const { id, you, home } of FAMILIES) {
    const there = familyOf(id).cast(you).filter(c => c.room === 'living' && !c.you);
    assert.ok(there.length >= (home === 'joint' ? 3 : 2), `${id} ${there.length}`);
  }
});

test('a family you type in knows who everyone is to everyone', () => {
  const own = customFamily({ name: 'The Raos', home: 'south', city: 'Kochi', you: { name: 'Ravi', sex: 'm', city: 'London' }, people: [
    { id: 'a', name: 'Sita', is: 'mother', call: 'Amma' }, { id: 'b', name: 'Kamala', is: 'nani' }, { id: 'c', name: 'Hari', is: 'brother' }, { id: 'd', name: 'Mohan', is: 'brother' },
    { id: 'e', name: 'Priya', is: 'bhabhi', of: 'd' }, { id: 'f', name: 'Latha', is: 'masi' }, { id: 'g', name: 'Tara', is: 'cousinf', of: 'f' }, { id: 'h', name: 'Jo', is: 'cousinf', of: '~masi' }, { id: 'i', name: 'Bala', is: 'friend', sex: 'm' }, { id: 'x', name: ' ', is: 'son' }] });
  const f = familyOf('own', own), is = (a, b) => f.relation(a, b)?.line;
  assert.strictEqual(f.people.length, 10);
  assert.strictEqual(f.you, 'own-me');
  assert.strictEqual(is('own-me', 'b'), 'your grandmother');
  assert.strictEqual(f.relation('own-me', 'b').detail, 'your mother’s mother');
  assert.strictEqual(is('d', 'e'), 'your wife');
  assert.strictEqual(is('c', 'e'), 'your brother’s wife');
  assert.strictEqual(is('a', 'e'), 'your daughter-in-law');
  assert.strictEqual(is('f', 'g'), 'your daughter');
  assert.strictEqual(is('f', 'h'), 'your sister’s daughter');
  assert.strictEqual(is('g', 'h'), 'your cousin');
  assert.strictEqual(is('own-me', 'i'), undefined); // like family: we don't make up a tie
  assert.deepStrictEqual(peopleIn('call amma', f.people, 'own-me'), ['a']);
  assert.strictEqual(new Set(f.cast('own-me').map(c => c.id)).size, 10);
});

test('nobody in a sample family is a stranger', () => {
  for (const { id } of FAMILIES) { const f = familyOf(id); for (const a of f.people) for (const b of f.people) if (a !== b) assert.ok(f.relation(a.id, b.id)?.line, `${id}: ${a.id} to ${b.id}`); }
  assert.strictEqual(familyOf('raichand').relation('poo', 'krish').line, 'your sister’s son');
  assert.strictEqual(familyOf('raichand').relation('dadi', 'krish').line, 'your great-grandson');
});

test('every city shows its real time, summer time and all', () => {
  const at = iso => ['Kochi', 'London', 'Toronto', 'Dubai'].map(c => clockFor(c, new Date(iso)).time);
  assert.deepStrictEqual(at('2026-12-25T14:10:00Z'), ['19:40', '14:10', '09:10', '18:10']);
  assert.deepStrictEqual(at('2026-07-01T14:10:00Z'), ['19:40', '15:10', '10:10', '18:10']);
  assert.strictEqual(clockFor('Toronto', new Date('2026-12-25T02:00:00Z')).offset, -300);
});

test('in a new family only grandparents are drawn grey, however many parents and uncles there are', () => {
  const GREY = ['dadi', 'lata', 'maaji', 'ammamma', 'babuji', 'joseph', 'raghavan', 'yash', 'harish', 'ila'];
  const person = (id, is, sex) => ({ id, name: id, is, sex });
  const family = familyOf('own', customFamily({ fid: 'g', name: 'x', home: 'modern', city: 'Pune', you: { name: 'Asha', sex: 'f' }, people: [
    person('p1', 'father', 'm'), person('p2', 'mother', 'f'), person('p3', 'chacha', 'm'), person('p4', 'mama', 'm'), person('p5', 'bua', 'f'), person('p6', 'masi', 'f'),
    person('p7', 'sasur', 'm'), person('p8', 'saas', 'f'), person('p9', 'dadi', 'f'), person('p10', 'nana', 'm')] }));
  for (const { id } of family.people) assert.equal(GREY.includes(family.sprites[id]), ['p9', 'p10'].includes(id), `${id}: ${family.sprites[id]}`);
  // With grandchildren and nobody older, the one typing is the grandparent.
  const nani = familyOf('own', customFamily({ fid: 'h', name: 'x', home: 'modern', city: 'Pune', you: { name: 'Asha', sex: 'f' }, people: [person('p1', 'daughter', 'f'), person('p2', 'grandson', 'm')] }));
  assert.ok(GREY.includes(nani.sprites['own-me']));
  assert.ok(!GREY.includes(nani.sprites.p1));
});
