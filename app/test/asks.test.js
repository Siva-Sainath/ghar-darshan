// One question before anything is told: words from the main box go to "Who should hear this?", never straight out.
import test from 'node:test';
import assert from 'node:assert';
import data from '../src/data/raichand.json' with { type: 'json' };
import { decide } from '../src/core/decide.js';

const home = { members: data.people, viewer: 'rahul' };
const said = (words, action, sure = .99) => decide({ words, answer: action && { action, sure }, ...home });
const BLOOD = 'my blood test came back and the doctor says I have diabetes';

test('something to tell opens the screen that asks who should hear it', () => {
  const plan = said(BLOOD, 'share');
  assert.deepStrictEqual([plan.open, plan.params.words, plan.say], ['say', BLOOD, 'Who should hear this?']);
  assert.strictEqual(said('tell everyone I got the job', 'share').params.words, 'I got the job');
  // Nothing left to say: it opens blank.
  assert.deepStrictEqual([said('tell everyone', 'share').open, said('tell everyone', 'share').params.words], ['say', undefined]);
  // Half sure still asks first, and yes leads to the same question.
  assert.strictEqual(said(BLOOD, 'share', .5).offer.plan.open, 'say');
  assert.strictEqual(said('tell everyone I got the job', null).open, 'say');
});

test('private words that nothing else understood are answered kindly, with one person to tell', () => {
  for (const [action, sure] of [['unclear', .9], ['news', .1], [null]]) {
    // With no server the word matcher takes a name for a call, so that case names nobody.
    const words = action ? 'I had a big fight with Anjali' : 'we had a big fight last night';
    const plan = said(words, action, sure);
    assert.notStrictEqual(plan.say, said('hmm', 'unclear').say);
    assert.strictEqual(plan.open, undefined);
    assert.strictEqual(plan.offer.label, 'Tell one person');
    assert.deepStrictEqual([plan.offer.plan.open, plan.offer.plan.params.words, plan.offer.plan.params.pick], ['say', words, 'one']);
  }
});
