// The secrets hidden in the sample family's house, and the pranks its cousins play one after another. Pure.
import eggs from '../data/eggs.json' with { type: 'json' };

// The news rule holds here too: a secret about somebody is never shown to them.
const mine = (list, family, viewer) => (family === 'raichand' ? list.filter(e => !e.about.includes(viewer)) : []);
export const secretsFor = (family, viewer) => mine([...eggs.words, ...eggs.taps], family, viewer);

// Only the magic word on its own counts, so "I made kheer" is still news.
const plain = text => text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{M}]+/gu, ' ').trim();
export function wordSecret(text, family, viewer) {
  const said = plain(text);
  return mine(eggs.words, family, viewer).find(e => e.say.some(w => plain(w) === said)) ?? null;
}
export const tapSecret = (spot, family, viewer) => mine(eggs.taps, family, viewer).find(e => e.spot === spot) ?? null;
export const foundCount = (found, family, viewer) => secretsFor(family, viewer).filter(e => found.includes(e.id)).length;

const CHAIN = [
  ['poo', 'motis', 'Gotcha! Now you play one.'],
  ['rohan', 'powercut', 'It was me at the switchboard.'],
  ['anjali', 'monkey', 'Sorry. He followed me home.'],
  ['krish', 'rishta', 'I practised the doorbell all day.'],
  ['nandini', 'chappal', 'That is for not calling.'],
];
// The next cousin's turn, once the last one has been found out. null while one is still waiting.
export function nextPrank(viewer, pranks) {
  for (const [i, [from, kind, words]] of CHAIN.entries()) {
    if (from === viewer) continue;
    const id = i ? `hello-${viewer}-${i}` : `hello-${viewer}`, had = pranks.find(p => p.id === id);
    if (!had) return { id, from, to: viewer, kind, words };
    if (!had.found) return null;
  }
  return null;
}
