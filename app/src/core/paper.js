// The family's morning paper: last night's news laid out for one reader. Pure, and it writes no new facts:
// every word on the page is a story's own, or a count of things that happened.
import { airableFor, mayLeave } from './bulletin.js';
import { episodeFor, partTonight } from './episode.js';

const SECONDS = 3, CALLS = 3, PRANKS = 2;

// "Anjali, Rohan and Dadi"
export const listed = names => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '');

// What is asked before the page is sent on: whoever the news is about must not be one of those who get it.
export const beforeSending = names => (names.length ? `There is news about ${listed(names)} in here. Send it to anyone but ${names.length > 1 ? 'them' : names[0]}?` : '');

// Who a story's question is about. "Ask him the dog's name", sent in by his aunt, means a call to him.
function toCall(story, viewer, tree) {
  const sex = /\b(her|she)\b/i.test(story.ask) ? 'f' : /\b(him|his|he)\b/i.test(story.ask) ? 'm' : null;
  const people = [story.by, ...story.people].filter(id => id !== 'desk' && id !== viewer);
  if (!sex) return people[0];
  // Where the family tree says nothing, the sender stands.
  return people.find(id => tree[id]?.sex === sex) ?? (tree[story.by]?.sex ? undefined : people[0]);
}

// `answers` are the family's answers to stories, as { storyId, kind, from }. `tree` says who is a he or a she.
export function paperFor(viewer, stories, members, state = {}, { answers = [], tree = {}, now = Date.now() } = {}) {
  // A printed page is out of anyone's hands, so only what may leave the house is on it, even for its own reader.
  const may = airableFor([viewer], stories, members, state).filter(s => mayLeave(s) && (!s.series || s.series.part === partTonight(s.series, now)));
  // Last night's running order first, then whatever else came in.
  const tonight = episodeFor([viewer], stories, members, state, now).items.map(x => x.story).filter(s => may.includes(s));
  const all = [...new Set([...tonight, ...may])];
  const pranks = all.filter(s => s.prank), news = all.filter(s => !s.prank);
  // A day of nothing but pranks still makes a paper.
  const pool = news.length ? news : pranks;

  // The outfits column needs a second story to sit beside.
  const outfits = pool.length > 1 ? pool.find(s => s.show === 'style') ?? null : null;
  const rest = pool.filter(s => s !== outfits);
  // A story still being told is what everyone wants to read first.
  const lead = rest.find(s => s.series && s.photo) ?? rest.find(s => s.photo) ?? rest.find(s => s.filePhoto) ?? rest[0] ?? null;
  const seconds = rest.filter(s => s !== lead).slice(0, SECONDS);
  const printed = [lead, ...seconds, outfits].filter(Boolean);
  const found = news.length ? pranks.slice(0, PRANKS) : [];

  // One call for each person, with the question their own story suggests.
  const calls = [];
  for (const story of printed) {
    const who = story.ask ? toCall(story, viewer, tree) : null;
    if (who && calls.length < CALLS && !calls.some(c => c.who === who)) calls.push({ who, story });
  }
  const laddoos = new Set(answers.filter(a => a.kind === 'proud' && all.some(s => s.id === a.storyId)).map(a => `${a.storyId}|${a.from}`)).size;
  const more = all.length - printed.length - found.length;
  // By name only: everyone this page must not be handed to.
  const about = [...new Set([...printed, ...found].flatMap(s => [s.by, ...s.people]))].filter(id => id !== 'desk' && id !== viewer);
  return { lead, seconds, outfits, calls, laddoos, pranks: found, more, about };
}
