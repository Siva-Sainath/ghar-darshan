// The family album: one page for each old day. Pure rules.
export const FIRST_YEAR = 1930;

export const allMemories = (family, added = []) => [...(family?.memories ?? []), ...added.filter(m => m.door)].sort((a, b) => Number(a.year) - Number(b.year));

// The pages on either side; null at the two ends of the album.
export function neighbours(list, id) {
  const i = list.findIndex(m => m.id === id);
  return i < 0 ? { before: null, after: null } : { before: list[i - 1] ?? null, after: list[i + 1] ?? null };
}

export const withPerson = (list, personId) => (personId ? list.filter(m => m.people?.includes(personId)) : list);

// The page with this person that is closest in time, for when a face is tapped on a page without them.
export const nearest = (list, year) => list.reduce((best, m) => (!best || Math.abs(m.year - year) < Math.abs(best.year - year) ? m : best), null);

// A year between 1930 and this one, as four digits; null for anything else.
export function goodYear(year, now = new Date().getFullYear()) {
  const text = String(year ?? '').trim();
  return /^\d{4}$/.test(text) && Number(text) >= FIRST_YEAR && Number(text) <= now ? text : null;
}

// A memory is named by the first thing said about it, in the teller's own words.
export function titleFrom(words, year) {
  const first = String(words ?? '').trim().split(/(?<=[.!?।])\s|\n/)[0].replace(/[.!?।]+$/, '');
  if (!first) return `A day in ${year}`;
  if (first.length <= 40) return first;
  return `${first.slice(0, 40).replace(/\s+\S*$/, '')}…`;
}
