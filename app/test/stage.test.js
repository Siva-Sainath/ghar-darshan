import test from 'node:test';
import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { FAMILIES, familyOf } from '../src/core/families.js';
import { stageFor, roomSrc } from '../src/core/stage.js';
import { LOOK } from '../src/art/people.js';

test('every story in every family has somebody to show and a room to show them in', () => {
  for (const { id } of FAMILIES) {
    const family = familyOf(id);
    for (const story of family.stories) {
      const stage = stageFor(story, { home: family.home, sprites: family.sprites });
      assert.ok(LOOK[stage.who], `${id}/${story.id}: ${stage.who}`);
      assert.ok(existsSync(new URL(`../public${roomSrc(stage.room)}`, import.meta.url)), `${id}/${story.id}: ${stage.room}`);
    }
  }
});

test('food is told from the kitchen, and nobody is put on screen for the desk', () => {
  assert.strictEqual(stageFor({ by: 'nandini', show: 'matchbox', people: [] }, { home: 'north' }).room, 'north-kitchen');
  assert.strictEqual(stageFor({ by: 'desk', people: ['desk', 'poo'] }).who, 'poo');
});
