// One call, two voices, both Sarvam's: the recorded file, or one made just now through our server. If neither can
// be had, the words stay on screen for as long as they take to read. The browser's own robot voice is never used. Sound that goes through Web Audio is also measured, for the TV's sound bars.
import { createSounds } from './sounds.js';
import { soundOf } from './speech.js';
import { audioSession } from './session.js';
import { floor } from './floor.js';

// A moment of nothing. An iPhone lets an <audio> element speak later only if it was first played inside a tap.
const QUIET = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

const STUCK = 5;

export function createVoice({ isMuted }) {
  let ctx = null, analyser = null, player = null, sounds = null, held = false, primed = false;
  const unlock = () => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
      player = new Audio();
      ctx.createMediaElementSource(player).connect(analyser).connect(ctx.destination);
      sounds = createSounds(() => ctx);
    }
    audioSession('playback');
    ctx.resume();
    if (!primed && (!player.src || player.src === QUIET)) {
      player.src = QUIET;
      Promise.resolve(player.play?.()).then(() => { primed = true; }, () => {});
    }
  };

  const silent = (text, signal, pace, least = 2600) => new Promise(done => {
    const t = setTimeout(done, Math.max(2600, least, text.length * (pace === 'slow' ? 75 : 55)));
    signal.addEventListener('abort', () => { clearTimeout(t); done(); }, { once: true });
  });

  // The browser can stop a line by itself: a call comes in, or the file never arrives. After STUCK seconds in
  // which nothing moved while the page was being looked at, the line is given up, so the show can never stick.
  const STUCK = 12;
  const file = (url, signal, rate) => new Promise((done, fail) => {
    let at = -1, still = 0;
    const end = (f, x) => { clearInterval(watch); globalThis.document?.removeEventListener('visibilitychange', back); f(x); };
    const back = () => { if (!document.hidden && !held && player.paused && !player.ended) player.play().catch(() => {}); };
    const watch = setInterval(() => {
      if (held || globalThis.document?.hidden || player.currentTime !== at) { at = player.currentTime; still = 0; return; }
      if (++still >= STUCK) { player.pause(); end(fail, new Error('stuck')); }
    }, 1000);
    globalThis.document?.addEventListener('visibilitychange', back);
    signal.addEventListener('abort', () => { player.pause(); end(done); }, { once: true });
    player.onended = () => end(done);
    player.onerror = () => end(fail, new Error('audio'));
    player.src = url; player.playbackRate = rate; player.muted = isMuted();
    if (!held) player.play().catch(e => end(fail, e));
  });

  const server = async (text, role, tongue, signal, rate) => {
    const url = await soundOf({ text, role, tongue });
    if (signal.aborted) return;
    if (!url) throw new Error('speak');
    await file(url, signal, rate);
  };

  async function say({ text, role, audio, clip, seconds, pace, tongue, noise }, signal) {
    if (signal.aborted) return;
    // A family member's own recording is played as it is, or waited out in silence. Whoever hears it has the floor,
    // unless it is only the noise a prank makes.
    if (clip) {
      const done = noise ? () => {} : floor.take();
      try {
        if (!isMuted() && ctx) {
          try { return await file(clip, signal, 1); } catch { if (signal.aborted) return; }
        }
        return await silent('', signal, pace, (seconds ?? 0) * 1000);
      } finally { done(); }
    }
    if (isMuted() || !ctx) return silent(text, signal, pace);
    // A phone call or a locked screen can leave it asleep.
    if (ctx.state && ctx.state !== 'running') ctx.resume?.();
    const rate = pace === 'slow' ? .85 : 1;
    const tries = [
      audio && (() => file(`/audio/${audio}.mp3`, signal, rate)),
      () => server(text, role, tongue, signal, rate),
    ].filter(Boolean);
    for (const attempt of tries) {
      try { return await attempt(); } catch (e) { if (signal.aborted) return; if (e.stalled) break; }
    }
    return silent(text, signal, pace);
  }

  // While someone is speaking to the home, whatever is being said waits, then carries on where it was.
  let spoken = null;
  const hold = () => { held = true; spoken ??= floor.take(); player?.pause(); };
  const release = () => {
    if (!held) return;
    held = false;
    if (player?.src && !player.ended) player.play().catch(() => {});
    spoken?.();
    spoken = null;
  };

  // Sound off or on in the middle of a line: the line carries on, silently or not.
  const hush = () => { if (player) player.muted = isMuted(); };

  return { say, unlock, hold, release, hush, cue: name => { if (ctx && !isMuted() && !floor.taken()) sounds(name); }, get analyser() { return analyser; } };
}
