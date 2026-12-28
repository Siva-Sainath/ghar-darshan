// "On this day": one old day waits on the reading table each day, the same all day, by India's clock. Pure.
const INDIA = 5.5 * 3600_000, DAY = 86400_000;

export function onThisDay(list, now = Date.now(), viewer) {
  if (!list.length) return null;
  const day = Math.floor((now + INDIA) / DAY), m = list[day % list.length];
  const years = new Date(now + INDIA).getUTCFullYear() - Number(m.year);
  const ago = years <= 0 ? 'This year' : years === 1 ? 'A year ago' : `${years} years ago`;
  // Someone who was there, to ring about it.
  const call = (m.people ?? []).find(id => id !== viewer) ?? null;
  return { memory: m, ago, call };
}
