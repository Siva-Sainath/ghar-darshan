import { portrait, LOOK } from '../art/people.js';
import { familyNow, nameOf } from '../state/store.js';

const cache = new Map();
export default function Face({ id, size = 80 }) {
  const sprite = familyNow().sprites[id] ?? id;
  // Someone whose picture is not drawn yet shows as their first letter.
  if (!LOOK[sprite]) return <span className="face letter" aria-hidden="true" style={{ width: size, height: size, fontSize: size / 2 }}>{nameOf(id)[0]}</span>;
  if (!cache.has(sprite)) cache.set(sprite, portrait(sprite).toDataURL());
  return <img className="face" src={cache.get(sprite)} alt="" width={size} height={size} />;
}
