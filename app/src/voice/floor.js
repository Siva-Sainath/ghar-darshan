// Who has the floor: somebody recording, dictating, or listening to a family voice. While anybody has it, what arrives
// from the family waits, and nothing of the app's own rings.

export function createFloor() {
  const holders = new Set(), listeners = new Set();
  const tell = () => listeners.forEach(f => f());
  return {
    // Answers the way to give it back, which does nothing the second time.
    take() {
      const held = {};
      holders.add(held);
      tell();
      return () => { if (holders.delete(held)) tell(); };
    },
    taken: () => holders.size > 0,
    on: f => (listeners.add(f), () => listeners.delete(f)),
  };
}
export const floor = createFloor();

// Every recording with a play button on the page: whoever presses it is listening until it stops.
const STOPPED = ['pause', 'ended', 'emptied', 'error'];
export function watchPlayers(doc, on = floor) {
  const playing = new WeakSet();
  doc.addEventListener('play', ({ target }) => {
    if (target.tagName !== 'AUDIO' || playing.has(target)) return;
    playing.add(target);
    const done = on.take();
    // A player taken off the page is paused by the browser, and says so here too.
    const stop = () => { STOPPED.forEach(n => target.removeEventListener(n, stop)); playing.delete(target); done(); };
    STOPPED.forEach(n => target.addEventListener(n, stop));
  }, true);
}
