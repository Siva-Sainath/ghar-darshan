// The sound of one line as a web address: the recording, or Sarvam's voice made just now. Each line is asked for once.
const made = new Map();
let missed = 0, restUntil = 0;
const ask = (text, role, tongue) => fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, role, tongue }), signal: AbortSignal.timeout(12_000) })
  .then(async res => { if (!res.ok) throw new Error('speak'); return URL.createObjectURL(await res.blob()); });

export function soundOf({ text, role, audio, tongue }) {
  if (audio) return Promise.resolve(`/audio/${audio}.mp3`);
  const key = `${role}|${tongue ?? 'en'}|${text}`;
  if (made.has(key)) return made.get(key);
  if (!text?.trim() || text.length > 500 || Date.now() < restUntil) return Promise.resolve(null);
  // One slow answer is asked for again. Only when several lines in a row fail do we stop asking, and only for a moment.
  const asked = ask(text, role, tongue).catch(() => ask(text, role, tongue)).then(url => { missed = 0; return url; })
    .catch(() => { made.delete(key); if (++missed >= 3) { missed = 0; restUntil = Date.now() + 15_000; } return null; });
  made.set(key, asked);
  return asked;
}
