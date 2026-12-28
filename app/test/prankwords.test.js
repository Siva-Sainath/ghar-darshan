import test from 'node:test';
import assert from 'node:assert';
import { prankFor, pranksSaid } from '../src/core/tasks.js';
import { shortcut, decide } from '../src/core/decide.js';
import { familyOf } from '../src/core/families.js';

test('a prank described in your own words finds the one it sounds like', () => {
  assert.strictEqual(prankFor('throw colour all over Rohan'), 'holi');
  assert.strictEqual(prankFor('let a cow walk into Papa’s room'), 'cow');
  assert.strictEqual(prankFor('scare Yash with a ghost'), 'jump');
  assert.strictEqual(prankFor('his phone keeps ringing and ringing'), 'calls');
  assert.strictEqual(prankFor('fill the floor with lots of slippers'), 'slippers');
  assert.strictEqual(prankFor('a gift inside a gift inside a gift'), 'boxes');
  assert.strictEqual(prankFor('a train arrives in the kitchen'), 'station');
  // A room or a way of moving in common is not enough: these become their own prank.
  assert.strictEqual(prankFor('a dog runs around the courtyard'), null);
  assert.strictEqual(prankFor('an elephant walks across the living room floor'), null);
  assert.strictEqual(prankFor('xyzzy'), null);
});

test('asking what pranks there are gets them all, said out loud', () => {
  for (const words of ['what pranks can you do', 'tell me all the pranks', 'which pranks do you have', 'list your pranks']) assert.strictEqual(shortcut(words), 'pranks', words);
  const said = pranksSaid();
  assert.match(said, /Rishta aunty/);
  assert.match(said, /describe one/);
  const f = familyOf('raichand');
  const out = decide({ words: 'what pranks can you do', members: f.people, viewer: f.you, memories: [] });
  assert.strictEqual(out.open, 'prank');
});

test('asking to add someone to the family opens the place to do it', () => {
  for (const words of ['add someone to the family', 'add my cousin', 'add Riya to our family', 'add a new family member']) assert.strictEqual(shortcut(words), 'addperson', words);
  assert.notStrictEqual(shortcut('add a reminder'), 'addperson');
  const f = familyOf('raichand');
  const out = decide({ words: 'add my sister', members: f.people, viewer: f.you, memories: [] });
  assert.strictEqual(out.open, 'easy');
  assert.deepStrictEqual(out.params, { add: true });
});
