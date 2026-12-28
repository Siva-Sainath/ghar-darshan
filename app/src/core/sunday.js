// The family's own show: every Sunday at seven in the evening, by India's clock, one longer show of the whole week.
// It is a time to meet, not a streak. Missing one costs nothing and nobody is counted. Pure.
const INDIA = 5.5 * 3600_000, HOUR = 3600_000, DAY = 24 * HOUR;
export const WEEK = 7 * DAY;
export const SUNDAY = { hour: 19, lasts: 2 * HOUR, words: 'Sunday 7 PM', spoken: 'every Sunday at seven in the evening' };

export function sundayShow(now = Date.now()) {
  const local = +now + INDIA, today = local - (local % DAY), dow = new Date(today).getUTCDay();
  const opens = today + SUNDAY.hour * HOUR;
  const live = dow === 0 && local >= opens && local < opens + SUNDAY.lasts;
  const start = today + ((7 - dow) % 7) * DAY + SUNDAY.hour * HOUR, next = start > local ? start : start + WEEK;
  const words = live ? 'On now' : dow === 0 && next - local < DAY ? 'Tonight at 7' : dow === 6 ? 'Tomorrow at 7' : SUNDAY.words;
  return { live, at: new Date((live ? opens : next) - INDIA), words };
}
