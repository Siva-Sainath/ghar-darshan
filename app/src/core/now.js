// What everyone is doing right now, for the drawn house, the lists and the call page alike, so they never
// disagree. Someone asleep is only ever asleep: never drawn, and never said to be doing something. Pure.
import { callWindow } from './callwindow.js';

const LIVING = 'In the living room';
// The home should not look empty, so this many besides you are found in the living room.
const COMPANY = 2;
const minutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

// { [id]: callWindow's fields, plus room (null when asleep), doing, short and upLate } for all but `viewer`.
export function whereabouts(family, members, viewer) {
  const all = members.filter(m => m.id !== viewer).map(m => {
    const call = callWindow(m, family.clocks);
    return [m, call.asleep
      ? { ...call, room: null, doing: `Asleep at home in ${call.city}`, short: call.short.replace('Asleep until', 'Until') }
      : { ...call, room: family.rooms[m.id] ?? 'living', doing: family.doing[m.id] }];
  });
  const living = () => all.filter(([, x]) => x.room === 'living').length;
  if (all.some(([, x]) => x.asleep)) {
    // First whoever is awake somewhere else in the house.
    for (const [, x] of all) if (living() < COMPANY && x.room && x.room !== 'living') Object.assign(x, { room: 'living', doing: LIVING });
    // Then, if nearly everyone is asleep, those who go to bed last. Times before noon count as after midnight.
    const bedtime = m => (minutes(m.prefs.quiet[0]) + 720) % 1440;
    for (const [m, x] of [...all].sort((a, b) => bedtime(b[0]) - bedtime(a[0]))) {
      if (living() >= COMPANY || !x.asleep) continue;
      const local = minutes(family.clocks.find(c => c.city === x.city).time), when = local >= 240 && local < 720 ? 'Up early' : 'Up late';
      Object.assign(x, { asleep: false, upLate: true, room: 'living', doing: `${when} in the living room`, short: 'A voice note is kinder', line: `${when} in ${x.city}. A voice note is kinder than a call.` });
    }
  }
  return Object.fromEntries(all.map(([m, x]) => [m.id, x.asleep ? { ...x, line: x.line.replace(/^Asleep in/, 'Asleep at home in') } : x]));
}
