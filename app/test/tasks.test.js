import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/data/raichand.json' with { type: 'json' };
import archive from '../src/data/archive.json' with { type: 'json' };
import { tasksIn, prankIn, memoryIn } from '../src/core/tasks.js';
import { decide } from '../src/core/decide.js';

const home = { members: data.people, viewer: 'rahul', family: 'raichand', memories: archive.memories };
const split = words => tasksIn(words, data.people, 'rahul');

test('several jobs in one breath come apart, and “him” is whoever was last named', () => {
  assert.deepEqual(split('Play a monkey prank on Rohan, show me the train memory and then call him.'), ['Play a monkey prank on Rohan', 'show me the train memory', 'call Rohan']);
  assert.deepEqual(split('go to the kitchen and call Dadi'), ['go to the kitchen', 'call Dadi']);
  assert.deepEqual(split('Make it a village house. What is the latest news?'), ['Make it a village house', 'What is the latest news?']);
  assert.equal(split('play the news then play the news then play the news then play the news then play the news').length, 4);
});

test('one thing stays one thing, and a message keeps its words', () => {
  for (const words of ['show pictures of mum and dad', 'tell mum I reached and will call later', 'bigger words', 'call Dadi', 'I want to hear my grandmother, ring her']) assert.deepEqual(split(words), [words]);
  assert.deepEqual(split('go to the kitchen and tell mum I am home and hungry'), ['go to the kitchen', 'tell mum I am home and hungry']);
});

test('the named prank and the named day are picked', () => {
  assert.equal(prankIn('do the monkey prank on Rohan'), 'monkey');
  assert.equal(prankIn('throw a chappal at Yash'), 'chappal');
  const prank = decide({ words: 'play the monkey prank on Rohan', ...home });
  assert.deepEqual([prank.open, prank.params.to, prank.params.prank], ['prank', 'rohan', 'monkey']);
  assert.equal(memoryIn('show me the train memory', archive.memories), 'm-train');
  assert.equal(memoryIn('what happened in 2023', archive.memories), 'm-diwali');
  const day = decide({ words: 'show me the memory of the train', ...home });
  assert.deepEqual([day.open, day.params.id], ['memory', 'm-train']);
});
