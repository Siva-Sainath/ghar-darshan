import test from 'node:test';
import assert from 'node:assert';
import { sharedUpdates } from '../src/core/updates.js';

const line = more => ({ id: 'p1', from: 'rahul', to: 'all', words: 'I made dal.', at: 1000, hide: [], ...more });
const ids = (s, viewer, airs = () => true) => sharedUpdates(s, viewer, airs).map(m => m.id);

test('a line told to everyone is in the updates, once, for its sender and the others', () => {
  const s = { pictures: [line()], read: { p1: { kind: 'chat' } } };
  assert.deepEqual(ids(s, 'rahul'), ['p1']);
  assert.deepEqual(ids(s, 'dadi'), ['p1']);
  assert.equal(sharedUpdates(s, 'dadi', () => true)[0].text, 'I made dal.');
  // Its story may have come first, as a message with the same id.
  assert.deepEqual(ids({ ...s, sent: [{ id: 'p1' }] }, 'dadi'), []);
});
test('what was for one person, and the sample pictures, are not', () => {
  assert.deepEqual(ids({ pictures: [line({ to: 'dadi' }), line({ sample: true })], read: {} }, 'rahul'), []);
  assert.deepEqual(ids({ pictures: [line({ to: 'dadi' })], read: { p1: { kind: 'chat' } } }, 'dadi'), []);
});
test('nobody finds news about themselves here, or news still waiting', () => {
  assert.deepEqual(ids({ pictures: [line({ hide: ['dadi'] })], read: { p1: { kind: 'chat' } } }, 'dadi'), []);
  const story = { pictures: [line()], read: { p1: { kind: 'story', story: { id: 'm-p1' } } } };
  assert.deepEqual(ids(story, 'dadi', () => false), []);
  assert.deepEqual(ids(story, 'yash'), ['p1']);
  for (const kind of ['waiting', 'unsure', 'unread', 'refused']) {
    const s = { pictures: [line()], read: { p1: { kind, story: { id: 'm-p1' } } } };
    assert.deepEqual(ids(s, 'dadi'), [], kind);
    assert.deepEqual(ids(s, 'rahul'), ['p1'], kind);
  }
  assert.deepEqual(ids({ pictures: [line()], read: {} }, 'dadi'), []);
});
