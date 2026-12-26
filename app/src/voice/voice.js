// One call, two voices, both Sarvam's: the recorded file, or one made just now through our server. If neither can
// be had, the words stay on screen for as long as they take to read. The browser's own robot voice is never used. Sound that goes through Web Audio is also measured, for the TV's sound bars.
import { createSounds } from './sounds.js';
import { soundOf } from './speech.js';

export function createVoice({ isMuted }) {
  let ctx = null, analyser = null, player = null, sounds = null, held = false;
  const unlock = () => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
      player = new Audio();
      ctx.createMediaElementSource(player).connect(analyser).connect(ctx.destination);
      sounds = createSounds(() => ctx);
    }
    ctx.resume();
  };

  const silent = (text, signal, pace, least = 2600) => new Promise(done => {
    const t = setTimeout(done, Math.max(2600, least, text.length * (pace === 'slow' ? 75 : 55)));
    signal.addEventListener('abort', () => { clearTimeout(t); done(); }, { once: true });
  });

  const file = (url, signal, rate) => new Promise((done, fail) => {
    const stop = () => { player.pause(); done(); };
    signal.addEventListener('abort', stop, { once: true });
    player.onended = () => done();
    player.onerror = () => fail(new Error('audio'));
    player.src = url; player.playbackRate = rate;
    if (!held) player.play().catch(fail);
  });

  const server = async (text, role, tongue, signal, rate) => {
    const url = await soundOf({ text, role, tongue });
    if (signal.aborted) return;
    if (!url) throw new Error('speak');
    await file(url, signal, rate);
  };

  async function say({ text, role, audio, clip, seconds, pace, tongue }, signal) {
    if (signal.aborted) return;
    // A family member's own recording is played as it is, or waited out in silence.
    if (clip) {
      if (!isMuted() && ctx) {
        try { return await file(clip, signal, 1); } catch { if (signal.aborted) return; }
      }
      return silent('', signal, pace, (seconds ?? 0) * 1000);
    }
    if (isMuted() || !ctx) return silent(text, signal, pace);
    const rate = pace === 'slow' ? .85 : 1;
    const tries = [
      audio && (() => file(`/audio/${audio}.mp3`, signal, rate)),
      () => server(text, role, tongue, signal, rate),
    ].filter(Boolean);
    for (const attempt of tries) {
      try { return await attempt(); } catch { if (signal.aborted) return; }
    }
    return silent(text, signal, pace);
  }

  // While someone is speaking to the home, whatever is being said waits, then carries on where it was.
  const hold = () => { held = true; player?.pause(); };
  const release = () => {
    if (!held) return;
    held = false;
    if (player?.src && !player.ended) player.play().catch(() => {});
  };

  return { say, unlock, hold, release, cue: name => { if (ctx && !isMuted()) sounds(name); }, get analyser() { return analyser; } };
}
