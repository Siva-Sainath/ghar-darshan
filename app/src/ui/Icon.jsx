import { iconUrl } from '../art/icons.js';

export default function Icon({ name, size = 32 }) {
  return <img className="icon" src={iconUrl(name)} alt="" width={size} height={size} />;
}
