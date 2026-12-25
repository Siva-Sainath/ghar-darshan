import { WALK, ROOM_NAMES } from '../iso/rooms.js';
import { newFor } from '../core/share.js';
import Icon from '../ui/Icon.jsx';

// What you came for first, then the rooms.
const DO = [['tv', 'tv', 'Family news'], ['say', 'mic', 'Tell the family'], ['everyone', 'phone', 'Call someone'], ['picture', 'photo', 'Share a picture'], ['prank', 'prank', 'Play a prank'], ['notes', 'heart', 'Left for you']];
const CHAT = ['chat', 'people', 'Family chat'];
const ALSO = [['radio', 'radio', 'Radio'], ['invite', 'people', 'Bring family in']];

export default function Rooms({ state, app }) {
  const fresh = newFor(state.pictures, state.viewer, state.seenPics).length, left = state.notes.filter(n => n.to === state.viewer && !n.thanked).length;
  const tile = ([id, icon, name]) => <button type="button" key={id} className="btn tile" onClick={() => app.open(id)}><Icon name={icon} />{name}{id === 'notes' && left > 0 && <em>{left}</em>}</button>;
  return (
    <>
      <div className="tiles">{DO.map(tile)}</div>
      {tile(CHAT)}
      <button type="button" className="btn" onClick={() => app.open('pictures')}>Family pictures{fresh ? `, ${fresh} new` : ''}</button>
      <h3>Walk to</h3>
      <div className="choices">{WALK.map(id => <button type="button" key={id} className="btn small" aria-current={app.room === id ? 'page' : undefined} onClick={() => app.go(id)}>{ROOM_NAMES[id]}</button>)}</div>
      <h3>Also here</h3>
      <div className="choices">
        {ALSO.map(([id, icon, name]) => <button type="button" key={id} className="btn small" onClick={() => app.open(id)}><Icon name={icon} size={24} />{name}</button>)}
        <button type="button" className="btn small" onClick={() => app.open('tell')}>Tell one person something</button>
        <button type="button" className="btn small" onClick={() => app.open('miss')}>What do you miss?</button>
      </div>
    </>
  );
}
