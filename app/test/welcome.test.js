import test from 'node:test';
import assert from 'node:assert';
import { whoAmI, hardIn, roomFor, colourIn } from '../src/core/welcome.js';

test('who you are is found by name or by place in the family', () => {
  assert.deepStrictEqual(whoAmI("I'm Rahul, the elder son. I live in London.", 'raichand'), { family: 'raichand', person: 'rahul' });
  assert.deepStrictEqual(whoAmI('I am Meenu', 'raichand'), { family: 'agarwal', person: 'meenu' });
  assert.deepStrictEqual(whoAmI('the elder son', 'menon'), { family: 'menon', person: 'arjun' });
  assert.deepStrictEqual(whoAmI('I am the grandson', 'agarwal'), { family: 'agarwal', person: 'golu' });
  assert.deepStrictEqual(whoAmI('the mother, from the Menons', 'raichand'), { family: 'menon', person: 'leela' });
  assert.strictEqual(whoAmI('hello there', 'raichand'), null);
});

test('what has been hard decides where you start', () => {
  assert.deepStrictEqual(hardIn('I miss eating with everyone'), ['eating']);
  assert.deepStrictEqual(hardIn('the time difference is awful'), ['time']);
  assert.deepStrictEqual(hardIn('I worry about my parents'), ['worry']);
  assert.deepStrictEqual(hardIn('my eyes are weak'), ['see']);
  assert.deepStrictEqual(hardIn('I feel so lonely here'), ['alone']);
  assert.deepStrictEqual(hardIn('purple umbrella'), []);
  assert.deepStrictEqual([roomFor(['eating']), roomFor(['worry']), roomFor(['time']), roomFor([])], ['kitchen', 'chai', 'living', 'living']);
});

test('a colour in the words picks the clothes', () => {
  assert.strictEqual(colourIn('the blue kurta'), 'blue');
  assert.strictEqual(colourIn('something nice'), null);
});
