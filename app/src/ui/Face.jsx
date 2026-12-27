import { portrait, LOOK } from '../art/people.js';
import { familyNow, nameOf, get } from '../state/store.js';
import { lookId } from './looks.js';

const cache = new Map();
// `family` is for a face from a family this device has not moved into yet.
export default function Face({ id, size = 80, family }) {
  const sprite = family ? family.sprites[id] ?? id : lookId(familyNow().sprites[id] ?? id, get().look[id]);
  // Someone whose picture is not drawn yet shows as their first letter.
  if (!LOOK[sprite]) return <span className="face letter" aria-hidden="true" style={{ width: size, height: size, fontSize: size / 2 }}>{(family?.people.find(p => p.id === id)?.name ?? nameOf(id))[0]}</span>;
  if (!cache.has(sprite)) cache.set(sprite, portrait(sprite).toDataURL());
  return <img className="face" src={cache.get(sprite)} alt="" width={size} height={size} />;
}
