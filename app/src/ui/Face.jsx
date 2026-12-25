import { portrait } from '../art/people.js';

const cache = new Map();
export default function Face({ id, size = 80 }) {
  if (!cache.has(id)) cache.set(id, portrait(id).toDataURL());
  return <img className="face" src={cache.get(id)} alt="" width={size} height={size} />;
}
