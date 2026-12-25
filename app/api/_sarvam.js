// The only place the key is used. Browsers talk to /api/*, never to Sarvam.
export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

// A brake per running server, so a stuck page cannot spend freely. The 400-credit reserve needs a stored counter, added at deploy.
let used = 0;
export async function sarvam(path, init) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return { error: json({ error: 'no key' }, 503) };
  if (++used > 300) return { error: json({ error: 'resting' }, 429) };
  try {
    const res = await fetch(`https://api.sarvam.ai${path}`, { ...init, signal: AbortSignal.timeout(12_000), headers: { ...init.headers, 'api-subscription-key': key } });
    return res.ok ? { data: await res.json() } : { error: json({ error: `sarvam ${res.status}` }, 502) };
  } catch { return { error: json({ error: 'sarvam is slow or down' }, 504) }; }
}
