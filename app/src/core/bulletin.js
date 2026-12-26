// From every story the family has, to what goes on one person's TV.
import { feedFor } from './feed.js';
import { TOPICS } from './topics.js';

// Who has to say yes to big news: the people it is about. If the sender named others, they are the ones.
export function concerned(story) {
  const others = story.people.filter(p => p !== story.by);
  return story.by === 'desk' || !others.length ? story.people : others;
}
export const hasYes = (story, state) => !story.sensitive || concerned(story).every(p => state.yes?.[story.id]?.includes(p));

// Why a story may not be on anyone's TV. null means it may.
export function blocked(story, members, state = {}) {
  if (state.off?.includes(story.id)) return 'kept off';
  if (story.unsure?.length) return 'unsure who is meant';
  if (!hasYes(story, state)) return 'waiting for a yes';
  if (story.people.some(id => members.find(m => m.id === id)?.prefs.neverAbout.some(t => story.topics.includes(t)))) return 'a boundary';
  return null;
}

// The only test a screen, a paper or a speaker may use. `audience` is everyone watching or listening.
export function mayAir(story, audience, members, state) {
  return !blocked(story, members, state) && audience.every(id => feedFor(id, [story]).length === 1);
}
export const airableFor = (audience, stories, members, state) => stories.filter(s => mayAir(s, audience, members, state));

// Big news that waits for a yes, and quiet news, never leave the house, on any sheet, picture or video.
export const mayLeave = story => Boolean(story) && !story.sensitive && story.show !== 'tender';

function interest(story, member) {
  const topics = story.topics.filter(t => member.prefs.cares.includes(t));
  const close = story.people.filter(p => member.prefs.close.includes(p));
  return { score: topics.length + close.length * 2, topics, close };
}

// audience[0] is the person whose taste decides the order. Stories about anyone in the room never appear,
// not even in the list of what was left out.
export function bulletinFor(audience, stories, members, state = {}) {
  const me = members.find(m => m.id === audience[0]);
  const name = id => members.find(m => m.id === id)?.name ?? id;
  const scored = airableFor(audience, stories, members, state).map((story, order) => ({ story, order, ...interest(story, me) }));
  const wanted = scored.filter(x => x.score > 0)
    .sort((a, b) => (a.story.show === 'tender') - (b.story.show === 'tender') || b.score - a.score || a.order - b.order);
  // Three recorded stories open the evening, so the first voices never wait on the server or spend anything.
  // Two newer ones follow, then the rest.
  const taped = wanted.filter(x => x.story.audio?.anchor), fresh = wanted.filter(x => !x.story.audio?.anchor);
  wanted.splice(0, wanted.length, ...taped.slice(0, 3), ...fresh.slice(0, 2), ...taped.slice(3), ...fresh.slice(2));
  const items = wanted.slice(0, me.prefs.length).map(x => ({
    story: x.story,
    why: x.close.length ? `Because it is ${x.close.map(name).join(' and ')}` : `Because you care about ${x.topics.map(t => TOPICS[t].toLowerCase()).join(' and ')}`,
  }));
  const skipped = [
    ...wanted.slice(me.prefs.length).map(x => ({ story: x.story, why: `You keep your bulletin to ${me.prefs.length} stories` })),
    ...scored.filter(x => !x.score).map(x => ({ story: x.story, why: 'Not something you follow' })),
  ];
  return { items, skipped };
}

// An old family tape that goes with a story: same person, and allowed for this audience.
export function relatedTape(story, tapes, audience, members, state, used = []) {
  return airableFor(audience, tapes, members, state).find(t => !used.includes(t.id) && t.people.some(p => story.people.includes(p))) ?? null;
}

export function inQuietHours(member, date = new Date()) {
  const [from, to] = member.prefs.quiet, now = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return from <= to ? now >= from && now < to : now >= from || now < to;
}
