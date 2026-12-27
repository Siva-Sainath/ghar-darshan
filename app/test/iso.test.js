import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buffer, boxes } from '../src/iso/draw.js';
import { HOMES } from '../src/iso/homes.js';
import { ROOMS, LABELS } from '../src/iso/rooms.js';
const read = f => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)));
const archive = read('archive'), families = read('families').families, kitchen = read('kitchen'), together = read('together');
const WANT = { living: ['tv', 'phone', 'radio', 'photos', 'diya', 'door-chai'], chai: ['cups', 'chair', 'clock', 'voicenote', 'door-living'], kitchen: ['stove', 'plate', 'door-living', ...kitchen.jars.map(j => `jar-${j.id}`)], archive: ['paper', ...archive.memories.slice(-5).map(m => m.id), 'm-new-5'], pets: ['bowl', 'ball', 'petphoto', 'door-kitchen'], bedroom: ['q-razai', 'q-alarm', 'q-mirror', 'door-living'] };

for (const room of Object.keys(ROOMS)) test(`${room}: every thing can be seen in every kind of home, laptop and phone`, () => {
  for (const home of Object.values(HOMES)) for (const [W, H, R, k] of [[1340, 588, 7.9, .32], [835, 830, 7.9, .3]]) {
    const b = buffer(W, H, W / 2, Math.round(H * k)), K = ROOMS[room](b, home, R, archive), at = boxes(b);
    for (const id of WANT[room]) { assert.ok(at[id], `${id} is missing in ${home.key} ${room}`); assert.ok(id.startsWith('door-') || LABELS[id] || archive.memories.some(m => m.id === id) || id === 'm-new-5', `${id} has no label`); }
    assert.ok(K.you && K.seats.length + 1 >= 5);
  }
});
test('every family fits its home, and every listed idea has a room and a reason', () => {
  for (const f of families) { const ids = f.cast ?? f.people.map(p => p.id); assert.ok(HOMES[f.home]); assert.ok(ids.includes(f.you)); }
  for (const x of [...together.tell, ...together.miss]) { assert.ok(ROOMS[x.room], x.id); assert.ok(together.why[x.why], x.id); }
});
