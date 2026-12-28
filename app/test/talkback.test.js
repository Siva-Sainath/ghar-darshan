import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replyId, sampleAnswer, MOST_LINES } from '../src/core/talkback.js';
import { check, homePeople } from '../src/core/homelog.js';

test('each line of a conversation has its own id, and the first keeps the old one', () => {
  assert.equal(replyId('m-s3', 'dadi', 'rahul', 0), 're:m-s3:dadi:rahul');
  assert.equal(replyId('m-s3', 'dadi', 'rahul', 3), 're:m-s3:dadi:rahul:3');
  assert.notEqual(replyId('m-s3', 'dadi', 'rahul', 1), replyId('m-s3', 'rahul', 'dadi', 1));
  assert.ok(MOST_LINES >= 6);
});

test('the pretend family answers back, and every answer leads to a call', () => {
  for (const who of ['dadi', 'yash', 'nandini', 'rahul', 'anjali', 'rohan', 'poo', 'krish']) {
    assert.match(sampleAnswer(who, 0), /call|ring/i);
    assert.match(sampleAnswer(who, 5), /call|ring/i);
  }
  assert.equal(sampleAnswer('stranger'), null);
});

test('a later line is a thing the server takes like the first', () => {
  const people = homePeople({ family: 'raichand' });
  const known = { by: 'rahul', about: [] };
  const second = { id: replyId('m-s3', 'dadi', 'rahul', 1), kind: 'reply', by: 'dadi', to: 'rahul', body: { id: replyId('m-s3', 'dadi', 'rahul', 1), storyId: 'm-s3', text: 'And another thing' } };
  assert.equal(check(second, people, known).ok, true);
});
