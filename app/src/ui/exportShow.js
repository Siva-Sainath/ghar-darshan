// Tonight's news as an upright video that any phone app can take. The sound goes into the file only,
// never to the speakers, and every picture comes from the same drawing as the TV.
import { drawNews, newsOf, toSend, whenLoaded } from './broadcast.js';
import { stageOf } from './stage.js';
import { soundOf } from '../voice/speech.js';

// The set for one story. The store is fetched only when something is being made.
async function onSet(story) {
  if (story.picture) return null;
  const { familyNow, nameOf, get } = await import('../state/store.js');
  return stageOf(story, familyNow(), { look: get().look, name: nameOf });
}
import { VOICE_FOR } from '../core/director.js';

const W = 1080, H = 1920;
const KINDS = ['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.42E02A,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const videoKind = (can = k => globalThis.MediaRecorder?.isTypeSupported(k)) => KINDS.find(can) ?? null;

// The words under the headline, a sentence at a time, each shown for its share of the sound.
export function captions(text, from, length) {
  const parts = String(text).match(/[^.!?]+[.!?]+[”"’']?|[^.!?]+$/g)?.map(x => x.trim()).filter(Boolean) ?? [];
  const all = parts.reduce((n, p) => n + p.length, 0);
  let at = from;
  return parts.map(words => { const long = length * words.length / all, cue = { from: at, to: at + long, words }; at += long; return cue; });
}
// How long to read a line that has no sound.
export const readingTime = text => Math.max(2.4, text.length * .062);

// Where everything falls, in seconds. `lasts(line)` is how long a line's sound is.
export function timeline(stories, lasts) {
  let at = 3;
  const parts = stories.map(({ story, lines }) => {
    const from = at, said = [], sounds = [];
    let t = from + .7, gagAt = null;
    for (const line of lines) {
      const long = lasts(line);
      if (line.joke) gagAt = t;
      sounds.push({ at: t, line });
      said.push(...captions(line.text, t, long));
      t += long + .25;
    }
    // No joke told: the sticker still has its moment.
    if (gagAt === null) gagAt = t - .25;
    at = t + (lines.some(l => l.joke) ? .7 : 1.6);
    return { story, from, to: at, gagAt, said, sounds };
  });
  return { parts, closing: at, total: at + 3.5 };
}

const stopped = () => new DOMException('Stopped', 'AbortError');

export async function makeShowVideo({ items, family, silent = [], onProgress = () => {}, signal }) {
  const stories = toSend(items), kind = videoKind();
  if (!stories.length) throw new Error('nothing to send');
  if (!kind || !HTMLCanvasElement.prototype.captureStream) throw new Error('no video here');
  // Made straight away, while the tap still counts.
  const audio = new AudioContext();
  const sources = [];
  let timer = null, worker = null, recorder = null;
  const halt = () => { if (signal?.aborted) throw stopped(); };
  try {
    await audio.resume().catch(() => {});
    const into = audio.createMediaStreamDestination();
    const sound = async (text, role, recorded) => {
      try {
        const url = await soundOf({ text, role, audio: recorded });
        if (!url) return null;
        const res = await fetch(url, { signal });
        return res.ok ? await audio.decodeAudioData(await res.arrayBuffer()) : null;
      } catch { return null; }
    };
    await document.fonts.load("800 80px 'Anek Latin Variable'");
    await document.fonts.ready;
    const prepared = [];
    for (const [i, story] of stories.entries()) {
      halt();
      const role = VOICE_FOR[story.show] ?? 'bunty';
      const lines = [{ text: story.anchor, role: 'tara', recorded: story.audio?.anchor }];
      if (story.sidekick && !silent.includes(role)) lines.push({ text: story.sidekick, role, recorded: story.audio?.sidekick, joke: true });
      for (const line of lines) line.buffer = await sound(line.text, line.role, line.recorded);
      const frame = { ...newsOf(story, { by: '' }), stage: await onSet(story) };
      if (frame.stage) await whenLoaded(frame.stage.room);
      prepared.push({ story, lines, frame, img: (await whenLoaded(frame.src)) || null });
      onProgress(.1 * (i + 1) / stories.length);
    }
    halt();
    const plan = timeline(prepared, line => line.buffer?.duration ?? readingTime(line.text));
    const ticker = stories.map(s => s.headline).join('     •     ');

    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const g = canvas.getContext('2d');
    const card = (kicker, headline, t) => drawNews(g, W, H, { kicker, headline, t, live: false });
    const draw = t => {
      const i = plan.parts.findIndex(p => t < p.to);
      if (t < 3) return card(family, 'Tonight at home', t);
      if (t >= plan.closing || i < 0) return card('Ghar Darshan', 'Call home.', t - plan.closing);
      const part = plan.parts[i], p = prepared[i], since = t - part.from;
      const words = part.said.findLast(c => t >= c.from)?.words ?? '';
      const frame = { ...p.frame, img: p.img, words, ticker, t: since, gagOn: Math.max(0, Math.min(1, (t - part.gagAt) / .52)) };
      // A quick swipe in over what came before.
      const slide = since / .34;
      if (slide < 1) {
        const e = 1 - (1 - slide) ** 3;
        g.save(); g.translate(Math.round(W * (1 - e)), 0); drawNews(g, W, H, frame); g.restore();
      } else drawNews(g, W, H, frame);
    };
    draw(0);

    const picture = canvas.captureStream(30);
    recorder = new MediaRecorder(new MediaStream([...picture.getVideoTracks(), ...into.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 128_000 });
    const chunks = [];
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise((ok, fail) => { recorder.onstop = ok; recorder.onerror = e => fail(e.error ?? new Error('record')); });
    // A clock of its own, so a busy or hidden page does not slow the pictures.
    worker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' })));
    // Silence underneath, so the sound track is as long as the pictures.
    const quiet = audio.createConstantSource();
    quiet.offset.value = 0;
    quiet.connect(into);
    quiet.start();
    sources.push(quiet);
    recorder.start(1000);
    const started = audio.currentTime + .05, wall = performance.now(), heard = audio.state === 'running';
    for (const part of plan.parts) for (const { at, line } of part.sounds) {
      if (!line.buffer) continue;
      const source = audio.createBufferSource();
      source.buffer = line.buffer;
      // Into the file only. Nothing is connected to audio.destination.
      source.connect(into);
      source.start(started + at);
      sources.push(source);
    }
    await new Promise((ok, fail) => {
      const abort = () => fail(stopped());
      if (signal?.aborted) return abort();
      signal?.addEventListener('abort', abort, { once: true });
      done.catch(fail);
      worker.onmessage = () => {
        const t = heard ? audio.currentTime - started : (performance.now() - wall) / 1000;
        draw(Math.max(0, Math.min(t, plan.total)));
        onProgress(.1 + .9 * Math.min(1, t / plan.total));
        if (t >= plan.total) { worker.onmessage = null; ok(); }
      };
    });
    recorder.stop();
    await done;
    const type = kind.split(';')[0];
    return new File(chunks, `ghar-darshan-news.${type.slice(6)}`, { type });
  } finally {
    worker?.terminate();
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    for (const s of sources) { try { s.stop(); } catch { /* already over */ } }
    audio.close().catch(() => {});
  }
}

// One story as an upright picture, 1080 by 1350.
export async function storyPicture(story, by) {
  const frame = { ...newsOf(story, { by }), stage: await onSet(story) };
  if (frame.stage) await whenLoaded(frame.stage.room);
  await document.fonts.load("800 80px 'Anek Latin Variable'");
  await document.fonts.ready;
  const img = (await whenLoaded(frame.src)) || null;
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 });
  drawNews(canvas.getContext('2d'), 1080, 1350, { ...frame, img, words: story.anchor, t: 14, gagOn: 1, live: false });
  return new File([await new Promise(r => canvas.toBlob(r, 'image/jpeg', .92))], 'ghar-darshan-news.jpg', { type: 'image/jpeg' });
}
