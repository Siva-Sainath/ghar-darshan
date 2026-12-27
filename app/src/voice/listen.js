// The microphone. Records until you stop talking (or tap again, 14 seconds at most), then asks our server
// for the words. Loudness is reported as you speak. If the server cannot hear, you are told, and can type.
// Returns stop(), which finishes and sends; stop.cancel() throws the recording away.
import { asWav } from '../ui/wav.js';
import { audioSession } from './session.js';
import { floor } from './floor.js';

// What to say for each way it can fail. `silent` and `server` are ours; the rest are the phone's.
export const HEARING = {
  silent: 'I didn’t hear anything. Tap Speak and try again.',
  server: 'I couldn’t catch that just now. Could you type it?',
  blocked: 'The mic is blocked for this site. Allow it in your browser’s site settings (on iPhone: the “aA” button, then Website Settings), then tap Speak.',
  nomic: 'I can’t find a microphone here. You can type instead.',
  unsupported: 'This browser can’t use the mic. Open the link in Safari or Chrome, or type instead.',
  mic: 'I couldn’t hear the mic here. Could you type it?',
};
export const whyNot = error => (/NotAllowed|Security|PermissionDenied/.test(error?.name) ? 'blocked' : /NotFound|DevicesNotFound|Overconstrained/.test(error?.name) ? 'nomic' : 'mic');

// Chrome's own recordings go as they are. An iPhone's are put into plain WAV first, which every Sarvam ear reads.
async function ready(blob) {
  if (/webm|ogg|wav/.test(blob.type)) return blob;
  const url = URL.createObjectURL(blob);
  try { return await (await fetch(await asWav(url))).blob(); } catch { return blob; } finally { URL.revokeObjectURL(url); }
}

export function listen({ onInterim, onWords, onFail, onLevel }) {
  let stream = null, ctx = null, rec = null, timer = 0, asking = 0, cancelled = false, stopped = false;
  const parts = [];
  const tidy = () => {
    clearInterval(timer);
    clearTimeout(asking);
    stream?.getTracks().forEach(t => t.stop());
    ctx?.close().catch(() => {});
    ctx = null;
    audioSession('playback');
    onLevel(0);
  };
  // Theirs until the words are handed over.
  const done = floor.take();
  const stop = () => { stopped = true; if (rec?.state === 'recording') rec.stop(); };
  stop.cancel = () => { cancelled = true; stop(); tidy(); done(); };
  const fail = why => { tidy(); if (!cancelled) onFail(why); done(); };

  async function send() {
    tidy();
    if (cancelled) return;
    onInterim('One moment.');
    try {
      const body = await ready(new Blob(parts, { type: rec.mimeType || parts[0]?.type || 'audio/webm' }));
      const res = await fetch('/api/hear', { method: 'POST', headers: { 'content-type': body.type }, body, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error('hear');
      const { text, tongue, english } = await res.json();
      // Said in another language: the home acts on what it means, and shows what was really said.
      if (!cancelled) text?.trim() ? onWords((tongue && tongue !== 'en' && english?.trim()) || text.trim(), { said: text.trim(), tongue: tongue ?? 'en' }) : onFail('silent');
    } catch { if (!cancelled) onFail('server'); } finally { done(); }
  }

  // Callers set up their own state right after this returns, so failures are told a moment later.
  if (!globalThis.navigator?.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) { queueMicrotask(() => fail('unsupported')); return stop; }
  audioSession('play-and-record');
  // Made now, while the tap still counts: an iPhone leaves one made later asleep.
  try { ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); ctx.resume?.(); } catch { ctx = null; }
  // The browser is waiting for a yes. Say so.
  asking = setTimeout(() => !cancelled && onInterim('Allow the microphone, then speak.'), 700);
  navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
    clearTimeout(asking);
    if (cancelled || stopped) { s.getTracks().forEach(t => t.stop()); fail('silent'); return; }
    stream = s;
    rec = new MediaRecorder(s);
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.onstop = send;
    rec.start(250);
    onInterim('I’m listening.');
    let analyser = null;
    const data = new Uint8Array(512);
    try {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(s).connect(analyser);
    } catch { analyser = null; }
    const began = performance.now();
    let spoke = 0;
    timer = setInterval(() => {
      const now = performance.now();
      // A meter that is asleep reads nothing however loud you are, so it must not be what ends the recording.
      if (analyser && ctx.state === 'running') {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += (v - 128) ** 2;
        const level = Math.min(1, Math.sqrt(sum / data.length) / 30);
        onLevel(level);
        if (level > .12) spoke = now;
        // A pause after speaking ends it. So do seven seconds of nothing.
        if ((spoke && now - spoke > 1500) || (!spoke && now - began > 7000)) stop();
      }
      if (now - began > 14_000) stop();
    }, 80);
  }).catch(error => fail(rec ? 'mic' : whyNot(error)));

  return stop;
}
