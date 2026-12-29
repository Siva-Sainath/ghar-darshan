// The shared home, so two phones can be in one family. { op: 'open' | 'add' | 'since' | 'leave' | 'person' | 'agent' | 'seats' | 'claim', ... }
// Who you are comes from your key alone, and what you may read is decided here, never on the phone.
import { createHash, randomBytes } from 'node:crypto';
import { guard } from './_guard.js';
import { json } from './_sarvam.js';
import { redisFrom, homes, KEEP_SECONDS } from './_store.js';
import { keyFor, readKey, secretFrom, agentKeyFor, doorFor, readDoor } from './_key.js';
import { inviteLink, readInvite } from '../src/core/invite.js';
import { FAMILIES, familyOf, addTo } from '../src/core/families.js';
import { check, homePeople, visibleTo, ROOM_IDS } from '../src/core/homelog.js';
import { dayIn, dayBefore } from '../src/core/daily.js';
import { videoSeconds } from './_video.js';
import { LONGEST, FILM_DAYS } from '../src/core/videohello.js';
import { fileLibrary, onlyKnown } from '../src/core/filephoto.js';

const BIGGEST = 250_000, BIGGEST_FILM = 3_600_000;
// Per visitor and hour. A phone asks `since` every few seconds, and a family may share one address.
const OFTEN = { open: 5, add: 300, since: 10_000, person: 40, ready: 600, agent: 30, film: 12, seefilm: 200, seats: 120, claim: 20, leave: 600 };

// The family is cleaned by the same rules as an invitation link, because it is made into one and read back.
function familyFrom({ family, own }) {
  if (family !== undefined) return FAMILIES.some(f => f.id === family) && own === undefined ? { family } : null;
  if (!own || typeof own !== 'object') return null;
  const link = inviteLink('', { family: 'own', own: { told: own, fid: 'home' }, as: '' });
  const read = readInvite(link.slice(1));
  return read?.own ? { own: read.own.told } : null;
}

async function open(body, redis, secret, request) {
  // The brake in guard() is per running server. Opening a home is counted in the database too, so it holds across all of them.
  if (process.env.VERCEL) {
    const from = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local';
    const count = `opened:${createHash('sha256').update(from).digest('base64url').slice(0, 16)}`;
    await redis('SET', count, 0, 'EX', 3600, 'NX');
    if (await redis('INCR', count) > OFTEN.open) return json({ error: 'resting' }, 429);
  }
  let record = null, people = [];
  try { record = familyFrom(body); if (record) people = homePeople(record); } catch { record = null; }
  if (!record || new Set(people.map(p => p.id)).size !== people.length) return json({ error: 'no such family' }, 400);
  if (!people.some(p => p.id === body.as)) return json({ error: 'unknown person' }, 400);
  const home = randomBytes(16).toString('hex');
  // `from` is who started it, for whoever comes in by the family's link.
  await homes(redis).open(home, { ...record, from: body.as });
  await homes(redis).claim(home, body.as);
  const all = Object.fromEntries(people.map(p => [p.id, keyFor(home, p.id, secret)]));
  return json({ key: all[body.as], keys: all, door: doorFor(home, secret), days: KEEP_SECONDS / 86400 });
}

// The two things a family door can do: see which seats are free, and take one. It reads and sends nothing.
async function seats(body, redis, { home }) {
  const store = homes(redis), record = await store.family(home);
  if (!record) return json({ error: 'gone' }, 410);
  const taken = new Set(await store.taken(home));
  return json({ ...record, seats: homePeople(record).map(p => ({ id: p.id, taken: taken.has(p.id) })) });
}
async function claim(body, redis, { home }, request, secret) {
  const store = homes(redis), record = await store.family(home);
  if (!record) return json({ error: 'gone' }, 410);
  if (!homePeople(record).some(p => p.id === body.as)) return json({ error: 'unknown person' }, 400);
  // The token is the phone's own, made before it asked. Only its fingerprint is kept, and it is never told to anyone.
  const mark = typeof body.token === 'string' && /^[\w-]{20,64}$/.test(body.token) ? createHash('sha256').update(body.token).digest('base64url') : '1';
  const got = await store.claim(home, body.as, mark);
  if (got < 0) return json({ error: 'gone' }, 410);
  return got ? json({ key: keyFor(home, body.as, secret) }) : json({ error: 'taken' }, 409);
}

