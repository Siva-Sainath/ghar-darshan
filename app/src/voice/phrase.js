// One line put into another language by Mayura: { text, roman }, or null when it can't be had.
export async function phraseIn(text, to, { she, formal } = {}) {
  try {
    const res = await fetch('/api/phrase', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, to, she, formal }), signal: AbortSignal.timeout(10_000) });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}
