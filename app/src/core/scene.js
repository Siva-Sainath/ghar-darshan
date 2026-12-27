// What the big show's picture is made of, for the line on air. Only from the part as rundown.js gave it to this
// viewer, so nothing is drawn that they may not see. Pure; ui/bigshow.js does the drawing.
import { clockWords } from './callwindow.js';

export function localTime(clocks, city) {
  const [h, m] = (clocks.find(c => c.city === city) ?? clocks[0]).time.split(':').map(Number);
  return { time: clockWords(h * 60 + m), night: h < 6 || h >= 19 };
}

const kindOf = (part, beat) => (part.kind === 'phone' && part.quiet ? 'letters' : part.kind === 'teases' && !part.beats[beat].photo ? 'title' : part.kind);

export function sceneFor({ at, part, beat, speaker, line }, { people, clocks }) {
  if (!part || !['part', 'between'].includes(at) || part.kind === 'cold' || (part.kind === 'story' && at === 'part')) return null;
  const empty = { id: part.id, show: part.show, title: part.title, quiet: Boolean(part.quiet), photos: part.beats.flatMap(b => b.photo ?? []), talking: null, photo: null, ticker: false, hard: false, stamp: null, behind: null };
  // The title card on the way into a part. Quiet news has none.
  if (at === 'between') return { ...empty, kind: 'bumper', words: part.quiet ? '' : part.title };
  const said = part.beats.slice(0, beat + 1), now = part.beats[beat], kind = kindOf(part, beat);
  const person = people.find(p => p.id === (part.caller ?? part.reporter));
  return {
    ...empty, kind, beat: now.n, talking: speaker ?? null,
    photo: kind === 'title' ? null : said.findLast(b => b.photo)?.photo ?? null,
    words: kind === 'teases' ? now.title ?? '' : kind === 'letters' || kind === 'turn' ? line : '',
    who: person && { id: person.id, name: person.name, city: person.city, ...localTime(clocks, person.city) },
    by: now.by, place: part.place ?? null,
    ticker: ['phone', 'live', 'weather'].includes(kind),
    hard: part.kind === 'teases',
    stamp: said.findLast(b => b.stamp)?.stamp ?? null,
    behind: now.behind ?? null,
    prints: kind === 'round' ? said.filter(b => b.photo).map(b => ({ photo: b.photo, title: b.title })) : [],
    skies: said.flatMap(b => b.sky ?? []),
    city: said.findLast(b => b.city)?.city ?? null,
    cities: kind === 'weather' ? ['Delhi', 'London'].map(city => ({ city, ...localTime(clocks, city) })) : [],
  };
}
