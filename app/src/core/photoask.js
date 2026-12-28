// "Photos that talk back": a question asked on a photo, and the answer, stay on that photo as a little conversation
// between the two people. Nobody else sees it. Pure.
export const isPhotoTalk = (n, id) => n.room === 'archive' && n.about === id && (n.clip || n.text);

export const talkOn = (notes, id, viewer) => notes.filter(n => isPhotoTalk(n, id) && (n.from === viewer || n.to === viewer)).sort((a, b) => a.at - b.at);

// Questions put to me on this photo that I have not answered yet.
export const waitingFor = (notes, id, viewer) => {
  const talk = talkOn(notes, id, viewer);
  return talk.filter(q => q.ask && q.to === viewer && !talk.some(a => !a.ask && a.from === viewer && a.to === q.from && a.at > q.at));
};

// Who the photo belongs to: who hung it, else whoever the page says to ask, never yourself.
export function ownerOf(m, people, viewer) {
  if (m.door && m.from && m.from !== viewer) return m.from;
  const named = m.ask && people.find(p => (m.people ?? []).includes(p.id) && p.id !== viewer && m.ask.includes(p.name));
  return named?.id ?? null;
}
