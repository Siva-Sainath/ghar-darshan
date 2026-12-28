import { newFor } from '../core/share.js';
import Icon from '../ui/Icon.jsx';

// Eight things. Telling the family is on the dock, and the radio is in the living room or a word away.
const DO = [['tv', 'tv', 'News'], ['everyone', 'phone', 'Call'], ['pictures', 'photo', 'Pictures'], ['paper', 'paper', 'Family newspaper'], ['prank', 'prank', 'Prank'], ['help', 'heart', 'Help each other'], ['spaces', 'people', 'Memory rooms'], ['invite', 'people', 'Bring your family in']];

export default function Rooms({ state, app }) {
  const fresh = newFor(state.pictures, state.viewer, state.seenPics).length;
  return <div className="tiles">{DO.map(([id, icon, name]) => <button type="button" key={id} className="btn tile" onClick={() => app.open(id)}><Icon name={icon} />{name}{id === 'pictures' && fresh > 0 && <em>{fresh} new</em>}</button>)}</div>;
}
