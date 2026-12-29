// A video hello: one person's short video, dubbed by Sarvam Content Studio into the language of whoever it is for, in the
// sender's own voice and only with their yes. The video is handed straight on to Sarvam; nothing is kept here.
import { guard } from './_guard.js';
import { sarvam, json } from './_sarvam.js';
import { videoSeconds, withLength } from './_video.js';
import { TONGUES } from '../src/core/tongues.js';
import { BIGGEST, LONGEST, helloCost } from '../src/core/videohello.js';

const KINDS = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
// Dubbing names Odia its own way.
const codeFor = tongue => (tongue === 'od' ? 'or-IN' : TONGUES[tongue].code);
const post = body => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

// The bytes of the video are the body. `to` is the language, `agreed=1` the speaker's yes. Gives { job }.
export async function startDub(request) {
  const stop = guard(request, 'dub', 4);
  if (stop) return stop;
  const asked = new URL(request.url).searchParams, to = asked.get('to'), type = (request.headers.get('content-type') ?? '').split(';')[0].trim();
  if (asked.get('agreed') !== '1') return json({ error: 'only with a yes from the person speaking' }, 403);
  if (!Object.hasOwn(TONGUES, to ?? '') || !KINDS[type]) return json({ error: 'a short video and a language, please' }, 400);
  if (Number(request.headers.get('content-length')) > BIGGEST) return json({ error: 'too big' }, 413);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > BIGGEST) return json({ error: 'too big' }, 413);
  const seconds = videoSeconds(bytes);
  if (!seconds) return json({ error: 'not a video we can read' }, 400);
  if (seconds > LONGEST + 1.5) return json({ error: 'too long' }, 413);
  const made = await sarvam('/dubbing/jobs', post({
    job_name: `ghar-darshan-hello.${KINDS[type]}`, src_lang: 'auto', target_langs: [codeFor(to)], num_speakers: 1,
    voice_cloning: true, register: 'modern-colloquial', export_options: ['video'],
  }), helloCost(seconds));
  if (made.error) return made.error;
  const { job_id: job, upload_url: address } = made.data.data ?? {};
  if (!job || !/^https:\/\//.test(address ?? '')) return json({ error: 'no place to put it' }, 502);
  // This address belongs to the storage, so our key is never sent there.
  const put = await fetch(address, { method: 'PUT', headers: { 'content-type': type, 'x-ms-blob-type': 'BlockBlob' }, body: withLength(bytes, seconds), signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (!put?.ok) return json({ error: 'the upload was refused' }, 502);
  const begun = await sarvam(`/dubbing/jobs/${encodeURIComponent(job)}/start`, { method: 'POST' }, 0);
  return begun.error ?? json({ job });
}

// How it is getting on: { state: 'working', progress, step } or { state: 'ready', url } or { state: 'failed' }.
export async function dubState(request) {
  const stop = guard(request, 'dub-ask', 600);
  if (stop) return stop;
  const job = new URL(request.url).searchParams.get('job') ?? '';
  if (!/^[\w-]{4,80}$/.test(job)) return json({ error: 'which one?' }, 400);
  const live = await sarvam(`/dubbing/jobs/${job}/live-status`, {}, 0);
  if (live.error) return live.error;
  const { status, progress = 0, current_step_label: step } = live.data.data ?? {};
  if (['failed', 'deleted'].includes(status)) return json({ state: 'failed' });
  if (!['completed', 'partial_failure'].includes(status)) return json({ state: 'working', progress, step });
  // The dub can be finished while its file is still being drawn.
  const files = await sarvam(`/dubbing/jobs/${job}/export-status?limit=100`, {}, 0);
  if (files.error) return files.error;
  const video = (files.data.data?.exports ?? []).find(e => e.export_type === 'video');
  if (video?.status === 'failed' || (!video && status === 'partial_failure')) return json({ state: 'failed' });
  return json(video?.status === 'completed' && video.download_url ? { state: 'ready', url: video.download_url } : { state: 'working', progress: Math.max(progress, 90), step });
}
