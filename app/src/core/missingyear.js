// "Ask about a missing year": the album has gaps, and the elder remembers them. The first whole decade with no page,
// from the year she was young, becomes a question on an empty door. Pure.
export function missingYear(list, now = new Date().getFullYear(), from = 1970) {
  const have = new Set(list.map(m => Math.floor(Number(m.year) / 10) * 10));
  for (let d = from; d + 5 <= now; d += 10) if (!have.has(d)) return String(d + 5);
  return null;
}
