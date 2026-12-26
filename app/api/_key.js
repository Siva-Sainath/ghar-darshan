// A door key: <home>.<person>.<seal>. The seal is made with a secret only the server has, so a key says
// who is asking, and nothing in a request body ever does.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const secretFrom = (env = process.env) => (env.HOME_SECRET?.length >= 32 ? env.HOME_SECRET : null);
const seal = (home, person, secret) => createHmac('sha256', secret).update(`${home}|${person}`).digest('base64url').slice(0, 22);

export const keyFor = (home, person, secret = secretFrom()) => `${home}.${person}.${seal(home, person, secret)}`;
// { home, person }, or null for anything we did not hand out.
export function readKey(key, secret = secretFrom()) {
  if (!secret || typeof key !== 'string' || key.length > 200) return null;
  const found = /^([a-f0-9]{32})\.([\w-]{1,40})\.([\w-]{22})$/.exec(key);
  if (!found) return null;
  const [, home, person, given] = found;
  // Both are 22 plain characters here, so the comparison takes the same time wherever they differ.
  return timingSafeEqual(Buffer.from(given), Buffer.from(seal(home, person, secret))) ? { home, person } : null;
}
