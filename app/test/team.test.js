import test from 'node:test';
import assert from 'node:assert';
import { TEAM, stepsFor } from '../src/core/team.js';
import { toStory } from '../src/core/newsroom.js';

test('everyone in the newsroom has one job and a plan for when it fails', () => {
  for (const [id, t] of Object.entries(TEAM)) for (const k of ['name', 'runs', 'job', 'fails']) assert.ok(t[k], `${id} ${k}`);
});
test('how it became news lists only what happened, and never credits a model that did not run', async () => {
  const members = [{ id: 'a', name: 'Ammamma', kin: {}, find: ['ammamma'] }, { id: 'r', name: 'Ravi', kin: {}, find: ['ravi'] }];
  const message = { id: '1', by: 'a', text: 'I made 12 jars of pickle today.' };
  const written = { means: 'Ammamma made 12 jars of pickle today.', news: true, headline: 'Ammamma made 12 jars', anchor: 'Ammamma made 12 jars of pickle today.', ask: 'Call Ammamma and ask.' };
  const withModel = stepsFor(await toStory(message, members, { writer: async () => written }), { spoken: true, words: message.text });
  assert.deepStrictEqual(withModel.slice(0, 2).map(s => s.runs), ['Dictate', 'Sarvam 105B']);
  assert.strictEqual(stepsFor({}, { spoken: true, words: 'x', wrote: 'Saaras' })[0].runs, 'Saaras');
  const alone = stepsFor(await toStory(message, members, { always: true }), { spoken: false });
  assert.ok(alone.length && alone.every(s => s.runs === 'House rules'), JSON.stringify(alone));
});
