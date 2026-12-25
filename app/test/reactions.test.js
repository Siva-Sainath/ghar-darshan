import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import data from '../src/data/raichand.json' with { type: 'json' };
import reactions from '../src/data/reactions.json' with { type: 'json' };
import { stiff } from '../src/core/plain.js';

test('every reaction is from someone else in the family, on a real story, in a known way', () => {
  for (const r of reactions.seeded) {
    const story = data.stories.find(s => s.id === r.on);
    assert.ok(story, r.on);
    assert.ok(data.people.some(p => p.id === r.by) && r.by !== story.by, `${r.by} on ${r.on}`);
    assert.ok(reactions.kinds[r.kind], r.kind);
    if (story.show === 'tender') assert.ok(reactions.gentleOnly.includes(r.kind), `${r.kind} on a quiet story`);
    assert.deepStrictEqual(stiff(r.text), [], r.text);
    if (r.audio) assert.ok(fs.existsSync(new URL(`../public/audio/${r.audio}.mp3`, import.meta.url)), r.audio);
  }
});

test('one-tap answers: gentle news never gets a chappal, and the sender hears once who answered', async () => {
  const { quickKinds, whoAnswered, answersForYou } = await import('../src/core/family.js');
  assert.ok(quickKinds({ show: 'truck' }, reactions).includes('scold'));
  for (const quiet of [{ show: 'tender' }, { sensitive: 'health' }]) assert.deepStrictEqual(quickKinds(quiet, reactions), reactions.gentleOnly);
  for (const kind of Object.keys(reactions.kinds)) assert.ok(reactions.names[kind] && reactions.did[kind] && reactions.act[kind], kind);
  const story = { id: 'a', by: 'rahul', show: 'truck' }, sent = [
    { id: '1', storyId: 'a', kind: 'scold', from: 'dadi' }, { id: '2', storyId: 'a', kind: 'love', from: 'yash' },
    { id: '3', storyId: 'a', kind: 'love', from: 'rahul' }, { id: '4', storyId: 'b', kind: 'love', from: 'dadi' }];
  assert.deepStrictEqual(whoAnswered(story, sent, reactions), { scold: ['dadi'], love: ['yash', 'rahul'] });
  assert.deepStrictEqual(whoAnswered({ ...story, show: 'tender' }, sent, reactions).scold, undefined);
  const news = answersForYou([story, { id: 'b', by: 'poo' }], sent, 'rahul', []);
  assert.deepStrictEqual([news.last.from, news.others, news.ids], ['yash', 1, ['1', '2']]);
  assert.strictEqual(answersForYou([story], sent, 'rahul', ['1', '2']), null);
});
