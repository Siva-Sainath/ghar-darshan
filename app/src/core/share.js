// Pictures people share and pranks they play. Pure rules: who may see what, and what may be sent.
import { peopleIn, needsYes } from './feed.js';
import { refusalFor, REFUSAL } from './safety.js';

export const KEEP_PICTURES = 24;
// { ok, hide, why }: `hide` are the people a picture for everyone is about; they never see news about themselves.
export function checkPicture({ from, to, words = '', people }) {
  const no = refusalFor(words);
  if (no) return { ok: false, why: REFUSAL[no] };
  const about = peopleIn(words, people, from).filter(id => id !== from);
  if (to === 'all' && about.length && needsYes(words)) return { ok: false, about, why: 'needs-yes' };
  return { ok: true, hide: to === 'all' ? about : [] };
}
export const canSee = (p, viewer) => p.from === viewer || p.to === viewer || (p.to === 'all' && !p.hide?.includes(viewer));
export const picturesFor = (pictures, viewer, about) => pictures.filter(p => canSee(p, viewer) && (!about || p.about === about)).sort((a, b) => b.at - a.at);
export const newFor = (pictures, viewer, seen = []) => picturesFor(pictures, viewer).filter(p => p.from !== viewer && !seen.includes(p.id));

// Every prank is about the room, never the person, and one tap undoes it. `room` is where it waits; none means wherever they are.
export const PRANKS = {
  lizard: { name: 'Rubber lizard', does: 'It crawls across the kitchen wall.', room: 'kitchen', reveal: 'It’s rubber. You can breathe now.' },
  names: { name: 'Swap the name tags', does: 'Everyone in the room gets their name.', reveal: 'No, they are not all you.' },
  upside: { name: 'Turn the room over', does: 'The whole room hangs from the ceiling.', reveal: 'The floor is the floor again.' },
  boxes: { name: 'A box in a box', does: 'A gift. Then a smaller gift. Then a smaller one.', reveal: 'All that ribbon, and this was inside.' },
  motis: { name: 'Too many Motis', does: 'Nine of him run through the room.', reveal: 'There is only one Moti. Thankfully.' },
};
export function makePrank({ id, from, to, kind, words = '', at, noPranks = [] }) {
  if (!PRANKS[kind] || !from || !to || from === to || noPranks.includes(to) || refusalFor(words)) return null;
  return { id, from, to, kind, words: words.trim().slice(0, 140), at, found: null, laughed: false, told: false };
}
export const waitingPrank = (pranks, viewer, room, noPranks = []) => (noPranks.includes(viewer) ? null : pranks.find(p => p.to === viewer && !p.found && (PRANKS[p.kind].room ?? room) === room) ?? null);
export const prankNews = (pranks, viewer) => pranks.find(p => p.from === viewer && p.found && !p.told) ?? null;
