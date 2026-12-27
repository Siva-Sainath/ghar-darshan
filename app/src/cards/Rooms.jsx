import { newFor } from '../core/share.js';
import Icon from '../ui/Icon.jsx';

// Eight things. Everything else is in the room it belongs to, and in Settings.
const DO = [['tv', 'tv', 'News'], ['say', 'mic', 'Tell family'], ['everyone', 'phone', 'Call'], ['pictures', 'photo', 'Pictures'], ['radio', 'radio', 'Radio'], ['prank', 'prank', 'Prank'], ['invite', 'people', 'Bring your family in'], ['paper', 'paper', 'Family newspaper']];

export default function Rooms({ state, app }) {
  const fresh = newFor(state.pictures, state.viewer, state.seenPics).length;
  return <div className="tiles">{DO.map(([id, icon, name]) => <button type="button" key={id} className="btn tile" onClick={() => app.open(id)}><Icon name={icon} />{name}{id === 'pictures' && fresh > 0 && <em>{fresh} new</em>}</button>)}</div>;
}
