import test from 'node:test';
import assert from 'node:assert';
import { createPurse, taking, limits, dayIn } from '../api/_spend.js';

const DAY = Date.parse('2026-12-26T10:00:00+05:30');
// A shared file that refuses a write when someone else wrote first, like the real one.
function shared(start = { spent: 0, day: '', today: 0 }) {
  let purse = start, etag = 0;
  return { get now() { return purse; }, read: async () => ({ purse, etag }), write: async (next, was) => { await null; if (was !== etag) throw new Error('changed'); purse = next; etag++; } };
}
test('many servers together never pass the limit', async () => {
  const file = shared(), servers = [1, 2, 3].map(() => createPurse(file, () => DAY, () => ({ all: 10, day: 100 })));
  const said = await Promise.all(Array.from({ length: 60 }, (_, i) => servers[i % 3](.5)));
  assert.ok(file.now.spent <= 10);
  assert.ok(said.filter(Boolean).length * .5 <= 10);
  assert.ok(said.includes(false));
});
test('one busy day cannot use up everything, and the next day opens again', () => {
  const full = { spent: 50, day: dayIn(DAY), today: 50 }, limit = { all: 200, day: 50 };
  assert.strictEqual(taking(full, 2, DAY, limit), null);
  assert.deepStrictEqual(taking(full, 2, DAY + 86400_000, limit), { spent: 52, day: '2026-12-27', today: 2 });
});
test('the judges’ part opens only when the hackathon closes', () => {
  const env = { SARVAM_BUDGET: '300', SARVAM_FOR_JUDGES: '400', SARVAM_PER_DAY: '100' };
  assert.strictEqual(limits(Date.parse('2026-12-29T23:59:00+05:30'), env).all, 300);
  assert.strictEqual(limits(Date.parse('2026-12-30T00:00:00+05:30'), env).all, 700);
  assert.strictEqual(limits(DAY, {}).all, 0);
});
test('if the file cannot be reached, nothing is spent', async () => {
  const purse = createPurse({ read: async () => { throw new Error('down'); } }, () => DAY, () => ({ all: 10, day: 10 }));
  assert.strictEqual(await purse(.1), false);
});
