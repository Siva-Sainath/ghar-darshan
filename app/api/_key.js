// A door key: <home>.<person>.<seal>. The seal is made with a secret only the server has, so a key says
// who is asking, and nothing in a request body ever does.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const secretFrom = (env = process.env) => (env.HOME_SECRET?.length >= 32 ? env.HOME_SECRET : null);
const seal = (home, person, secret) => createHmac('sha256', secret).update(`${home}|${person}`).digest('base64url').slice(0, 22);

export const keyFor = (home, person, secret = secretFrom()) => `${home}.${person}.${seal(home, person, secret)}`;
// An agent key, for a personal assistant or a script: a.<home>.<person>.<version>.<seal>. The seal is over other words
// than a door key's, so neither is ever accepted as the other. A newer version cancels the older keys.
const agentSeal = (home, person, version, secret) => createHmac('sha256', secret).update(`agent|${home}|${person}|${version}`).digest('base64url').slice(0, 22);
export const agentKeyFor = (home, person, version, secret = secretFrom()) => `a.${home}.${person}.${version}.${agentSeal(home, person, version, secret)}`;
// A family door, for the one link a whole family group gets: f.<home>.<seal>, sealed over other words again. It only
// says which home, so it can never be taken for a person's key or an agent's.
const doorSeal = (home, secret) => createHmac('sha256', secret).update(`door|${home}`).digest('base64url').slice(0, 22);
export const doorFor = (home, secret = secretFrom()) => `f.${home}.${doorSeal(home, secret)}`;
const same = (given, made) => timingSafeEqual(Buffer.from(given), Buffer.from(made));
// { home, person, version } for a key we sealed. Whether that version is still the current one is for Redis to say.
export function readAgentKey(key, secret = secretFrom()) {
  if (!secret || typeof key !== 'string' || key.length > 200) return null;
  const found = /^a\.([a-f0-9]{32})\.([\w-]{1,40})\.([1-9]\d{0,8})\.([\w-]{22})$/.exec(key);
  if (!found) return null;
  const [, home, person, version, given] = found;
  return same(given, agentSeal(home, person, version, secret)) ? { home, person, version: Number(version) } : null;
}
// { home } for a door we sealed.
export function readDoor(door, secret = secretFrom()) {
  if (!secret || typeof door !== 'string' || door.length > 200) return null;
  const found = /^f\.([a-f0-9]{32})\.([\w-]{22})$/.exec(door);
  return found && same(found[2], doorSeal(found[1], secret)) ? { home: found[1] } : null;
}
// { home, person }, or null for anything we did not hand out.
export function readKey(key, secret = secretFrom()) {
  if (!secret || typeof key !== 'string' || key.length > 200) return null;
  const found = /^([a-f0-9]{32})\.([\w-]{1,40})\.([\w-]{22})$/.exec(key);
  if (!found) return null;
  const [, home, person, given] = found;
  // Both are 22 plain characters here, so the comparison takes the same time wherever they differ.
  return timingSafeEqual(Buffer.from(given), Buffer.from(seal(home, person, secret))) ? { home, person } : null;
}
