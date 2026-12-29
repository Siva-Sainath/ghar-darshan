// Videos people recorded themselves. They are too big for the rest of what a device remembers, so they live in its
// own database, by the id of the note they came with.
const NAME = 'ghar-films', STORE = 'films';
const store = mode => new Promise((yes, no) => {
  const ask = indexedDB.open(NAME, 1);
  ask.onupgradeneeded = () => ask.result.createObjectStore(STORE);
  ask.onerror = () => no(ask.error);
  ask.onsuccess = () => yes(ask.result.transaction(STORE, mode).objectStore(STORE));
});
const done = asked => new Promise((yes, no) => { asked.onsuccess = () => yes(asked.result); asked.onerror = () => no(asked.error); });

// Kept as plain bytes, because some browsers in private mode can't keep a Blob. True when it was kept.
export async function keepFilm(id, blob) {
  try { const bytes = await blob.arrayBuffer(); await done((await store('readwrite')).put({ type: blob.type, bytes }, id)); return true; } catch { return false; }
}
export async function filmHere(id) {
  try { const got = await done((await store('readonly')).get(id)); return got ? new Blob([got.bytes], { type: got.type }) : null; } catch { return null; }
}
