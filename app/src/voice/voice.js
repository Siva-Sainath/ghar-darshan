// One call, four sources, in this order: recorded file, Sarvam (through our server), the phone's own voice,
// and silent reading time. Sound that goes through Web Audio is also measured, for the anchor's mouth.
import { createSounds } from './sounds.js';

const BROWSER = { tara: [1.08, .98, 0], bunty: [1.3, 1.18, 1], station: [1.2, .86, 2], album: [.7, .86, 3] };

export function createVoice({ isMuted, signed }) {
  let ctx = null, analyser = null, player = null, sounds = null;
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

  const silent = (text, signal, pace) => new Promise(done => {
    const t = setTimeout(done, Math.max(2600, text.length * (pace === 'slow' ? 75 : 55)));
    signal.addEventListener('abort', () => { clearTimeout(t); done(); }, { once: true });
  });

  const file = (url, signal, rate) => new Promise((done, fail) => {
    const stop = () => { player.pause(); done(); };
    signal.addEventListener('abort', stop, { once: true });
    player.onended = () => done();
    player.onerror = () => fail(new Error('audio'));
    player.src = url; player.playbackRate = rate;
    player.play().catch(fail);
  });

  const server = async (text, role, pace, signal) => {
    const sig = signed.get(text);
    if (!sig) throw new Error('not signed');
    const res = await fetch('/api/speak', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, role, pace, sig }) });
    if (!res.ok) throw new Error('speak');
    const url = URL.createObjectURL(await res.blob());
    try { await file(url, signal, 1); } finally { URL.revokeObjectURL(url); }
  };

  const phone = (text, role, pace, signal) => new Promise((done, fail) => {
    const synth = window.speechSynthesis;
    const voices = synth?.getVoices().filter(v => v.lang.startsWith('en')) ?? [];
    if (!voices.length) return fail(new Error('no voice'));
    const indian = voices.filter(v => /IN$/.test(v.lang)), pool = indian.length > 1 ? indian : voices;
    const [pitch, rate, pick] = BROWSER[role] ?? BROWSER.tara;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = pool[pick % pool.length]; u.pitch = pitch; u.rate = pace === 'slow' ? rate * .85 : rate;
    // Some browsers never fire onend, so reading time is also a limit.
    const limit = setTimeout(done, text.length * 110 + 3000);
    const end = () => { clearTimeout(limit); done(); };
    u.onend = end; u.onerror = () => { clearTimeout(limit); fail(new Error('speech')); };
    signal.addEventListener('abort', () => { synth.cancel(); end(); }, { once: true });
    synth.cancel(); synth.speak(u);
  });

  async function say({ text, role, audio, pace }, signal) {
    if (signal.aborted) return;
    if (isMuted() || !ctx) return silent(text, signal, pace);
    const rate = pace === 'slow' ? .92 : 1;
    const tries = [
      audio && (() => file(`/audio/${audio}.mp3`, signal, rate)),
      signed.has(text) && (() => server(text, role, pace, signal)),
      () => phone(text, role, pace, signal),
    ].filter(Boolean);
    for (const attempt of tries) {
      try { return await attempt(); } catch { if (signal.aborted) return; }
    }
    return silent(text, signal, pace);
  }

  return { say, unlock, cue: name => { if (ctx && !isMuted()) sounds(name); }, get analyser() { return analyser; } };
}
