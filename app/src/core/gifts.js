// Things you do for someone: a wrapped gift, something hidden, or a little support.
// Pure. Only the person it is for may open it; everyone else sees a wrapped parcel with their name on it.
export const GIFTS = { mithai: 'Box of mithai', flowers: 'Flowers', chai: 'Cup of chai', shawl: 'Warm shawl', kite: 'A kite', letter: 'A letter' };
export const SUPPORT = { hug: 'A hug', proud: 'So proud of you', clap: 'A clap', love: 'Love', chai: 'A cup of chai' };
export const HIDING = { cushion: 'Behind a cushion', dabba: 'In the steel dabba', tulsi: 'Under the tulsi' };

export function makeGift({ id, from, to, mode = 'gift', kind, words = '', voice = null, place = null, at }) {
  const kinds = mode === 'support' ? SUPPORT : GIFTS;
  if (!from || !to || from === to || !kinds[kind]) return null;
  if (mode === 'hide' && !HIDING[place]) return null;
  return { id, from, to, mode, kind, words: words.slice(0, 200), voice, place: mode === 'hide' ? place : null, at, opened: false, thanked: false };
}
export const canOpen = (gift, viewer) => gift.to === viewer;
export const open = (gift, viewer) => (canOpen(gift, viewer) ? { ...gift, opened: true } : gift);
// What this viewer may know about a gift. A parcel shows only who it is for.
export function seenBy(gift, viewer) {
  if (viewer === gift.from || (viewer === gift.to && gift.opened)) return gift;
  return { id: gift.id, to: gift.to, mode: gift.mode, place: viewer === gift.to ? gift.place : null, opened: gift.opened, wrapped: true };
}
export const waitingFor = (gifts, viewer) => gifts.filter(g => g.to === viewer && !g.opened);
