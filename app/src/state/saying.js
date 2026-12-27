// A line on its way, for "Tell family" and for your turn in the big show alike: kept while it is unsent, so it is
// not lost, and then sent down the road that was chosen.
import { get, familyNow, addNote, sharePicture, membersOf, nameOf } from './store.js';
import { checkPicture } from '../core/share.js';
import { outgoing } from '../core/audience.js';

// What you kept to yourself. It has its own place on this phone, apart from everything the family shares.
const keptKey = () => `ghar-kept-v1:${familyNow().key}:${get().viewer}`;
export const readKept = () => { try { return JSON.parse(localStorage.getItem(keptKey())) ?? []; } catch { return []; } };
export const writeKept = items => { try { localStorage.setItem(keptKey(), JSON.stringify(items.slice(0, 10))); return true; } catch { return false; } };

// Not sent yet: { words, how, clip, seconds, wrote, photo }. It lasts as long as this tab, through a reload, and only
// the one who said it gets it back, whoever's seat they are looking from.
const draftKey = () => `ghar-draft-v1:${familyNow().key}:${get().seat ?? get().viewer}`;
const held = new Map();
export function readDraft() {
  const key = draftKey();
  if (held.has(key)) return held.get(key);
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}
export function saveDraft(draft) {
  const key = draftKey(), worth = draft?.words || draft?.clip || draft?.photo ? draft : null;
  held.set(key, worth);
  try { worth ? sessionStorage.setItem(key, JSON.stringify(worth)) : sessionStorage.removeItem(key); } catch { /* it lasts until a reload */ }
}

const list = n => (n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`);

// Nothing goes anywhere without a choice. Answers { ok, way } and what the thank-you needs, or { ok: false, why }.
export function sendLine({ draft, mode, person, photo, own, asked }) {
  const way = outgoing({ ...draft, mode, person, photo, own, asked });
  if (!way) return { ok: false };
  if (way.path === 'keep') {
    const items = [{ id: Date.now().toString(36), at: Date.now(), ...way.thing }, ...readKept()];
    return { ok: true, way, items: items.slice(0, 10), kept: writeKept(items) };
  }
  let sent;
  if (way.path === 'note') {
    const check = checkPicture({ from: get().viewer, to: way.thing.to, words: way.thing.text, people: membersOf(get()) });
    sent = check.ok ? { ok: true, kept: addNote(way.thing) } : check;
  } else sent = sharePicture({ ...way.thing });
  if (sent.ok) return { ...sent, way };
  return { ok: false, why: sent.about ? `That’s big news about ${list(sent.about.map(nameOf))}. They should be the one to tell it. You can still send it to one person.` : sent.why };
}
