// The one video hello being made. Dubbing takes a minute or two, so it carries on when its card is closed, and after a
// reload: the job was already paid for, and only its number is kept.
import { useSyncExternalStore } from 'react';
import { progressLine } from '../core/videohello.js';

const KEY = 'ghar-video-hello-v1';
let now = null, run = 0;
const ears = new Set();
const say = next => { now = next; for (const f of ears) f(); };
const keep = job => { try { job ? localStorage.setItem(KEY, JSON.stringify(job)) : localStorage.removeItem(KEY); } catch { /* it lasts until a reload */ } };
export const WHY = {
  long: 'That one is too long. Keep it under 20 seconds.', big: 'That file is too big to send. Record it here instead.',
  odd: 'I couldn’t open that video. Record it here instead.', resting: 'Sarvam is resting for a bit. Your video is still here. Try again later.',
  failed: 'Sarvam couldn’t say that one. Speak a little closer to the phone, and try again.', slow: 'It’s taking longer than usual. Open this again in a few minutes.',
};

// { step: 'working', line } | { step: 'ready', url } | { step: 'failed', why }, each with who it is for.
export const useVideoHello = () => useSyncExternalStore(f => { ears.add(f); return () => ears.delete(f); }, () => now);
// Sarvam's own link ends after 6 hours, so a note keeps the job's number and asks for a fresh link when it is opened.
export const freshVideo = job => fetch(`/api/own?as=dub&job=${encodeURIComponent(job)}`, { signal: AbortSignal.timeout(20_000) }).then(r => (r.ok ? r.json() : null)).then(got => (got?.state === 'ready' ? got.url : null)).catch(() => null);
export function dropHello() { run++; keep(null); say(null); }

async function follow(job, gap = 5000) {
  const mine = ++run;
  let misses = 0;
  for (let i = 0; i < 180; i++) {
    const got = await fetch(`/api/own?as=dub&job=${encodeURIComponent(job.id)}`, { signal: AbortSignal.timeout(20_000) }).then(r => (r.ok ? r.json() : null)).catch(() => null);
    if (mine !== run) return;
    if (got?.state === 'ready') { return say({ ...job, step: 'ready', url: got.url }); }
    if (got?.state === 'failed') { keep(null); return say({ ...job, step: 'failed', why: WHY.failed }); }
    // A phone goes through lifts and tunnels. Only a long silence counts.
    misses = got ? 0 : misses + 1;
    if (misses > 8) break;
    if (got) say({ ...job, step: 'working', line: progressLine(got.progress, got.step) });
    await new Promise(go => setTimeout(go, gap));
    if (mine !== run) return;
  }
  say({ ...job, step: 'failed', why: WHY.slow, later: true });
}

// `blob` is the video, `to` the person, `tongue` their language, and `from` whoever is speaking in it.
export async function startHello({ blob, to, tongue, from }, gap) {
  const mine = ++run, job = { to, tongue, from, at: Date.now() };
  say({ ...job, step: 'working', line: 'Sending your video to Sarvam.' });
  const res = await fetch(`/api/own?as=dub&to=${tongue}&agreed=1`, { method: 'POST', headers: { 'content-type': blob.type.split(';')[0] || 'video/mp4' }, body: blob, signal: AbortSignal.timeout(45_000) }).catch(() => null);
  if (mine !== run) return;
  if (!res?.ok) {
    const { error } = await res?.json().catch(() => ({})) ?? {};
    return say({ ...job, step: 'failed', why: error === 'too long' ? WHY.long : error === 'too big' ? WHY.big : res?.status === 400 ? WHY.odd : WHY.resting });
  }
  job.id = (await res.json()).job;
  keep(job);
  return follow(job, gap);
}

// Whatever was being made before a reload.
export function resumeHello(from) {
  if (now && !now.later) return;
  try {
    const job = JSON.parse(localStorage.getItem(KEY));
    if (!job?.id || job.from !== from) return;
    if (Date.now() - job.at > 20 * 3600_000) return keep(null);
    say({ ...job, step: 'working', line: 'Sarvam is still working on your video.' });
    follow(job);
  } catch { /* nothing kept */ }
}
