import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { almirahFor, keeperOf } from '../src/core/almirah.js';
import { familyOf } from '../src/core/families.js';
import { shortcut } from '../src/core/decide.js';
import { placeIn } from '../src/core/places.js';

const photo = name => new URL(`../public/photos/${name}`, import.meta.url);

test('every thing in the almirah has a picture that exists, and somebody to ask who is not you', () => {
  const family = familyOf('raichand');
  for (const viewer of family.people.map(p => p.id)) {
    const things = almirahFor(family, viewer).shelves.flat();
    assert.ok(things.length >= 8);
    for (const t of things) {
      if (t.photo) assert.ok(existsSync(photo(t.photo)), t.photo);
      if (t.question) { assert.ok(t.ask, t.id); assert.notEqual(t.ask, viewer, `${t.id} asks ${viewer} about their own thing`); assert.ok(family.people.some(p => p.id === t.ask)); }
    }
  }
});

test('a family of your own gets the everyday almirah, asking the eldest', () => {
  const people = [{ id: 'me', role: 'son' }, { id: 'amma', role: 'grandmother' }, { id: 'sis', role: 'sister' }];
  assert.equal(keeperOf(people), 'amma');
  const book = almirahFor({ key: 'own-1', people }, 'me');
  assert.equal(book.title, 'The almirah');
  assert.ok(book.shelves.flat().filter(t => t.question).every(t => t.ask === 'amma'));
  assert.ok(almirahFor({ key: 'own-1', people }, 'amma').shelves.flat().filter(t => t.question).every(t => t.ask !== 'amma'));
});

test('asking for the almirah opens it, and news about it stays news', () => {
  for (const w of ['open the almirah', 'what’s in the almirah?', 'show me Dadi’s almirah', 'open the cupboard']) assert.equal(shortcut(w), 'almirah', w);
  assert.equal(shortcut('I cleaned the almirah today'), null);
  assert.equal(placeIn('the dog sat in the cupboard'), null);
});
