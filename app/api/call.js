// A live call with a Sarvam Voice Agent. The browser's SDK asks here for a one-time address to talk on, so the key
// stays on the server. Without the settings, the call screen uses our own listen, think and speak steps instead.
import { guard } from './_guard.js';
import { json } from './_sarvam.js';
import { createPurse } from './_spend.js';

// Sarvam charges ₹3.50 a minute, and only the agent's own "max call length" can really end a call. So the live line
// stays shut until SARVAM_CALL_MINUTES says what that is set to, and each call takes the whole of it from the purse.
const PER_MINUTE = 3.5, LONGEST = 3;
export const callCost = minutes => Math.ceil(minutes * PER_MINUTE);
const BASE = 'https://apps.sarvam.ai/api/app-runtime/';
const purse = createPurse();

export function settings(env = process.env) {
  const { SARVAM_VOICE_KEY: key, SARVAM_ORG_ID: org_id, SARVAM_WORKSPACE_ID: workspace_id, SARVAM_APP_ID: app_id, SARVAM_APP_VERSION: version } = env;
  const minutes = Number(env.SARVAM_CALL_MINUTES);
  return key && org_id && workspace_id && app_id && minutes > 0 && minutes <= LONGEST ? { key, minutes, config: { org_id, workspace_id, app_id, ...(Number(version) && { version: Number(version) }) } } : null;
}

export async function GET(request) {
  const set = settings();
  // With no `p`, the screen is only asking whether a live call can be made.
  if (!new URL(request.url).searchParams.get('p')) return json(set ? { live: true, config: set.config, minutes: set.minutes } : { live: false });
  if (!set) return json({ error: 'not set up' }, 503);
  // A browser sends no Origin with a GET from its own page, but says so another way.
  const headers = new Headers(request.headers);
  if (!headers.get('origin') && headers.get('sec-fetch-site') === 'same-origin') headers.set('origin', `https://${headers.get('x-forwarded-host') ?? headers.get('host')}`);
  const stop = guard({ headers }, 'call', 4);
  if (stop) return stop;
  if (process.env.VERCEL && !await purse(callCost(set.minutes))) return json({ error: 'resting' }, 429);
  // Only our own agent, whatever address the page asked for.
  const { org_id, workspace_id, app_id, version } = set.config;
  const address = `${BASE}orgs/${encodeURIComponent(org_id)}/workspaces/${encodeURIComponent(workspace_id)}/apps/${encodeURIComponent(app_id)}/url?interaction_type=call${version ? `&version=${version}` : ''}`;
  try {
    const res = await fetch(address, { headers: { 'X-API-Key': set.key }, signal: AbortSignal.timeout(12_000) });
    if (!res.ok) return json({ error: `sarvam ${res.status}` }, 502);
    return json(await res.json());
  } catch { return json({ error: 'sarvam is slow or down' }, 504); }
}
