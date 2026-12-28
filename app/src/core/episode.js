// Tonight's running order, made from what the family sent in. Samples only fill a thin evening.
import { airableFor, bulletinFor, mayAir } from './bulletin.js';
import { sundayShow, WEEK } from './sunday.js';

export const FRESH = 36 * 3600_000;
const MOST = 7, PICTURES = 4, SHORT = 3;
// The language each sample family's eldest hears the news in, unless they have chosen one.
const ELDER_TONGUE = { raichand: 'hi', saraf: 'hi', menon: 'ml', agarwal: 'hi', sandhu: 'pa' };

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

// The day on this device's own calendar, as a number. It decides whose turn it is to lead.
const dayOf = now => { const d = new Date(now); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400_000); };

// An evening with nothing new sent in is about a minute long: three stories, three programmes, three people.
// The senders take turns to lead, a day each. A story in parts keeps its second place. The very first evening on
// a device (`state.first`) leads with the story marked `hook`, where this person may see it.
function shortEvening(audience, stories, members, state, now) {
  const me = members.find(m => m.id === audience[0]), max = Math.min(SHORT, me.prefs.length);
  const whole = members.map(m => (m === me ? { ...m, prefs: { ...m.prefs, length: Infinity } } : m));
  const ranked = bulletinFor(audience, stories.filter(s => !s.series), whole, state);
  // Recorded stories come first while there are enough of them, so the voices start at once and spend nothing.
  const all = [...ranked.items, ...ranked.skipped.map(x => ({ story: x.story, why: 'Something from home' }))], taped = x => Boolean(x.story.audio?.anchor);
  const recorded = all.filter(taped).length >= max, first = list => (recorded ? [...list.filter(taped), ...list.filter(x => !taped(x))] : list);
  const wanted = recorded ? ranked.items.filter(taped) : ranked.items, pool = first(all);
  const opening = state.first && pool.some(x => x.story.hook);
  // A story in parts that `rests` is told once through and then waits as many evenings, so its teller's other news gets
  // a turn. Such an evening may end on something tender, which never leads.
  const resting = s => s.rests && !opening && Math.floor(Math.floor(now / 86400_000) / s.series.of) % 2 === 1;
  const series = airableFor(audience, stories, members, state).find(s => s.series && !resting(s) && s.series.part === partTonight(s.series, now) && (!recorded || s.audio?.anchor));
  const part = series && { story: series, why: `Part ${series.series.part} of ${series.series.title}` };
  const fits = (x, chosen) => chosen.every(c => c.story.by !== x.story.by && c.story.show !== x.story.show);

  const chosen = part ? [part] : [];
  const could = wanted.filter(x => x.story.show !== 'tender' && x.story.by !== 'desk' && fits(x, chosen));
  const senders = members.map(m => m.id).filter(id => could.some(x => x.story.by === id));
  const hook = state.first && pool.find(x => x.story.hook && fits(x, chosen));
  if (hook) chosen.unshift(hook);
  else if (senders.length) {
    const day = dayOf(now), theirs = could.filter(x => x.story.by === senders[day % senders.length]);
    chosen.unshift(theirs[Math.floor(day / senders.length) % theirs.length]);
  }
  const tender = wanted.filter(x => x.story.show === 'tender' && x.story.by !== 'desk' && fits(x, chosen));
  const last = !part && !hook && tender.length && chosen.length ? tender[dayOf(now) % tender.length] : null;
  // The places in between go round too, so the same story does not fill every evening.
  while (chosen.length < max - (last ? 1 : 0)) {
    const free = pool.filter(x => x !== last && fits(x, last ? [...chosen, last] : chosen)), good = free.filter(x => x.story.show !== 'tender' && x.story.by !== 'desk' && (!recorded || taped(x)));
    const from = good.length ? good : free.slice(0, 1);
    if (!from.length) break;
    chosen.push(from[opening ? 0 : dayOf(now) % from.length]);
  }
  if (last) chosen.push(last);

  const items = chosen.slice(0, max).map(x => ({ ...x, short: true })), on = new Set(items.map(x => x.story));
  return { items, skipped: pool.filter(x => !on.has(x.story)).map(({ story }) => ({ story, why: 'Saved for another evening' })) };
}

