// Tonight's running order, made from what the family sent in. Samples only fill a thin evening.
import { airableFor, bulletinFor } from './bulletin.js';

const MOST = 7, PICTURES = 4, FRESH = 36 * 3600_000;

// The same person does not speak twice in a row, as long as somebody else is waiting.
function apart(list, before) {
  const left = [...list], out = [];
  while (left.length) {
    const last = out.at(-1)?.by ?? before;
    out.push(left.splice(Math.max(0, left.findIndex(s => s.by !== last)), 1)[0]);
  }
  return out;
}

// A story told over several evenings shows one part tonight and the next one tomorrow, always in second place.
export const partTonight = (series, now = Date.now()) => (Math.floor(now / 86400_000) % series.of) + 1;
function withSeries(audience, stories, members, state, now) {
  const usual = bulletinFor(audience, stories.filter(s => !s.series), members, state);
  const part = airableFor(audience, stories, members, state).find(s => s.series && s.series.part === partTonight(s.series, now));
  if (!part) return usual;
  const { items } = usual, max = members.find(m => m.id === audience[0]).prefs.length;
  // Second place, unless the part has no recording and the stories around it do: then it waits for three of those.
  const place = !part.audio?.anchor && items[0]?.story.audio?.anchor ? 3 : 1;
  return { ...usual, items: [...items.slice(0, place), { story: part, why: `Part ${part.series.part} of ${part.series.title}` }, ...items.slice(place)].slice(0, Math.max(2, max)) };
}

export function episodeFor(audience, stories, members, state = {}, now = Date.now()) {
  const usual = withSeries(audience, stories, members, state, now);
  const all = airableFor(audience, stories, members, state).filter(s => s.sent);
  if (!all.length) return usual;
  const newest = Math.max(...all.map(s => s.at ?? 0));
  const sent = all.filter(s => newest - (s.at ?? 0) < FRESH);
  const me = members.find(m => m.id === audience[0]), name = id => members.find(m => m.id === id)?.name ?? id;
  const max = Math.min(MOST, me.prefs.length);
  const close = s => s.people.filter(p => me.prefs.close.includes(p));
  const strength = s => close(s).length * 2 + s.topics.filter(t => me.prefs.cares.includes(t)).length + (s.clip ? 2 : 0) + (s.photo ? 1 : 0);
  const ranked = [...sent].sort((a, b) => strength(b) - strength(a) || (b.at ?? 0) - (a.at ?? 0));
  const news = ranked.filter(s => !s.picture && !s.prank);
  const lead = news.find(s => s.show !== 'tender') ?? news[0] ?? ranked[0];
  const rest = ranked.filter(s => s !== lead);
  const prank = rest.find(s => s.prank);
  const light = rest.findLast(s => !s.prank && !s.picture && s.show !== 'tender' && s.topics.some(t => t === 'funny' || t === 'food'));
  const tail = [prank, light].filter(Boolean).slice(0, max - 1);
  const middle = rest.filter(s => !s.picture && !s.prank && s !== light);
  const pictures = rest.filter(s => s.picture).slice(0, PICTURES);
  // A small show still keeps two places for the picture round.
  const room = max - 1 - tail.length;
  const shots = Math.min(pictures.length, Math.max(room - middle.length, Math.min(2, room)));

  const item = why => story => ({ story, why: typeof why === 'function' ? why(story) : why });
  const items = [
    item('Just in from the family')(lead),
    ...apart(middle, lead.by).slice(0, room - shots).map(item(s => (close(s).length ? `Because it is ${close(s).map(name).join(' and ')}` : `${name(s.by)} sent it`))),
    ...apart(pictures.slice(0, shots), undefined).map(item('Picture round')),
    ...tail.map(s => item(s.prank ? 'Prank report' : 'Something light to end on')(s)),
  ];
  if (sent.length < 3) items.push(...usual.items.filter(x => !x.story.sent).slice(0, max - items.length));
  const on = new Set(items.map(x => x.story));
  return { items, skipped: [...ranked.filter(s => !on.has(s)).map(story => ({ story, why: `You keep your bulletin to ${me.prefs.length} stories` })), ...usual.skipped.filter(x => !x.story.sent)] };
}
