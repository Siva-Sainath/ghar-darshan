// How each voice is said, for Sarvam's Bulbul: a pace, a little pitch, and how much feeling (temperature). Kept
// small, since big changes stop a voice sounding like itself. Tara talks like someone at home, not a newsreader.
export const STYLE = {
  tara: { pace: 1.0, temperature: .75 },
  bunty: { pace: 1.08, temperature: .85 },
  station: { pace: .95, temperature: .55 },
  album: { pace: .9, pitch: -.05, temperature: .65 },
  dadi: { pace: .88, temperature: .7 },
  yash: { pace: .92, temperature: .7 },
  krish: { pace: 1.04, temperature: .85 },
  poo: { pace: 1.04, temperature: .85 },
};
const FAMILY = { pace: 1.0, temperature: .8 };

// Only the object's own keys, so a role such as "constructor" never picks something odd.
export const styleFor = role => (typeof role === 'string' && Object.hasOwn(STYLE, role) ? STYLE[role] : FAMILY);
