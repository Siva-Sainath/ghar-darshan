// The only place the key is used. Browsers talk to /api/*, never to Sarvam.
export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

// A brake per running server, so a stuck page cannot spend freely. The 400-credit reserve needs a stored counter, added at deploy.
let used = 0;
const rest = ms => new Promise(go => setTimeout(go, ms));
export async function sarvam(path, init, tries = 3) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return { error: json({ error: 'no key' }, 503) };
  if (++used > Number(process.env.SARVAM_LIMIT ?? 300)) return { error: json({ error: 'resting' }, 429) };
  try {
    const res = await fetch(`https://api.sarvam.ai${path}`, { ...init, signal: AbortSignal.timeout(12_000), headers: { ...init.headers, 'api-subscription-key': key } });
    // Too many questions at once: wait a moment and ask again.
    if (res.status === 429 && tries > 1) { await rest(900 * (4 - tries) + Math.random() * 600); return sarvam(path, init, tries - 1); }
    return res.ok ? { data: await res.json() } : { error: json({ error: `sarvam ${res.status}` }, 502) };
  } catch { return { error: json({ error: 'sarvam is slow or down' }, 504) }; }
}

// One question to Sarvam 105B, answered as a small object of the shape asked for. Null when it can't.
export async function chat(system, user, shape, size = 400) {
  const schema = { type: 'object', properties: shape, required: Object.keys(shape), additionalProperties: false };
  const { data } = await sarvam('/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'sarvam-105b-conversations', temperature: 0.2, max_tokens: size, response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) });
  try { return JSON.parse(data.choices[0].message.content); } catch { return null; }
}
