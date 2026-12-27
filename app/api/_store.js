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
// A seat is a person in the home. The first to claim it gets it: looked at and taken in one go. Seats live beside the
// home's counts, so they end with the home. ARGV[2] is what the seat is marked with: the fingerprint of the claiming
// phone's token, so that a phone whose answer was lost can ask again, or '1' for nobody's.
export const CLAIM = `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
local got = redis.call('HSETNX', KEYS[2], ARGV[1], ARGV[2])
redis.call('PEXPIRE', KEYS[2], redis.call('PTTL', KEYS[1]))
if got == 0 and ARGV[2] ~= '1' and redis.call('HGET', KEYS[2], ARGV[1]) == ARGV[2] then return 1 end
return got`;
// Things are numbered from 1 for ever, so a number stays right after old ones are trimmed away.
export const SINCE = `
if redis.call('EXISTS', KEYS[1]) == 0 then return false end
-- A personal link marks its seat the first time it is used.
if ARGV[3] ~= '' and redis.call('HSETNX', KEYS[3], 'seat:' .. ARGV[3], 1) == 1 then redis.call('PEXPIRE', KEYS[3], redis.call('PTTL', KEYS[1])) end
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
local ins = {}
if ARGV[4] == '1' then
  for _, field in ipairs(redis.call('HKEYS', KEYS[3])) do
    if string.sub(field, 1, 5) == 'seat:' then ins[#ins + 1] = string.sub(field, 6) end
  end
end
return { at - 1, out, ins }`;

// An agent key works only while its version is the one kept here, beside the home's counts, so it ends with the home.
// ARGV: the field, then '1' to cancel the old key by raising the version.
export const AGENT = `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
redis.call('HSETNX', KEYS[2], ARGV[1], 1)
if ARGV[2] == '1' then redis.call('HINCRBY', KEYS[2], ARGV[1], 1) end
redis.call('PEXPIRE', KEYS[2], redis.call('PTTL', KEYS[1]))
return tonumber(redis.call('HGET', KEYS[2], ARGV[1]))`;
// One more message, unless this hour or this day is already full. Looked at and counted in one go.
export const COUNT = `
if tonumber(redis.call('GET', KEYS[1]) or '0') >= tonumber(ARGV[1]) or tonumber(redis.call('GET', KEYS[2]) or '0') >= tonumber(ARGV[2]) then return 0 end
if redis.call('INCR', KEYS[1]) == 1 then redis.call('EXPIRE', KEYS[1], 3600) end
if redis.call('INCR', KEYS[2]) == 1 then redis.call('EXPIRE', KEYS[2], 86400) end
return 1`;

const keys = home => [`home:${home}`, `home:${home}:log`, `home:${home}:meta`, `home:${home}:ids`];

export const homes = redis => ({
  open: (home, record) => redis('SET', keys(home)[0], JSON.stringify(record), 'EX', KEEP_SECONDS),
  async family(home) { const got = await redis('GET', keys(home)[0]); return got ? JSON.parse(got) : null; },
  // What a story or picture was, for whoever answers it: { by, to, about }.
  async answered(home, id) { const got = await redis('HGET', keys(home)[3], `ref:${id}`); return got ? JSON.parse(got) : null; },
  // The thing's number, or -1 when the home has expired. The same id from the same person is kept once.
  add(home, thing) {
    const meta = JSON.stringify({ by: thing.by, to: thing.to, about: thing.about });
    // Nobody can answer what is still waiting, so it leaves no reference behind.
    const refs = ['react', 'number', 'held'].includes(thing.kind) ? [] : [...new Set([thing.id, thing.body.id].filter(Boolean))].flatMap(id => [`ref:${id}`, meta]);
    return redis('EVAL', ADD, 4, ...keys(home), `sent:${thing.by}|${thing.id}`, JSON.stringify(thing), KEEP_THINGS, KEEP_BYTES, KEEP_SECONDS, ...refs);
  },
  // The version of one person's agent key: a new or kept one, or -1 when the home has expired.
  agentKey: (home, person, renew) => redis('EVAL', AGENT, 2, keys(home)[0], keys(home)[2], `agent:${person}`, renew ? '1' : '0'),
  agentVersion: (home, person) => redis('HGET', keys(home)[2], `agent:${person}`),
  async allow(home, person, perHour, perDay) {
    return await redis('EVAL', COUNT, 2, `said:${home}:${person}:hour`, `said:${home}:${person}:day`, perHour, perDay) === 1;
  },
  // 1 when the seat is now yours, 0 when somebody has it, -1 when the home has expired.
  claim: (home, person, mark = '1') => redis('EVAL', CLAIM, 2, keys(home)[0], keys(home)[2], `seat:${person}`, mark),
  // Who is in.
  async taken(home) { return (await redis('HKEYS', keys(home)[2])).filter(f => f.startsWith('seat:')).map(f => f.slice(5)); },
  // Every thing after a number, a page at a time, not yet filtered: { next, things }, and `in` when asked who is in.
  // `person` has their seat marked. null when the home is gone.
  async since(home, after, { person = '', who = false } = {}) {
    const got = await redis('EVAL', SINCE, 3, ...keys(home).slice(0, 3), after, PAGE_BYTES, person, who ? '1' : '0');
    return got ? { next: got[0], things: got[1].map(t => JSON.parse(t)), ...(who && { in: got[2] }) } : null;
  },
});
