// The purse. Everyone who opens the public link spends the same Sarvam credits (1 credit is ₹1), so what is spent is
// kept in one small file in Vercel Blob. A server takes ₹1 at a time from it before spending, and the file is only
// changed if nobody else changed it first, so the limit holds however many servers run. If the file can't be
// reached, nothing is spent: the show still plays, with its recorded voices.
import { get, put } from '@vercel/blob';

const FILE = 'purse.json', BLOCK = 1;
const JUDGING = Date.parse('2026-12-30T00:00:00+05:30');
export const dayIn = now => new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10);

// What may be spent in all, and in one day. The part kept for the judges opens when the hackathon closes.
export function limits(now, env = process.env) {
  const all = Number(env.SARVAM_BUDGET ?? 0), judges = now >= JUDGING ? Number(env.SARVAM_FOR_JUDGES ?? 0) : 0;
  return { all: all + judges, day: Number(env.SARVAM_PER_DAY ?? 0) };
}
// The purse after taking `amount`, or null when it is not allowed.
export function taking(purse, amount, now, limit) {
  const day = dayIn(now), today = purse.day === day ? purse.today : 0;
  if (purse.spent + amount > limit.all || today + amount > limit.day) return null;
  return { spent: purse.spent + amount, day, today: today + amount };
}

const blob = {
  async read() {
    const got = await get(FILE, { access: 'private', useCache: false });
    return got ? { purse: await new Response(got.stream).json(), etag: got.blob.etag } : { purse: { spent: 0, day: '', today: 0 } };
  },
  write: (purse, etag) => put(FILE, JSON.stringify(purse), { access: 'private', contentType: 'application/json', addRandomSuffix: false, ...(etag ? { ifMatch: etag, allowOverwrite: true } : { allowOverwrite: false }) }),
};

export function createPurse(store = blob, clock = Date.now, limit = limits) {
  let inHand = 0, turn = Promise.resolve();
  async function take(cost) {
    if (inHand >= cost) { inHand -= cost; return true; }
    const amount = Math.max(BLOCK, cost);
    for (let go = 0; go < 5; go++) {
      try {
        const { purse, etag } = await store.read(), next = taking(purse, amount, clock(), limit(clock()));
        if (!next) return false;
        await store.write(next, etag);
        inHand += amount - cost;
        return true;
      } catch { await new Promise(done => setTimeout(done, 60 + Math.random() * 200 * (go + 1))); }
    }
    return false;
  }
  // One at a time in this server, so two calls never count the same rupee.
  return cost => (turn = turn.then(() => take(cost)));
}
