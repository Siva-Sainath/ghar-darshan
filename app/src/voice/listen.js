// The microphone: words from the browser's own speech recognition, loudness for the petals and diyas.
export function listen({ onInterim, onWords, onFail, onLevel }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) { onFail(); return () => {}; }
  let stream = null, ctx = null, raf = 0, over = false, settled = false;
  const tidy = () => {
    over = true;
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach(t => t.stop());
    ctx?.close().catch(() => {});
    ctx = null;
    onLevel(0);
  };
  const fail = () => { if (!settled) { settled = true; tidy(); onFail(); } };
  const r = new Recognition();
  r.lang = 'en-IN';
  r.interimResults = true;
  r.onresult = e => {
    const words = [...e.results].map(x => x[0].transcript).join(' ').trim();
    if (e.results[e.results.length - 1].isFinal) { settled = true; tidy(); onWords(words); } else onInterim(words);
  };
  r.onerror = fail;
  r.onend = fail;
  try { r.start(); } catch { fail(); return () => {}; }

  navigator.mediaDevices?.getUserMedia({ audio: true }).then(s => {
    if (over) return s.getTracks().forEach(t => t.stop());
    stream = s;
    ctx = new AudioContext();
    const analyser = ctx.createAnalyser(), data = new Uint8Array(512);
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(s).connect(analyser);
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += (v - 128) ** 2;
      onLevel(Math.min(1, Math.sqrt(sum / data.length) / 30));
      raf = requestAnimationFrame(tick);
    };
    tick();
  }).catch(() => {});

  return () => { settled = true; tidy(); try { r.abort(); } catch { /* already stopped */ } };
}
