// The microphone. Records until you stop talking (or tap again, 15 seconds at most), then asks our server
// for the words. Loudness is reported as you speak. If the server cannot hear, the next tap uses the
// browser's own recognition where there is one.
let serverDown = false;

// Returns stop(), which finishes and sends; stop.cancel() throws the recording away.
export function listen(on) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  return (serverDown || !window.MediaRecorder) && Recognition ? browser(Recognition, on) : record(on);
}

function record({ onInterim, onWords, onFail, onLevel }) {
  let stream = null, ctx = null, rec = null, timer = 0, cancelled = false, stopped = false;
  const parts = [];
  const tidy = () => {
    clearInterval(timer);
    stream?.getTracks().forEach(t => t.stop());
    ctx?.close().catch(() => {});
    ctx = null;
    onLevel(0);
  };
  const stop = () => { stopped = true; if (rec?.state === 'recording') rec.stop(); };
  stop.cancel = () => { cancelled = true; stop(); tidy(); };

  async function send() {
    tidy();
    if (cancelled) return;
    onInterim('One moment.');
    try {
      const type = rec.mimeType || 'audio/webm';
      const res = await fetch('/api/hear', { method: 'POST', headers: { 'content-type': type }, body: new Blob(parts, { type }), signal: AbortSignal.timeout(14_000) });
      if (!res.ok) throw new Error('hear');
      const { text } = await res.json();
      if (!cancelled) text?.trim() ? onWords(text.trim()) : onFail('silent');
    } catch { serverDown = true; if (!cancelled) onFail('server'); }
  }

  navigator.mediaDevices?.getUserMedia({ audio: true }).then(s => {
    if (cancelled || stopped) { s.getTracks().forEach(t => t.stop()); if (!cancelled) onFail('silent'); return; }
    stream = s;
    rec = new MediaRecorder(s);
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.onstop = send;
    rec.start(250);
    ctx = new AudioContext();
    const analyser = ctx.createAnalyser(), data = new Uint8Array(512);
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(s).connect(analyser);
    const began = performance.now();
    let spoke = 0;
    timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += (v - 128) ** 2;
      const level = Math.min(1, Math.sqrt(sum / data.length) / 30), now = performance.now();
      onLevel(level);
      if (level > .12) spoke = now;
      // A pause after speaking ends it. So do seven seconds of nothing, and fifteen seconds of anything.
      if ((spoke && now - spoke > 1500) || (!spoke && now - began > 7000) || now - began > 15_000) stop();
    }, 80);
  }).catch(() => { if (!cancelled) onFail('mic'); }) ?? onFail('mic');

  return stop;
}

function browser(Recognition, { onInterim, onWords, onFail, onLevel }) {
  let settled = false;
  const r = new Recognition();
  const fail = why => { if (!settled) { settled = true; onLevel(0); onFail(why); } };
  r.lang = 'en-IN';
  r.interimResults = true;
  r.onresult = e => {
    const words = [...e.results].map(x => x[0].transcript).join(' ').trim();
    if (e.results[e.results.length - 1].isFinal) { settled = true; onWords(words); } else onInterim(words);
  };
  r.onerror = () => fail('mic');
  r.onend = () => fail('silent');
  try { r.start(); } catch { fail('mic'); }
  const stop = () => { try { r.stop(); } catch { /* already stopped */ } };
  stop.cancel = () => { settled = true; try { r.abort(); } catch { /* already stopped */ } };
  return stop;
}
