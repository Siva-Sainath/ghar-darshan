// Puts the demo video into other languages with Sarvam Content Studio's dubbing, keeping the speaker's own voice.
// The person speaking in the video must have said yes to that. ₹40 for each minute in each language.
// Run from app/ with SARVAM_API_KEY set: node scripts/dub.mjs --file=../docs/video/demo.mp4 --to=hi,ta [--speakers=1] [--yes]
// Without --yes it only says what it would cost. If it stops half way, --job=<id> carries on without paying again.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = 'https://api.sarvam.ai/dubbing', RUPEES_A_MINUTE = 40;
export const DUB_TO = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', gu: 'gu-IN', kn: 'kn-IN', ml: 'ml-IN', mr: 'mr-IN', or: 'or-IN', pa: 'pa-IN', ta: 'ta-IN', te: 'te-IN', as: 'as-IN' };
const TYPES = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska' };
const FORMATS = ['video', 'srt'];

export const dubCost = (seconds, languages) => Math.ceil(seconds) * languages * RUPEES_A_MINUTE / 60;

async function ask(fetch, key, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'api-subscription-key': key, ...(body && { 'Content-Type': 'application/json' }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  const said = await res.json().catch(() => ({}));
  if (!res.ok || !said.data) throw new Error(`Sarvam said ${res.status}: ${said.message ?? 'no reason given'}`);
  return said.data;
}

export async function startDub({ key, bytes, name, from = 'en-IN', to, speakers = 1, fetch = globalThis.fetch }) {
  const job = await ask(fetch, key, '/jobs', {
    job_name: name, src_lang: from, target_langs: to, num_speakers: speakers,
    voice_cloning: true, register: 'modern-colloquial', export_options: FORMATS,
  });
  // The upload address is signed already and belongs to the storage, so the key never goes there.
  const put = await fetch(job.upload_url, { method: 'PUT', headers: { 'Content-Type': TYPES[extname(name).toLowerCase()] ?? 'video/mp4', 'x-ms-blob-type': 'BlockBlob' }, body: bytes });
  if (!put.ok) throw new Error(`The upload was refused (${put.status}). Nothing was started, so nothing was spent.`);
  await ask(fetch, key, `/jobs/${job.job_id}/start`, {});
  return job.job_id;
}

// Waits for the dub, then for its files: a finished job can still be drawing them.
export async function finishDub({ key, job, languages = 1, fetch = globalThis.fetch, wait = () => new Promise(r => setTimeout(r, 15_000)), tries = 240, say = () => {} }) {
  let state;
  for (let i = 0; ; i++) {
    state = await ask(fetch, key, `/jobs/${job}/live-status`);
    say(`${state.progress ?? 0}% ${state.current_step_label ?? state.status}`);
    if (['completed', 'partial_failure'].includes(state.status)) break;
    if (['failed', 'deleted'].includes(state.status)) throw new Error(state.error_message ?? `The job ${state.status}.`);
    if (i >= tries) throw new Error('It is taking too long.');
    await wait();
  }
  for (let i = 0; ; i++) {
    const all = (await ask(fetch, key, `/jobs/${job}/export-status?limit=100`)).exports ?? [];
    const settled = all.length > 0 && all.every(e => ['completed', 'failed'].includes(e.status));
    // A language that failed may never list its files, so a part failure takes what is there.
    if (settled && (state.status === 'partial_failure' || all.length >= languages * FORMATS.length)) {
      return all.filter(e => e.status === 'completed' && e.download_url && !e.is_stale).map(e => ({ language: e.target_language, kind: e.export_type, url: e.download_url }));
    }
    if (i >= tries) throw new Error('The files are taking too long.');
    await wait();
  }
}

async function main() {
  const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const file = arg('file'), to = (arg('to') ?? '').split(',').filter(Boolean), key = process.env.SARVAM_API_KEY;
  if (!file || !to.length || to.some(t => !Object.hasOwn(DUB_TO, t))) throw new Error(`Say the video and the languages: --file=demo.mp4 --to=${Object.keys(DUB_TO).join(',')}`);
  let job = arg('job');
  if (!job) {
    const seconds = Number(arg('seconds') ?? execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }));
    if (!(seconds > 0)) throw new Error('Can’t tell how long the video is. Add --seconds=60');
    console.log(`${Math.ceil(seconds)} seconds in ${to.length} languages: about ₹${dubCost(seconds, to.length).toFixed(0)}`);
    if (!process.argv.includes('--yes')) return console.log('Nothing sent. Add --yes to make it.');
  }
  if (!key) throw new Error('Set SARVAM_API_KEY first. Never put it in a file that is committed.');
  job ??= await startDub({ key, bytes: readFileSync(file), name: basename(file), to: to.map(t => DUB_TO[t]), speakers: Number(arg('speakers') ?? 1) });
  console.log(`Job ${job}. If this stops, run it again with --job=${job}`);
  const files = await finishDub({ key, job, languages: to.length, say: console.log });
  const folder = arg('out') ?? dirname(file), stem = basename(file, extname(file));
  mkdirSync(folder, { recursive: true });
  for (const f of files) {
    const res = await fetch(f.url), path = join(folder, `${stem}.${f.language.slice(0, 2)}.${f.kind === 'video' ? 'mp4' : f.kind}`);
    if (!res.ok) throw new Error(`${path} could not be fetched (${res.status}).`);
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
    console.log(path);
  }
  const missing = to.filter(t => !files.some(f => f.language === DUB_TO[t] && f.kind === 'video'));
  if (missing.length) throw new Error(`No video came back in: ${missing.join(', ')}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(e.message); process.exit(1); });