// A sample family's own stories are on every phone already, so they are not in the log.
function written(record, id) {
  const s = record.family && familyOf(record.family).stories.find(x => x.id === id);
  return s ? { by: s.by, about: s.people.filter(p => p !== s.by) } : null;
}
// What a reaction or reply answers, if the sender can see it. Hidden and not there get the same answer.
async function answeredBy(store, home, record, storyId, person) {
  if (typeof storyId !== 'string' || storyId.length > 80) return null;
  const found = written(record, storyId) ?? await store.answered(home, storyId) ?? (storyId.startsWith('m-') ? await store.answered(home, storyId.slice(2)) : null);
  return found && visibleTo({ ...found, kind: 'story' }, person) ? found : null;
}

async function add(body, redis, who, now, library) {
  // Once more if somebody was added while it was being checked.
  for (let go = 0; go < 3; go++) {
    const out = await addOnce(body, redis, who, now, library);
    if (out) return out;
  }
  return json({ error: 'resting' }, 503);
}
// null when the family grew meanwhile.
async function addOnce(body, redis, who, now, library) {
  const store = homes(redis), record = await store.family(who.home);
  if (!record) return json({ error: 'gone' }, 410);
  if (!body.thing || typeof body.thing !== 'object' || Array.isArray(body.thing)) return json({ error: 'bad thing' }, 400);
  // A file photo is a picture in the library, or it is left off.
  const [thing] = await onlyKnown([body.thing], library);
  let known;
  if (thing.kind === 'react' || thing.kind === 'reply') {
    const storyId = thing.body?.storyId ?? undefined;
    if (storyId !== undefined) {
      known = await answeredBy(store, who.home, record, storyId, who.person);
      if (!known) return json({ error: 'no such story' }, 400);
    }
  } else if (thing.kind === 'story') known = written(record, thing.body?.id) ?? undefined; // a sample line: who it is about is already written down
  // `by` comes last, so whatever the phone said is written over.
  const people = homePeople(record);
  const checked = check({ ...thing, by: who.person }, people, known);
  if (!checked.ok) return json({ error: checked.why }, checked.why === 'too big' ? 413 : 400);
  // A wave is not news: it is not kept, only handed to the one person when their phone next asks.
  if (checked.thing.kind === 'wave') {
    const sent = await store.wave(who.home, who.person, checked.thing.to, now());
    return sent < 0 ? json({ error: 'gone' }, 410) : sent ? json({ ok: true }) : json({ error: 'resting' }, 429);
  }
  // An answer to the day's question is kept apart from the news, sealed until the reader has answered too.
  if (checked.thing.kind === 'answer') {
    const { day } = checked.thing.body, today = dayIn(now());
    if (day !== today && day !== dayBefore(today)) return json({ error: 'too late' }, 400);
    const kept = await store.answer(who.home, day, checked.thing, people.length);
    return kept === -2 ? null : kept < 0 ? json({ error: 'gone' }, 410) : json({ ok: true });
  }
  const n = await store.add(who.home, checked.thing, people.length);
  return n === -2 ? null : n < 0 ? json({ error: 'gone' }, 410) : json({ n });
}

