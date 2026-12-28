// We cannot remind anybody, so we make a calendar file for a time they pick, in the family's own time zone. Pure.
// `offset` is how many minutes the family's home city is ahead of UTC.
const HOUR = 3_600_000, DAY = 24 * HOUR;

export function callTimes(now, offset) {
  const shift = offset * 60_000, local = +now + shift, today = local - (local % DAY);
  const sunday = today + ((7 - new Date(today).getUTCDay()) % 7) * DAY + 11 * HOUR;
  const all = [['tonight', 'Tonight 8 PM', today + 20 * HOUR], ['tomorrow', 'Tomorrow 11 AM', today + DAY + 11 * HOUR], ['sunday', 'Sunday 11 AM', sunday > local ? sunday : sunday + 7 * DAY]];
  // A time already gone is not offered, and the same morning is not offered twice.
  return all.filter(([, , at], i) => at > local && all.findIndex(x => x[2] === at) === i).map(([id, label, at]) => ({ id, label, at: new Date(at - shift) }));
}

const stamp = at => at.toISOString().replace(/[-:]|\.\d+/g, '');
const escaped = text => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

// Half an hour in their own calendar, which rings when it starts.
export function calendarFile({ title, at, now = new Date(), weekly = false }) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ghar Darshan//EN', 'BEGIN:VEVENT', `UID:${stamp(at)}-${stamp(now)}@ghar-darshan`, `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(at)}`, `DTEND:${stamp(new Date(+at + HOUR / 2))}`, `SUMMARY:${escaped(title)}`, ...(weekly ? ['RRULE:FREQ=WEEKLY'] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escaped(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
