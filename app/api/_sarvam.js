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
  const began = Date.now(), again = () => sarvam(path, init, cost, tries - 1);
  try {
    const res = await fetch(`https://api.sarvam.ai${path}`, { ...init, signal: AbortSignal.timeout(12_000), headers: { ...init.headers, 'api-subscription-key': key } });
    if (res.ok) return { data: await res.json() };
    // What Sarvam says to try again (docs.sarvam.ai, errors): too many at once, or a fault on their side. Never a bad
    // request, a bad key or an empty wallet. No retry once the caller would have stopped waiting.
    if ([429, 500, 502, 503].includes(res.status) && tries > 1 && Date.now() - began < 4000) {
      const asked = Number(res.headers?.get('retry-after')) * 1000;
      await rest(Math.min(asked || 900 * (4 - tries) + Math.random() * 600, 2500));
      return again();
    }
    // 402 is "no credits": the app says it is resting and offers typing, as it does for its own limit.
    if (res.status === 402) return { error: json({ error: 'resting' }, 429) };
    return { error: json({ error: `sarvam ${res.status}` }, 502) };
  } catch {
    // A connection that dropped at once is worth one more go. A slow one is not.
    if (tries === 3 && Date.now() - began < 3000) { await rest(400); return sarvam(path, init, cost, 2); }
    return { error: json({ error: 'sarvam is slow or down' }, 504) };
  }
}

// The chat models this app asks on Sarvam's Token Factory, with what turns each one's long thinking off: a spoken
// command can't wait for it. How they were chosen is in docs/MODEL_CHOICE.md.
export const MODELS = {
  'deepseekv4.1-flash-1017-interactive': { name: 'DeepSeek V4.1 Flash', ask: { reasoning_effort: 'none' } },
  'sarvam-105b-conversations': { name: 'Sarvam 105B', ask: {} },
};

// Sarvam 105B and the rest on Token Factory (/v2). If that ever refuses a 105B request, the older address answers it
// instead; only 105B is served there. `api` says which one answered.
export async function completions(body) {
  const ask = path => sarvam(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const first = await ask('/v2/chat/completions');
  if (first.error?.status !== 502 || !String(body.model).startsWith('sarvam-105b')) return { ...first, api: 'v2' };
  console.warn('Token Factory /v2 refused; asking /v1');
  return { ...await ask('/v1/chat/completions'), api: 'v1' };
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

// One question to a Token Factory model (Sarvam 105B unless told otherwise), answered as a small object of the shape asked for. Null when it can't.
export async function chat(system, user, shape, size = 400, { model = 'sarvam-105b-conversations', info = {} } = {}) {
  const schema = { type: 'object', properties: shape, required: Object.keys(shape), additionalProperties: false };
  const { data, api, error } = await completions({ model, temperature: 0.2, max_tokens: size, ...MODELS[model]?.ask, response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }] });
  const found = objectIn(data?.choices?.[0]?.message?.content);
  Object.assign(info, { model, api, ...(error && { failed: error.status }) });
  if (!found && data) console.warn(model, 'gave no usable object', data.choices?.[0]?.finish_reason);
  return found;
}
