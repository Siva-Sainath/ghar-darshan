// Who is calling from outside the app: an assistant, a shortcut, a script. They are not our pages, so guard()'s
// same-site rule is not for them. The agent key alone says who it is.
import { createHash } from 'node:crypto';
import { json } from './_sarvam.js';
import { redisFrom, homes } from './_store.js';
import { readAgentKey, secretFrom } from './_key.js';

const WRONG_PER_HOUR = 20;

// { redis, who } for a good key, or { stop } with the answer to give. Throws when Redis fails.
// Only wrong keys are braked: many people's assistants call from the same few addresses.
export async function callerOf(request, { env = process.env, send, inAddress = false } = {}) {
  const redis = redisFrom(env, send), secret = secretFrom(env);
  if (!redis || !secret) return { stop: json({ error: 'not set up' }, 503) };
  const bearer = /^Bearer[ ]+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  const key = bearer ?? (inAddress ? new URL(request.url).searchParams.get('key') : null);
  const claim = readAgentKey(key, secret);
  if (claim && await homes(redis).agentVersion(claim.home, claim.person) === String(claim.version)) return { redis, who: { home: claim.home, person: claim.person } };
  if (key) {
    const from = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local';
    const count = `wrongkey:${createHash('sha256').update(from).digest('base64url').slice(0, 16)}`;
    await redis('SET', count, 0, 'EX', 3600, 'NX');
    if (await redis('INCR', count) > WRONG_PER_HOUR) return { stop: json({ error: 'Too many wrong keys. Try again later.' }, 429) };
  }
  const no = json({ error: 'That key does not work. Get a new one in Ghar Darshan.' }, 401);
  no.headers.set('www-authenticate', 'Bearer');
  return { stop: no };
}

// A request body as an object, `undefined` when it is too big, null when it is not JSON.
export async function bodyOf(request, biggest = 20_000) {
  if (Number(request.headers.get('content-length') ?? 0) > biggest) return undefined;
  const raw = await request.text().catch(() => '');
  if (raw.length > biggest) return undefined;
  try { return JSON.parse(raw); } catch { return null; }
}
