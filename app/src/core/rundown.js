// The only owner of what is in the big show and in what order. Privacy is mayAir's, never its own. Pure.
import { mayAir } from './bulletin.js';

// A part or a line of the script, seen as a story, so the usual rule can judge it.
const about = (id, people) => ({ id: `special-${id}`, by: 'desk', people, topics: [] });

// A yes the script carries, for a sample story that is told with it.
const withYes = (part, state) => (part.yes
  ? { ...state, yes: { ...state.yes, [part.story]: [...(state.yes?.[part.story] ?? []), ...part.yes] } }
  : state);

// One part as this audience may see it, or null when nothing of it is left.
function versionOf({ instead, ...part }, { audience, members, state, stories }) {
  const may = people => mayAir(about(part.id, people), audience, members, state);
  const story = part.story ? stories.find(s => s.id === part.story) : null;
  if (part.story && (!story || !mayAir(story, audience, members, withYes(part, state)))) return null;
  if (!may(part.people)) return null;
  // `n` is the line's place in the script, which stays the same whoever is watching.
  const beats = part.beats.map((b, n) => ({ ...b, n, people: b.people ?? part.people })).filter(b => may(b.people));
  // An opening line has nothing to open when everything after it was dropped.
  return beats.some(b => !b.intro) ? { ...part, story, beats } : null;
}

// Real news from the family goes in after the teases, ahead of the samples.
function withSent(parts, sent, { audience, members, state }) {
  const theirs = sent.filter(s => mayAir(s, audience, members, state))
    .map(story => ({ id: story.id, kind: 'story', sent: true, show: story.show, people: story.people, story, beats: [] }));
  const after = parts.findLastIndex(p => p.kind === 'cold' || p.kind === 'teases') + 1;
  return [...parts.slice(0, after), ...theirs, ...parts.slice(after)];
}

// `heldBack` says a part of the script was kept from this audience because it is about one of them.
export function rundownFor(special, { audience, members, state = {}, sent = [], stories = [] }) {
  const see = { audience, members, state, stories };
  const told = new Set(sent.map(s => s.id)), parts = [];
  // Whoever has told something today is not asked again. The others still are.
  const spoken = sent.some(s => s.by === audience[0]);
  let heldBack = false;
  for (const part of special.parts) {
    if (told.has(part.story) || (part.kind === 'turn' && spoken)) continue;
    let version = null;
    if (!part.instead) version = versionOf(part, see);
    else {
      version = versionOf(part.instead, see);
      // The kicker stands in only for those the hidden part is about, and only when somebody else can see it.
      const theirs = audience.some(id => part.instead.people.includes(id));
      if (!version && theirs && members.some(m => versionOf(part.instead, { ...see, audience: [m.id] }))) {
        version = versionOf(part, see);
        heldBack ||= Boolean(version);
      }
    }
    if (version) parts.push(version);
  }
  return { parts: withSent(parts, sent, see), heldBack };
}
