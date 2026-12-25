// What each radio station plays. Every item passes the same rules as the TV.
import { tonight, storyFor, messagesOf, nameOf, audienceOf, membersOf, consentOf } from '../state/store.js';
import { airableFor } from '../core/bulletin.js';
import data from '../data/raichand.json';
import reactions from '../data/reactions.json';

const news = state => tonight(state).map(({ story }) => ({
  id: story.id, who: nameOf(story.by), title: story.headline,
  lines: [{ text: story.anchor, role: 'tara', audio: story.audio?.anchor }, story.sidekick && { text: story.sidekick, role: story.show === 'board' || story.show === 'card' ? 'station' : 'bunty', audio: story.audio?.sidekick }].filter(Boolean),
}));

const album = state => airableFor(audienceOf(state), data.tapes, membersOf(state), consentOf(state)).map(t => ({
  id: t.id, who: `the year ${t.year}`, title: t.headline, lines: [{ text: t.anchor, role: 'album', audio: t.audio?.anchor }],
}));

// Things meant for you: what people said back to you, and notes.
export function forYou(state) {
  const mine = messagesOf(state).filter(m => m.by === state.viewer).map(m => storyFor(state, m)).filter(Boolean);
  const answers = reactions.seeded.filter(r => r.by !== state.viewer && mine.some(s => s.id === r.on));
  return [
    ...answers.map(r => ({ id: `${r.on}-${r.by}`, who: nameOf(r.by), title: `${nameOf(r.by)} has something to say`, lines: [{ text: r.text, role: r.by, audio: r.audio }] })),
    ...state.notes.filter(n => n.to === state.viewer).map(n => ({ id: n.id, who: nameOf(n.from), title: `A note from ${nameOf(n.from)}`, lines: [{ text: n.text || 'A voice note is waiting on the screen.', role: 'tara' }] })),
  ];
}

export const STATIONS = {
  today: { label: 'Today', items: news },
  album: { label: 'Family album', items: album },
  you: { label: 'Messages for you', items: forYou },
};
