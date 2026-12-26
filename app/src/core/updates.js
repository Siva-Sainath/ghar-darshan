// Lines, voices and pictures sent to everyone, as they read in Family updates. Pure.
import { canSee } from './share.js';

const clock = at => new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

// `airs(story)` says whether a story may be shown to this viewer. Your own are always listed. Anyone else's waits
// until it has been read, because only then is it known who it is about, and nobody sees news about themselves.
export function sharedUpdates({ pictures = [], read = {}, sent = [] }, viewer, airs) {
  const listed = new Set(sent.map(m => m.id));
  const open = p => {
    if (p.from === viewer) return true;
    const known = read[p.id];
    return canSee(p, viewer) && (known?.kind === 'chat' || Boolean(known?.kind === 'story' && known.story && airs(known.story)));
  };
  return pictures.filter(p => p.to === 'all' && !p.sample && !listed.has(p.id) && open(p))
    .map(p => ({ id: p.id, by: p.from, at: clock(p.at), sentAt: p.at, text: p.words ?? '', photo: p.photo, clip: p.clip, voice: p.clip && p.seconds }));
}
