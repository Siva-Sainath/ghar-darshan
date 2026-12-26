import test from 'node:test';
import assert from 'node:assert/strict';
import { buffer, boxes } from '../src/iso/draw.js';
import { HOMES } from '../src/iso/homes.js';
import { ROOMS, LABELS, QUIRKS } from '../src/iso/rooms.js';

const COURT = ['q-seat', 'q-ludo', 'q-chalk', 'q-scooter', 'q-knit', 'q-sparrows'];
const WINGS = ['q-cups', 'q-calendar', 'q-landline', 'q-almirah', 'q-quilts', 'q-machine', 'q-matka', 'q-door', 'q-height', 'q-keys', 'q-trophy', 'q-shrine'];

// A wide laptop screen, big enough to hold the house round the room.
const draw = (room, home) => { const b = buffer(1400, 700, 700, 190); ROOMS[room](b, home, 7.9, { memories: [] }); return boxes(b); };

for (const room of Object.keys(ROOMS)) test(`${room}: the house round it can be seen and every thing in it has words`, () => {
  const want = [...COURT, ...(['living', 'kitchen', 'archive'].includes(room) ? WINGS : ['q-pump'])];
  for (const home of Object.values(HOMES)) {
    const at = draw(room, home);
    for (const id of want) {
      assert.ok(at[id], `${id} is missing in ${home.key} ${room}`);
      assert.ok(LABELS[id] && QUIRKS[id], `${id} has no words`);
      assert.ok(QUIRKS[id].length <= 70, `${id} is too long to read at a glance`);
    }
  }
});
