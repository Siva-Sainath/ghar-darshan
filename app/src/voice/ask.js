// Asks our server which action the words mean. null means "work it out here instead".
export async function askAction(text) {
  try {
    const res = await fetch('/api/route', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: text.slice(0, 300) }), signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const out = await res.json();
    return typeof out.action === 'string' && typeof out.sure === 'number' ? out : null;
  } catch { return null; }
}
