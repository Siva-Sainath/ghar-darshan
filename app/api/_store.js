// A Redis database reached over its REST address (Upstash), for the shared home and the credit purse.
// Vercel Blob allows too few writes a month to hold either of the two.
import { dayIn, dayBefore } from '../src/core/daily.js';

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
// Every change that others should see also raises `v` beside the home's counts. A phone that has heard the latest `v`
// is answered with that one look. Upstash counts each redis.call in a script, so they are kept few.
// keys: family, log, meta (count and size), ids (what was already sent, and what can be answered).
// ARGV[6] is how many the family was when the thing was checked. If somebody has been added since, nothing is written
// and -2 is answered, so it is checked again with their name known.
export const ADD = `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
local had = redis.call('HGET', KEYS[4], ARGV[1])
if had then return tonumber(had) end
local many = redis.call('HGET', KEYS[3], 'people')
if many and many ~= ARGV[6] then return -2 end
local n = redis.call('HINCRBY', KEYS[3], 'n', 1)
redis.call('RPUSH', KEYS[2], ARGV[2])
local bytes = redis.call('HINCRBY', KEYS[3], 'bytes', string.len(ARGV[2]))
redis.call('HSET', KEYS[4], ARGV[1], n)
redis.call('HINCRBY', KEYS[3], 'v', 1)
for i = 7, #ARGV, 2 do redis.call('HSETNX', KEYS[4], ARGV[i], ARGV[i + 1]) end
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
if got == 1 then redis.call('HINCRBY', KEYS[2], 'v', 1) end
redis.call('PEXPIRE', KEYS[2], redis.call('PTTL', KEYS[1]))
if got == 0 and ARGV[2] ~= '1' and redis.call('HGET', KEYS[2], ARGV[1]) == ARGV[2] then return 1 end
return got`;
// One more person in the home. ARGV[1] is the family as it was read: if it has changed since, nothing is written and the
// caller reads again, so two phones adding at once are both kept. The new person counts from here: beside the counts are
// kept the number they came at, which of the day's answers were there already (KEYS[3] and KEYS[4], the days ARGV[5]
// and ARGV[6]), and how many the family is now. ARGV: was, now, who, how many, the two days.
export const GROW = `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'KEEPTTL')
redis.call('HSET', KEYS[2], 'from:' .. ARGV[3], redis.call('HGET', KEYS[2], 'n') or '0', 'people', ARGV[4])
redis.call('HINCRBY', KEYS[2], 'v', 1)
for k = 3, 4 do
  for _, field in ipairs(redis.call('HKEYS', KEYS[k])) do
    local who = string.match(field, '^a:(.+)$')
    if who then redis.call('HSET', KEYS[2], 'old:' .. ARGV[3] .. ':' .. ARGV[k + 2] .. ':' .. who, 1) end
  end
end
redis.call('PEXPIRE', KEYS[2], redis.call('PTTL', KEYS[1]))
return 1`;
// Things are numbered from 1 for ever, so a number stays right after old ones are trimmed away.
export const SINCE = `
local left = redis.call('PTTL', KEYS[1])
if left == -2 then return false end
left = math.max(1, left)
local changed, kept, ins = false, {}, {}
for _, field in ipairs(redis.call('HKEYS', KEYS[3])) do
  kept[field] = true
  if string.sub(field, 1, 5) == 'seat:' then ins[#ins + 1] = string.sub(field, 6) end
end
-- A personal link marks its seat the first time it is used.
if ARGV[3] ~= '' and not kept['seat:' .. ARGV[3]] then
  redis.call('HSET', KEYS[3], 'seat:' .. ARGV[3], 1)
  redis.call('PEXPIRE', KEYS[3], left)
  ins[#ins + 1] = ARGV[3]
  changed = true
end
if ARGV[4] ~= '1' then ins = {} end
-- How many things there have been, when this person came, how many the family is, and the last change.
local meta = redis.call('HMGET', KEYS[3], 'n', 'from:' .. ARGV[3], 'people', 'v')
local n = tonumber(meta[1] or '0')
local first = n - redis.call('LLEN', KEYS[2]) + 1
-- Someone added later is sent nothing from before they came.
local joined = tonumber(meta[2] or '0')
local after = math.min(math.max(tonumber(ARGV[1]), joined), n)
local at = math.max(after + 1, first)
local out, size = {}, 0
while at <= n do
  local thing = redis.call('LINDEX', KEYS[2], at - first)
  if #out > 0 and size + string.len(thing) > tonumber(ARGV[2]) then break end
  out[#out + 1] = thing
  size = size + string.len(thing)
  at = at + 1
end
local more = at <= n
-- Who is at home now. A phone says its room with each full ask, and it is believed for 45 seconds. None of this is kept
-- with the home, so it never makes the home last longer. ARGV[5] is the room, or '' to say nothing; ARGV[6] the time.
local here, waves = {}, {}
if ARGV[4] == '1' and ARGV[3] ~= '' then
  local now = tonumber(ARGV[6])
  local seen, was = redis.call('HGETALL', KEYS[4]), ''
  for i = 1, #seen, 2 do
    local room, ends = string.match(seen[i + 1], '^(%a+)|(%d+)$')
    if seen[i] == ARGV[3] then was = seen[i + 1]
    elseif room and tonumber(ends) > now then here[#here + 1] = seen[i]; here[#here + 1] = room end
  end
  if ARGV[5] ~= '' then
    -- Coming home and changing room are news to the others; saying the same room again is not.
    local room, ends = string.match(was, '^(%a+)|(%d+)$')
    if room ~= ARGV[5] or tonumber(ends) <= now then changed = true end
    redis.call('HSET', KEYS[4], ARGV[3], ARGV[5] .. '|' .. string.format('%.0f', now + 45000))
    redis.call('PEXPIRE', KEYS[4], math.min(45000, left))
  end
  -- Waves waiting for me are handed over once.
  local sent = redis.call('HGETALL', KEYS[5])
  for i = 1, #sent, 2 do
    local to, from = string.match(sent[i], '^([^|]+)|(.+)$')
    if to == ARGV[3] then
      if tonumber(sent[i + 1]) > now then waves[#waves + 1] = from end
      redis.call('HDEL', KEYS[5], sent[i])
    end
  end
end
-- The day's question (today's is KEYS[6], yesterday's KEYS[7]; ARGV[8] and ARGV[9] name the two days). Who has answered
-- is told at once, but what they said stays here until this person has answered that day too. An answer that names
-- this person is not theirs to hear, so it is not even counted. ARGV[7] lists the ones the phone already has.
local answered, answers, size = {}, {}, 0
if ARGV[4] == '1' and ARGV[3] ~= '' then
  for k = 6, 7 do
    local fields, mine = redis.call('HKEYS', KEYS[k]), false
    for _, field in ipairs(fields) do mine = mine or field == 'a:' .. ARGV[3] end
    for _, field in ipairs(fields) do
      local who = string.match(field, '^a:(.+)$')
      -- One given before this person was added is not theirs, not even who gave it.
      if who and not kept['old:' .. ARGV[3] .. ':' .. ARGV[k + 2] .. ':' .. who] then
        local about = redis.call('HGET', KEYS[k], 'n:' .. who) or ','
        if who == ARGV[3] or not string.find(about, ',' .. ARGV[3] .. ',', 1, true) then
          if k == 6 then answered[#answered + 1] = who end
          if mine and not string.find(ARGV[7], ',' .. ARGV[k + 2] .. ':' .. who .. ',', 1, true) then
            local thing = redis.call('HGET', KEYS[k], field)
            if #answers == 0 or size + string.len(thing) <= tonumber(ARGV[2]) then
              answers[#answers + 1] = thing
              size = size + string.len(thing)
            else
              more = true
            end
          end
        end
      end
    end
  end
end
-- Lamps: one a day each, kept beside the home for two days and never longer than the home. ARGV[10] says this phone's
-- is lit today.
local lamps = {}
if ARGV[4] == '1' and ARGV[3] ~= '' then
  if ARGV[10] == '1' and redis.call('SADD', KEYS[8], ARGV[3]) == 1 then
    redis.call('PEXPIRE', KEYS[8], math.min(172800000, left))
    changed = true
  end
  lamps = redis.call('SMEMBERS', KEYS[8])
end
local v = meta[4]
if changed or not v then
  v = redis.call('HINCRBY', KEYS[3], 'v', 1)
  if not meta[4] then redis.call('PEXPIRE', KEYS[3], left) end
end
-- With more still to be sent there is no number, so the phone asks again in full.
return { at - 1, out, ins, here, waves, answered, answers, lamps, meta[3], not more and tonumber(v) }`;
// An answer is kept once a day for each person, beside the home and for three days. Writing one keeps the home going,
// as anything sent does. KEYS: the home's four, then the day. ARGV: who, the thing, who it is about, keep, day keep, how
// many the family was.
export const ANSWER = `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
local many = redis.call('HGET', KEYS[3], 'people')
if many and many ~= ARGV[6] then return -2 end
if redis.call('HSETNX', KEYS[5], 'a:' .. ARGV[1], ARGV[2]) == 1 then
  redis.call('HSET', KEYS[5], 'n:' .. ARGV[1], ARGV[3])
  redis.call('HINCRBY', KEYS[3], 'v', 1)
end
for i = 1, 4 do redis.call('EXPIRE', KEYS[i], ARGV[4]) end
redis.call('EXPIRE', KEYS[5], ARGV[5])
return 1`;
// One wave every ten seconds from each person. It waits a minute at most. ARGV: 'to|from', the time.
export const WAVE = `
if redis.call('EXISTS', KEYS[1]) == 0 then return -1 end
if not redis.call('SET', KEYS[3], 1, 'EX', 10, 'NX') then return 0 end
redis.call('HSET', KEYS[2], ARGV[1], string.format('%.0f', tonumber(ARGV[2]) + 60000))
redis.call('PEXPIRE', KEYS[2], math.min(60000, math.max(1, redis.call('PTTL', KEYS[1]))))
redis.call('HINCRBY', KEYS[4], 'v', 1)
return 1`;
// Somebody's page was put away or closed, so they are not at home. KEYS: who is here, the home's counts.
export const LEAVE = `
if redis.call('HDEL', KEYS[1], ARGV[1]) == 1 then redis.call('HINCRBY', KEYS[2], 'v', 1) end
return 1`;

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
  // The family as it is kept, for changing it: 1 when written, 0 when it changed meanwhile, -1 when the home has expired.
  familyText: home => redis('GET', keys(home)[0]),
  grow(home, was, record, person, now) {
    const day = dayIn(now), before = dayBefore(day);
    return redis('EVAL', GROW, 4, keys(home)[0], keys(home)[2], `home:${home}:answers:${day}`, `home:${home}:answers:${before}`, was, JSON.stringify(record), person, record.own.people.length + 1, day, before);
  },
  // The number a person added later came at; 0 for those who were there from the start.
  async joined(home, person) { return Number(await redis('HGET', keys(home)[2], `from:${person}`) ?? 0); },
  // What a story or picture was, for whoever answers it: { by, to, about }.
  async answered(home, id) { const got = await redis('HGET', keys(home)[3], `ref:${id}`); return got ? JSON.parse(got) : null; },
  // The thing's number, -1 when the home has expired, or -2 when the family is no longer the `many` it was checked
  // against. The same id from the same person is kept once.
  add(home, thing, many) {
    const meta = JSON.stringify({ by: thing.by, to: thing.to, about: thing.about });
    // Nobody can answer what is still waiting, so it leaves no reference behind.
    const refs = ['react', 'number', 'held'].includes(thing.kind) ? [] : [...new Set([thing.id, thing.body.id].filter(Boolean))].flatMap(id => [`ref:${id}`, meta]);
    return redis('EVAL', ADD, 4, ...keys(home), `sent:${thing.by}|${thing.id}`, JSON.stringify(thing), KEEP_THINGS, KEEP_BYTES, KEEP_SECONDS, many, ...refs);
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
  // 1 when the wave is on its way, 0 when the last one was under ten seconds ago, -1 when the home has expired.
  wave: (home, from, to, now) => redis('EVAL', WAVE, 4, keys(home)[0], `home:${home}:waves`, `home:${home}:waved:${from}`, keys(home)[2], `${to}|${from}`, now),
  leave: (home, person) => redis('EVAL', LEAVE, 2, `home:${home}:here`, keys(home)[2], person),
  // The number of the last change, or null when there is none to compare with (the home has expired).
  version: async home => { const v = await redis('HGET', keys(home)[2], 'v'); return v === null ? null : Number(v); },
  answer: (home, day, thing, many) => redis('EVAL', ANSWER, 5, ...keys(home), `home:${home}:answers:${day}`, thing.by, JSON.stringify(thing), `,${thing.about.join(',')},`, KEEP_SECONDS, 3 * 86400, many),
  // Every thing after a number, a page at a time, not yet filtered: { next, things }. `person` has their seat marked.
  // With `who`, also who is in, who is at home now and in which room (`here`), and who has waved. null when gone.
  async since(home, after, { person = '', who = false, room = '', now = 0, have = [], lamp = '' } = {}) {
    const day = dayIn(now), before = dayBefore(day);
    const got = await redis('EVAL', SINCE, 8, ...keys(home).slice(0, 3), `home:${home}:here`, `home:${home}:waves`, `home:${home}:answers:${day}`, `home:${home}:answers:${before}`, `home:${home}:lamps:${day}`,
      after, PAGE_BYTES, person, who ? '1' : '0', room, now, `,${have.join(',')},`, day, before, lamp === day ? '1' : '0');
    if (!got) return null;
    const [next, things, ins, here = [], waves = [], answered = [], answers = [], lamps = [], people, v] = got;
    return { next, things: things.map(t => JSON.parse(t)), people: Number(people ?? 0), v, ...(who && { in: ins, here: Object.fromEntries(here.flatMap((x, i) => (i % 2 ? [] : [[x, here[i + 1]]]))), waves, day, answered, answers: answers.map(t => JSON.parse(t)), lamps }) };
  },
});
