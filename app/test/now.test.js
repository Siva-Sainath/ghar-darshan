// What someone is doing now: one answer for the drawing, the lists and the call page.
import test from 'node:test';
import assert from 'node:assert';
import { familyOf } from '../src/core/families.js';
import { whereabouts } from '../src/core/now.js';
import { callWindow } from '../src/core/callwindow.js';

const raichand = familyOf('raichand');
// The clocks of a moment, from the time in Delhi. London is five and a half hours behind in winter.
const at = delhi => {
  const [h, m] = delhi.split(':').map(Number), mins = (h * 60 + m - 330 + 1440) % 1440;
  const words = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  return { ...raichand, clocks: [{ city: 'Delhi', offset: 330, time: delhi }, { city: 'London', offset: 0, time: words(mins) }] };
};
const inLiving = now => Object.entries(now).filter(([, x]) => x.room === 'living').map(([id]) => id);

test('asleep means asleep: no activity, not drawn, and the words say where', () => {
  const now = whereabouts(at('01:00'), raichand.people, 'rahul');
  for (const id of ['dadi', 'yash', 'nandini', 'anjali', 'krish']) {
    assert.ok(now[id].asleep, id);
    assert.strictEqual(now[id].doing, 'Asleep at home in Delhi');
    assert.strictEqual(now[id].room, null);
    assert.match(now[id].short, /^Until /);
  }
  // Those awake in London come to the living room, so the home is not empty.
  assert.deepStrictEqual(inLiving(now).sort(), ['poo', 'rohan']);
  for (const id of ['rohan', 'poo']) assert.strictEqual(now[id].doing, 'In the living room');
});

test('in the evening everyone is where the family left them', () => {
  const now = whereabouts(at('19:00'), raichand.people, 'rahul');
  for (const m of raichand.people.filter(p => p.id !== 'rahul')) {
    assert.ok(!now[m.id].asleep, m.id);
    assert.strictEqual(now[m.id].room, raichand.rooms[m.id]);
    assert.strictEqual(now[m.id].doing, raichand.doing[m.id]);
  }
});

test('at every half hour, for every seat, two others are up and the words, the room and the call agree', () => {
  for (const viewer of raichand.people.map(p => p.id)) for (let t = 0; t < 1440; t += 30) {
    const time = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, family = at(time);
    const now = whereabouts(family, raichand.people, viewer), where = `${viewer} ${time}`;
    assert.ok(inLiving(now).length >= 2 || !Object.values(now).some(x => x.asleep), where);
    for (const [id, x] of Object.entries(now)) {
      const member = raichand.people.find(p => p.id === id);
      assert.strictEqual(x.room === null, x.asleep, `${where} ${id}`);
      assert.strictEqual(/^Asleep/.test(x.doing), x.asleep, `${where} ${id} ${x.doing}`);
      assert.strictEqual(/^Asleep/.test(x.line), x.asleep, `${where} ${id} ${x.line}`);
      if (x.upLate) assert.ok(callWindow(member, family.clocks).asleep && /^Up (late|early)/.test(x.doing), `${where} ${id}`);
    }
  }
});

test('when the whole family would be asleep, a few are up, and say so', () => {
  const now = whereabouts(at('06:00'), raichand.people, 'rahul');
  const up = Object.values(now).filter(x => x.upLate);
  assert.strictEqual(up.length, 2);
  for (const x of up) {
    // Early for Delhi at six, late for London at half past twelve.
    assert.match(x.doing, /^Up (early|late) in the living room$/);
    assert.match(x.line, /voice note/);
  }
  // The littlest and Dadi are left to sleep.
  assert.ok(now.krish.asleep && now.dadi.asleep);
});