// Who can hear the visitor's own story again in their own language: the eldest who is allowed to.
export function hearAs(story, { family, members, viewer, prefs, consent }) {
  const elder = members.find(m => family.elders.includes(m.id) && mayAir(story, [m.id], members, consent));
  const tongue = elder && (prefs[elder.id]?.tongue ?? ELDER_TONGUE[family.id]);
  if (!tongue || tongue === 'en' || (viewer === elder.id && prefs[viewer]?.tongue === tongue)) return null;
  return { id: elder.id, name: elder.name, tongue };
}

export function episodeFor(audience, stories, members, state = {}, now = Date.now()) {
  const all = airableFor(audience, stories, members, state).filter(s => s.sent);
  if (!all.length) return shortEvening(audience, stories, members, state, now);
  const usual = withSeries(audience, stories, members, state, now);
  const newest = Math.max(...all.map(s => s.at ?? 0));
  // On Sunday evening the family show looks back over the whole week, and runs two stories longer.
  const sunday = sundayShow(now).live;
  const sent = all.filter(s => newest - (s.at ?? 0) < (sunday ? WEEK : FRESH));
  const me = members.find(m => m.id === audience[0]), name = id => members.find(m => m.id === id)?.name ?? id;
  const max = Math.min(MOST + (sunday ? 2 : 0), me.prefs.length + (sunday ? 2 : 0));
  const close = s => s.people.filter(p => me.prefs.close.includes(p));
  const strength = s => close(s).length * 2 + s.topics.filter(t => me.prefs.cares.includes(t)).length + (s.clip ? 2 : 0) + (s.photo ? 1 : 0);
  const ranked = [...sent].sort((a, b) => strength(b) - strength(a) || (b.at ?? 0) - (a.at ?? 0));
  const news = ranked.filter(s => !s.picture && !s.prank);
  const lead = news.find(s => s.show !== 'tender') ?? news[0] ?? ranked[0];
  const rest = ranked.filter(s => s !== lead);
  const prank = rest.find(s => s.prank);
  const light = rest.findLast(s => !s.prank && !s.picture && s.show !== 'tender' && s.topics.some(t => t === 'funny' || t === 'food'));
  const tail = [prank, light].filter(Boolean).slice(0, max - 1);
  // Thank-yous and birthday wishes are read out together, just before the end.
  const shouts = rest.filter(s => s.show === 'shoutout' && !s.picture && !s.prank && s !== light);
  const middle = rest.filter(s => !s.picture && !s.prank && s !== light && !shouts.includes(s));
  const pictures = rest.filter(s => s.picture).slice(0, PICTURES);
  // A small show still keeps two places for the picture round.
  const shoutsIn = Math.max(0, Math.min(shouts.length, 2, max - 1 - tail.length));
  const room = Math.max(0, max - 1 - tail.length - shoutsIn);
  const shots = Math.min(pictures.length, Math.max(room - middle.length, Math.min(2, room)));

  const item = why => story => ({ story, why: typeof why === 'function' ? why(story) : why });
  const items = [
    item(sunday ? 'This week at home' : 'Just in from the family')(lead),
    ...apart(middle, lead.by).slice(0, room - shots).map(item(s => (close(s).length ? `Because it is ${close(s).map(name).join(' and ')}` : `${name(s.by)} sent it`))),
    ...apart(pictures.slice(0, shots), undefined).map(item('Picture round')),
    ...shouts.slice(0, shoutsIn).map(item(s => `A shout-out from ${name(s.by)}`)),
    ...tail.map(s => item(s.prank ? 'Prank report' : 'Something light to end on')(s)),
  ];
  if (sent.length < 3) items.push(...usual.items.filter(x => !x.story.sent).slice(0, max - items.length));
  const on = new Set(items.map(x => x.story));
  return { sunday, items, skipped: [...ranked.filter(s => !on.has(s)).map(story => ({ story, why: `You keep your bulletin to ${me.prefs.length} stories` })), ...usual.skipped.filter(x => !x.story.sent)] };
}
