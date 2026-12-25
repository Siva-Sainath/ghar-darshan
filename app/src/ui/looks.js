// Your own sprite in another colour of clothes. The variant is added beside the original; the original is not changed.
import { LOOK } from '../art/people.js';

export const COLOURS = {
  blue: { main: '#3f6fb0', trim: '#cfe0f2' }, maroon: { main: '#8e2f4c', trim: '#f0c25a' },
  green: { main: '#3f7d4f', trim: '#f0e0bc' }, mustard: { main: '#d99a2b', trim: '#7a3b2a' },
};
// `look` is a colour for your own sprite, another avatar, or both: 'blue', 'zoya', 'zoya~blue'.
export function lookId(own, look) {
  const [as, tint] = (look ?? '').split('~'), sprite = LOOK[as] ? as : own, colour = LOOK[as] ? tint : as;
  if (!COLOURS[colour] || !LOOK[sprite]) return sprite;
  const id = `${sprite}~${colour}`;
  LOOK[id] ??= { ...LOOK[sprite], ...COLOURS[colour] };
  return id;
}
