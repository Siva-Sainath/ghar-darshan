// Asks our server what the words mean: Sarvam 105B, or Prism behind it. null means "work it out here instead".
// `home` is who is speaking and who is in the family, so "ring my grandmother" finds Dadi.
export async function askAction(text, home = {}) {
  try {
    const res = await fetch('/api/route', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...home, text: text.slice(0, 300) }), signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    const out = await res.json();
    return typeof out.action === 'string' && typeof out.sure === 'number' ? out : null;
  } catch { return null; }
}

// The family as the brain needs it: names, roles, and what the person speaking calls each of them.
export function homeFor(members, viewer) {
  const me = members.find(m => m.id === viewer);
  const calls = id => Object.entries(me?.kin ?? {}).filter(([, ids]) => ids.includes(id)).map(([word]) => word);
  return { speaker: me?.name ?? '', people: members.filter(m => m.id !== viewer).map(m => ({ id: m.id, name: m.name, role: m.role ?? '', calls: calls(m.id) })) };
}
