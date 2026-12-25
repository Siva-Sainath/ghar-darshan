import { WALK, ROOM_NAMES } from '../iso/rooms.js';
import { newFor } from '../core/share.js';
import Icon from '../ui/Icon.jsx';

const ALSO = [['tv', 'tv', 'Family news'], ['everyone', 'phone', 'Call family'], ['say', 'mic', 'Say something'], ['notes', 'heart', 'Left for you'], ['radio', 'radio', 'Radio'], ['invite', 'people', 'Bring family in']];

export default function Rooms({ state, app }) {
  const fresh = newFor(state.pictures, state.viewer, state.seenPics).length;
  return (
    <>
      <div className="duo">
        <button type="button" className="btn primary big" onClick={() => app.open('picture')}><Icon name="photo" />Share a picture</button>
        <button type="button" className="btn primary big" onClick={() => app.open('prank')}><Icon name="next" />Play a prank</button>
      </div>
      <button type="button" className="btn" onClick={() => app.open('pictures')}>Family pictures{fresh ? `, ${fresh} new` : ''}</button>
      <h3>Go to</h3>
      <div className="duo">{WALK.map(id => <button type="button" key={id} className="btn" aria-current={app.room === id ? 'page' : undefined} onClick={() => app.go(id)}>{ROOM_NAMES[id]}</button>)}</div>
      <h3>Also here</h3>
      <div className="duo">{ALSO.map(([id, icon, name]) => <button type="button" key={id} className="btn" onClick={() => app.open(id)}><Icon name={icon} size={24} />{name}</button>)}</div>
      <div className="choices">
        <button type="button" className="btn small" onClick={() => app.open('tell')}>Tell one person something</button>
        <button type="button" className="btn small" onClick={() => app.open('miss')}>What do you miss?</button>
      </div>
    </>
  );
}
