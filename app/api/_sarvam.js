// The only place the key is used. Browsers talk to /api/*, never to Sarvam.
import { createPurse } from './_spend.js';

export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

// A brake per running server, so a stuck page cannot spend freely. Online, the purse holds the real limit.
let used = 0;
const purse = createPurse();
const rest = ms => new Promise(go => setTimeout(go, ms));
// `cost` is the most this call can cost, in rupees.
export async function sarvam(path, init, cost = .1, tries = 3) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return { error: json({ error: 'no key' }, 503) };
  // Asking after a job already paid for (cost 0) is not a new call.
  if (cost && tries === 3 && ++used > Number(process.env.SARVAM_LIMIT ?? 300)) return { error: json({ error: 'resting' }, 429) };
  if (process.env.VERCEL && tries === 3 && !await purse(cost)) return { error: json({ error: 'resting' }, 429) };
  try {
    const res = await fetch(`https://api.sarvam.ai${path}`, { ...init, signal: AbortSignal.timeout(12_000), headers: { ...init.headers, 'api-subscription-key': key } });
    // Too many questions at once: wait a moment and ask again.
    if ((res.status === 429 || res.status === 503) && tries > 1) { await rest(900 * (4 - tries) + Math.random() * 600); return sarvam(path, init, cost, tries - 1); }
    return res.ok ? { data: await res.json() } : { error: json({ error: `sarvam ${res.status}` }, 502) };
  } catch { return { error: json({ error: 'sarvam is slow or down' }, 504) }; }
}

// Sarvam 105B on Token Factory (/v2). If that ever refuses a request, the older address answers it instead.
export async function completions(body) {
  const ask = path => sarvam(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const first = await ask('/v2/chat/completions');
  return first.error?.status === 502 ? ask('/v1/chat/completions') : first;
}

// The object only, whatever it comes wrapped in (a code fence, a word before it, a stray brace).
export function objectIn(said) {
  if (typeof said !== 'string') return null;
  const end = said.lastIndexOf('}') + 1;
  for (let at = said.indexOf('{'); at >= 0 && at < end; at = said.indexOf('{', at + 1)) {
    try { return JSON.parse(said.slice(at, end)); } catch { /* try from the next brace */ }
  }
  return null;
}

// One question to Sarvam 105B, answered as a small object of the shape asked for. Null when it can't.
export async function chat(system, user, shape, size = 400) {
  const schema = { type: 'object', properties: shape, required: Object.keys(shape), additionalProperties: false };
  const { data } = await completions({ model: 'sarvam-105b-conversations', temperature: 0.2, max_tokens: size, response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }] });
  const found = objectIn(data?.choices?.[0]?.message?.content);
  if (!found && data) console.warn('105B gave no usable object', data.choices?.[0]?.finish_reason);
  return found;
}
