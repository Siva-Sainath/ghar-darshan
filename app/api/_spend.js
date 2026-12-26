// The purse. Everyone who opens the public link spends the same Sarvam credits (1 credit is ₹1), so what is spent is
// kept in one place: in Redis where there is one, else in one small file in Vercel Blob. A server takes ₹1 at a time
// from it before spending, and it is only changed if nobody else changed it first, so the limit holds however many
// servers run. If it can't be reached, nothing is spent: the show still plays, with its recorded voices.
import { get, put } from '@vercel/blob';
import { redisFrom } from './_store.js';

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
  // Written this way round so that a limit or a total that is not a number lets nothing through.
  if (!(purse.spent + amount <= limit.all && today + amount <= limit.day)) return null;
  return { spent: purse.spent + amount, day, today: today + amount };
}

const blob = {
  async read() {
    const got = await get(FILE, { access: 'private', useCache: false });
    return got ? { purse: await new Response(got.stream).json(), etag: got.blob.etag } : { purse: { spent: 0, day: '', today: 0 } };
  },
  write: (purse, etag) => put(FILE, JSON.stringify(purse), { access: 'private', contentType: 'application/json', addRandomSuffix: false, ...(etag ? { ifMatch: etag, allowOverwrite: true } : { allowOverwrite: false }) }),
};

// The new purse goes in only if the old one is still what was read. '' means there was none.
export const SWAP = `
if (redis.call('GET', KEYS[1]) or '') ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
return 1`;
const sound = p => {
  if (![p?.spent, p?.today].every(n => Number.isFinite(n) && n >= 0) || typeof p.day !== 'string') throw new Error('purse unreadable');
  return p;
};
// The same two moves as the file, on Redis. The first time, what was spent so far is copied from `old`, the file;
// if that can't be read either, this throws and nothing is spent. A Redis that fails never falls back to the file,
// which by then is behind.
export function redisPurse(redis, old) {
  return {
    async read() {
      const kept = await redis('GET', 'purse');
      if (kept !== null) return { purse: sound(JSON.parse(kept)), etag: kept };
      return { purse: sound(old ? (await old.read()).purse : { spent: 0, day: '', today: 0 }) };
    },
    async write(next, etag) {
      if (await redis('EVAL', SWAP, 1, 'purse', etag ?? '', JSON.stringify(next)) !== 1) throw new Error('changed');
    },
  };
}
export function purseStore(env = process.env, send) {
  const redis = redisFrom(env, send);
  return redis ? redisPurse(redis, env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID ? blob : null) : blob;
}

export function createPurse(store = purseStore(), clock = Date.now, limit = limits) {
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
