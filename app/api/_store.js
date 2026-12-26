// A Redis database reached over its REST address (Upstash), for the shared home and the credit purse.
// Vercel Blob allows too few writes a month to hold either of the two.

// One command in, its answer out. null when the database is not set up. Anything that goes wrong throws.
export function redisFrom(env = process.env, send = (...a) => fetch(...a)) {
  const [url, token] = env.KV_REST_API_URL && env.KV_REST_API_TOKEN ? [env.KV_REST_API_URL, env.KV_REST_API_TOKEN] : [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN];
  if (!url || !token) return null;
  return async (...command) => {
    const res = await send(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(command), signal: AbortSignal.timeout(5000) });
    const out = await res.json();
    if (!res.ok || out.error || !('result' in out)) throw new Error('redis');
    return out.result;
  };
}

export const KEEP_SECONDS = 14 * 86400, KEEP_THINGS = 400;
// The free database is 250 MB and also holds the purse, so one home may not fill it with pictures.
export const KEEP_BYTES = 8_000_000;
// One answer to a phone stays under what a Vercel function may send.
const PAGE_BYTES = 3_500_000;

// Scripts run whole, one at a time, so two phones writing together cannot lose or repeat anything.
// keys: family, log, meta (count and size), ids (what was already sent, and what can be answered).
export const ADD = `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
local had = redis.call('HGET', KEYS[4], ARGV[1])
if had then return tonumber(had) end
local n = redis.call('HINCRBY', KEYS[3], 'n', 1)
redis.call('RPUSH', KEYS[2], ARGV[2])
local bytes = redis.call('HINCRBY', KEYS[3], 'bytes', string.len(ARGV[2]))
redis.call('HSET', KEYS[4], ARGV[1], n)
for i = 6, #ARGV, 2 do redis.call('HSETNX', KEYS[4], ARGV[i], ARGV[i + 1]) end
while redis.call('LLEN', KEYS[2]) > tonumber(ARGV[3]) or (bytes > tonumber(ARGV[4]) and redis.call('LLEN', KEYS[2]) > 1) do
  bytes = redis.call('HINCRBY', KEYS[3], 'bytes', -string.len(redis.call('LPOP', KEYS[2])))
end
for i = 1, 4 do redis.call('EXPIRE', KEYS[i], ARGV[5]) end
return n`;
// Things are numbered from 1 for ever, so a number stays right after old ones are trimmed away.
export const SINCE = `
if redis.call('EXISTS', KEYS[1]) == 0 then return false end
local n = tonumber(redis.call('HGET', KEYS[3], 'n') or '0')
local first = n - redis.call('LLEN', KEYS[2]) + 1
local after = math.min(tonumber(ARGV[1]), n)
local at = math.max(after + 1, first)
local out, size = {}, 0
while at <= n do
  local thing = redis.call('LINDEX', KEYS[2], at - first)
  if #out > 0 and size + string.len(thing) > tonumber(ARGV[2]) then break end
  out[#out + 1] = thing
  size = size + string.len(thing)
  at = at + 1
end
return { at - 1, out }`;

const keys = home => [`home:${home}`, `home:${home}:log`, `home:${home}:meta`, `home:${home}:ids`];

export const homes = redis => ({
  open: (home, record) => redis('SET', keys(home)[0], JSON.stringify(record), 'EX', KEEP_SECONDS),
  async family(home) { const got = await redis('GET', keys(home)[0]); return got ? JSON.parse(got) : null; },
  // What a story or picture was, for whoever answers it: { by, to, about }.
  async answered(home, id) { const got = await redis('HGET', keys(home)[3], `ref:${id}`); return got ? JSON.parse(got) : null; },
  // The thing's number, or -1 when the home has expired. The same id from the same person is kept once.
  add(home, thing) {
    const meta = JSON.stringify({ by: thing.by, to: thing.to, about: thing.about });
    const refs = ['react', 'number'].includes(thing.kind) ? [] : [...new Set([thing.id, thing.body.id].filter(Boolean))].flatMap(id => [`ref:${id}`, meta]);
    return redis('EVAL', ADD, 4, ...keys(home), `sent:${thing.by}|${thing.id}`, JSON.stringify(thing), KEEP_THINGS, KEEP_BYTES, KEEP_SECONDS, ...refs);
  },
  // Every thing after a number, a page at a time, not yet filtered: { next, things }. null when the home is gone.
  async since(home, after) {
    const got = await redis('EVAL', SINCE, 3, ...keys(home).slice(0, 3), after, PAGE_BYTES);
    return got ? { next: got[0], things: got[1].map(t => JSON.parse(t)) } : null;
  },
});