// One more person in a typed-in family. Only whoever started the home may: anyone else could make somebody up, take
// that seat and read what is kept from themselves.
async function person(body, redis, who, now, secret) {
  const store = homes(redis);
  // Read, then written only if nobody else has written meanwhile; if they have, read again.
  for (let go = 0; go < 5; go++) {
    const was = await store.familyText(who.home);
    if (!was) break;
    const record = JSON.parse(was);
    if (!record.own) return json({ error: 'no such family' }, 400);
    if (who.person !== record.from) return json({ error: 'Only whoever started this home can add someone.' }, 403);
    const grown = addTo(record.own, body.person);
    if (grown.why) return json({ error: grown.why }, 400);
    const clean = familyFrom({ own: grown.told });
    if (!clean) return json({ error: 'no such family' }, 400);
    const id = grown.told.people.at(-1).id;
    const wrote = await store.grow(who.home, was, { ...record, ...clean }, id, now());
    if (wrote < 0) break;
    if (wrote) return json({ id, own: clean.own, key: keyFor(who.home, id, secret) });
    if (go === 4) return json({ error: 'resting' }, 503);
  }
  return json({ error: 'gone' }, 410);
}

async function since(body, redis, who, now, secret) {
  const after = body.after ?? 0;
  if (!Number.isSafeInteger(after) || after < 0) return json({ error: 'bad number' }, 400);
  // Nothing has changed since this phone last heard: one look, and no more.
  if (Number.isSafeInteger(body.v) && await homes(redis).version(who.home) === body.v) return json({ same: true, v: body.v });
  // Nothing but a known room is taken from the phone about where it is.
  const room = ROOM_IDS.includes(body.room) ? body.room : '';
  // Which sealed answers the phone holds already, so that they are not sent every few seconds.
  const have = Array.isArray(body.have) ? body.have.filter(x => typeof x === 'string' && /^\d{4}-\d\d-\d\d:[\w-]{1,40}$/.test(x)).slice(0, 40) : [];
  const got = await homes(redis).since(who.home, after, { person: who.person, who: body.who === true, room, now: now(), have, lamp: typeof body.lamp === 'string' ? body.lamp : '' });
  if (!got) return json({ error: 'gone' }, 410);
  // A phone that knows of fewer people than there are now is sent the family again, and whoever started the home is
  // sent the keys they are short of. `knows` is how many it has.
  let grown;
  if (Number.isSafeInteger(body.knows) && body.knows > 0 && got.people > body.knows) {
    const record = await homes(redis).family(who.home);
    if (record?.own) grown = { own: record.own, ...(who.person === record.from && { keys: Object.fromEntries(record.own.people.slice(body.knows - 1).map(p => [p.id, keyFor(who.home, p.id, secret)])) }) };
  }
  // A phone that doesn't know who started the home asks once.
  const from = body.whose === true ? (await homes(redis).family(who.home))?.from : undefined;
  // `next` passes over what was held back too, and nothing else here says that anything was.
  return json({ next: got.next, things: got.things.filter(t => visibleTo(t, who.person)), ...(body.who === true && got.v && { v: got.v }), ...grown, ...(from && { from }), ...(got.in && { in: got.in }),
    ...(got.here && Object.keys(got.here).length && { here: got.here }), ...(got.waves?.length && { waves: got.waves }),
    ...(got.day && { day: got.day }), ...(got.lamps?.length && { lamps: got.lamps }), ...(got.answered?.length && { answered: got.answered }), ...(got.answers?.length && { answers: got.answers.filter(t => visibleTo(t, who.person)) }) });
}

// A key for the same person's own assistant, and the address to give it. `renew` cancels the one before.
async function agent(body, redis, who, request, secret) {
  const version = await homes(redis).agentKey(who.home, who.person, body.renew === true);
  if (version < 0) return json({ error: 'gone' }, 410);
  const key = agentKeyFor(who.home, who.person, version, secret);
  return json({ key, url: `${new URL(request.url).origin}/api/agent?key=${key}` });
}

