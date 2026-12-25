import test from 'node:test';
import assert from 'node:assert';
import { SPOTS, START, PEOPLE_SPOTS, isSolid, isWall, THINGS, roomAt } from '../src/world/map.js';
import { findPath } from '../src/world/path.js';

const reaches = (from, to) => (from.x === to.x && from.y === to.y) || (p => p.length && p.at(-1).x === to.x && p.at(-1).y === to.y)(findPath(from, to, isSolid));

test('every room spot can be walked to from the gate and from every other spot', () => {
  for (const [name, spot] of Object.entries(SPOTS)) {
    assert.ok(!isSolid(spot.x, spot.y), `${name} is inside something`);
    assert.ok(reaches(START, spot), `gate to ${name}`);
    for (const [other, to] of Object.entries(SPOTS)) assert.ok(reaches(spot, to), `${name} to ${other}`);
  }
});

test('a walk never crosses a wall or furniture', () => {
  for (const tile of findPath(START, SPOTS.study, isSolid)) assert.ok(!isSolid(tile.x, tile.y));
});

test('a solid target means as near as you can get', () => {
  const path = findPath(START, { x: 15, y: 14 }, isSolid), end = path.at(-1);
  assert.ok(Math.abs(end.x - 15) + Math.abs(end.y - 14) === 1);
});

test('nobody sits inside a wall, and every room has its own tiles', () => {
  for (const [id, s] of Object.entries(PEOPLE_SPOTS)) assert.ok(!isWall(s.x, s.y), id);
  assert.deepStrictEqual(['kitchen', 'living', 'study', 'court'], [SPOTS.kitchen, SPOTS.living, SPOTS.study, SPOTS.court].map(s => roomAt(s.x, s.y)));
  assert.ok(THINGS.tv && THINGS.phone && THINGS.paper);
});
