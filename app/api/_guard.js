// A brake on the public link: only this site's own pages may call, and one visitor can only call so often.
// It stops casual misuse. It is not a login: a determined script can still pretend to be a page, so the
// spending limit in _spend.js stays the real backstop.
const seen = new Map();

export function guard(request, name, perHour, now = Date.now()) {
  const origin = request.headers.get('origin'), host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  // Only online. Local runs and tests are not limited.
  if (!process.env.VERCEL) return null;
  {
    let from = null;
    // A browser sends no Origin with a GET from its own page, but says so in other ways.
    const asking = request.method === 'GET' && !origin;
    try { from = asking && request.headers.get('sec-fetch-site') === 'same-origin' ? host : new URL(asking ? request.headers.get('referer') : origin).host; } catch { /* no origin, or not an address */ }
    if (!from || from !== host) return new Response('{"error":"not from this site"}', { status: 403, headers: { 'content-type': 'application/json' } });
  }
  const who = `${name}|${request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'}`;
  const recent = (seen.get(who) ?? []).filter(at => now - at < 3600_000);
  if (recent.length >= perHour) return new Response('{"error":"resting"}', { status: 429, headers: { 'content-type': 'application/json' } });
  if (seen.size > 5000) seen.clear();
  seen.set(who, [...recent, now]);
  return null;
}