// A short video from one person, just as they recorded it. It is kept apart from the news, for the person it is for and
// whoever sent it, and lets itself out after three days so it can't fill the family's small database.
const FILMS_A_DAY = { home: 8, all: 25 }, filmKey = (home, id) => `home:${home}:film:${id}`, isFilmId = v => typeof v === 'string' && /^[\w-]{4,60}$/.test(v);
async function film(body, redis, who, now) {
  const { id, to, type, data } = body, record = await homes(redis).family(who.home);
  if (!record) return json({ error: 'gone' }, 410);
  if (!isFilmId(id) || !homePeople(record).some(p => p.id === to) || !['video/mp4', 'video/webm', 'video/quicktime'].includes(type) || typeof data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return json({ error: 'bad film' }, 400);
  const seconds = videoSeconds(Buffer.from(data, 'base64'));
  if (!seconds) return json({ error: 'bad film' }, 400);
  if (seconds > LONGEST + 1.5) return json({ error: 'too long' }, 413);
  // Asked again after a lost answer, it is already there. Nobody can write over somebody else's.
  const had = await redis('GET', filmKey(who.home, id));
  if (had) return JSON.parse(had).by === who.person ? json({ ok: true }) : json({ error: 'bad film' }, 400);
  for (const [whose, most] of [[who.home, FILMS_A_DAY.home], ['all', FILMS_A_DAY.all]]) {
    const count = `films:${whose}:${dayIn(now())}`;
    await redis('SET', count, 0, 'EX', 2 * 86400, 'NX');
    if (await redis('INCR', count) > most) return json({ error: 'resting' }, 429);
  }
  await redis('SET', filmKey(who.home, id), JSON.stringify({ by: who.person, to, type, data }), 'EX', FILM_DAYS * 86400);
  return json({ ok: true });
}
async function seefilm(body, redis, who) {
  const kept = isFilmId(body.id) && await redis('GET', filmKey(who.home, body.id)), it = kept && JSON.parse(kept);
  return it && [it.by, it.to].includes(who.person) ? json({ type: it.type, data: it.data }) : json({ error: 'no such film' }, 404);
}

export const homeApi = ({ env = process.env, send, now = Date.now, library = fileLibrary } = {}) => async function (request) {
  const said = Number(request.headers.get('content-length') ?? 0);
  if (said > BIGGEST_FILM) return json({ error: 'too big' }, 413);
  const raw = await request.text().catch(() => '');
  if (raw.length > BIGGEST_FILM) return json({ error: 'too big' }, 413);
  let body = null;
  try { body = JSON.parse(raw); } catch { /* not JSON */ }
  if (Math.max(said, raw.length) > BIGGEST && body?.op !== 'film') return json({ error: 'too big' }, 413);
  const op = Object.hasOwn(OFTEN, body?.op) ? body.op : null;
  const stop = guard(request, `home-${op}`, OFTEN[op] ?? 60);
  if (stop) return stop;
  const redis = redisFrom(env, send), secret = secretFrom(env);
  // Asked before anything about sharing is shown, so it is not an error when the answer is no.
  if (op === 'ready') return json({ ready: Boolean(redis && secret) });
  if (!redis || !secret) return json({ error: 'not set up' }, 503);
  if (!op) return json({ error: 'say what to do' }, 400);
  try {
    if (op === 'open') return await open(body, redis, secret, request);
    // A door and a key are never taken for one another: each op reads only its own kind.
    const atDoor = op === 'seats' || op === 'claim';
    const who = atDoor ? readDoor(body.door, secret) : readKey(body.key, secret);
    if (!who) return json({ error: 'bad key' }, 403);
    if (op === 'add') return await add(body, redis, who, now, library);
    if (op === 'leave') { await homes(redis).leave(who.home, who.person); return json({ ok: true }); }
    if (op === 'since' || op === 'person') return await { since, person }[op](body, redis, who, now, secret);
    if (op === 'film' || op === 'seefilm') return await { film, seefilm }[op](body, redis, who, now);
    return await { agent, seats, claim }[op](body, redis, who, request, secret);
  } catch { return json({ error: 'resting' }, 503); }
};
export const POST = homeApi();
