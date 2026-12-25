// Is this a good moment to ring someone? From their quiet hours and where they are.
const minutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const wrap = m => ((m % 1440) + 1440) % 1440;

export function clockWords(total) {
  const m = wrap(total), h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
export const duration = m => [Math.floor(m / 60) ? `${Math.floor(m / 60)} h` : '', m % 60 ? `${m % 60} min` : ''].filter(Boolean).join(' ');

// `clocks` is the fixed demo clock: one entry per city with its local time and UTC offset.
export function callWindow(member, clocks, now) {
  const clock = clocks.find(c => c.city === member.city) ?? clocks[0];
  const local = now ?? minutes(clock.time);
  const [from, to] = member.prefs.quiet.map(minutes);
  const asleep = from <= to ? local >= from && local < to : local >= from || local < to;
  const left = asleep ? wrap(to - local) : wrap(from - local);
  const time = clockWords(local);
  return {
    asleep, left, time, city: clock.city,
    line: asleep
      ? `Asleep in ${clock.city}. Leave a voice note; it will be there at ${clockWords(to)}.`
      : `Good time to call: until ${clockWords(from)} in ${clock.city} (${duration(left)} left).`,
    short: asleep ? `Asleep until ${clockWords(to)}` : `Free to call until ${clockWords(from)}`,
  };
}
