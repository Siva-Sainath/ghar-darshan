// The sound of one line as a web address: the recording, or Sarvam's voice made just now. Each line is asked for once.
const made = new Map();
let restUntil = 0;
export function soundOf({ text, role, audio }) {
  if (audio) return Promise.resolve(`/audio/${audio}.mp3`);
  const key = `${role}|${text}`;
  if (made.has(key)) return made.get(key);
  if (!text?.trim() || text.length > 300 || Date.now() < restUntil) return Promise.resolve(null);
  const asked = fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, role }), signal: AbortSignal.timeout(9000) })
    .then(async res => { if (!res.ok) throw new Error('speak'); return URL.createObjectURL(await res.blob()); })
    // When Sarvam is slow or down, don't make every line wait for it.
    .catch(() => { made.delete(key); restUntil = Date.now() + 60_000; return null; });
  made.set(key, asked);
  return asked;
}
