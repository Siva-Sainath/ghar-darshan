import test from 'node:test';
import assert from 'node:assert/strict';
import { unsafe, twoSentences, canLift, jarsFor, recipesFor, CANT } from '../src/core/cooking.js';
import { POST } from '../api/cook.js';

test('allergy, illness and food safety are never judged', () => {
  for (const q of ['is it safe to eat', 'Krish has a nut allergy', 'the milk smells sour', 'I left it out all night', 'she has a fever, can she have this']) assert.ok(unsafe(q), q);
  for (const q of ['it is too salty', 'how long for the rice', 'I will add more chilli', 'can I use oil']) assert.ok(!unsafe(q), q);
});
test('a risky question is answered without any call', async () => {
  const res = await POST(new Request('http://x', { method: 'POST', body: JSON.stringify({ question: 'is this safe', title: 'Dal', lines: ['Cook it.'] }) }));
  assert.equal((await res.json()).answer, CANT);
});
test('answers are two sentences at most', () => assert.equal(twoSentences('Add **water**. Then boil it. Then eat.'), 'Add water. Then boil it.'));
test('a jar opens only for who it is for', () => {
  const dabba = jarsFor('raichand').find(j => j.id === 'dabba');
  assert.ok(canLift(dabba, 'rahul') && canLift(dabba, 'nandini') && !canLift(dabba, 'dadi'));
});
test('other families get empty jars and unnamed recipes', () => {
  assert.ok(jarsFor('agarwal').every(j => !j.words));
  assert.ok(recipesFor('agarwal').every(r => r.by === null));
});
