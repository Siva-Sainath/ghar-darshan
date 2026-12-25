import { ROOM_NAMES } from '../iso/rooms.js';
import Icon from '../ui/Icon.jsx';

const ALSO = [['tv', 'tv', 'Family TV'], ['everyone', 'phone', 'Call family'], ['chat', 'chat', 'Family chat'], ['radio', 'radio', 'Radio'], ['notes', 'voice', 'Left for you']];

export default function Rooms({ app }) {
  return (
    <>
      <div className="people">
        <button type="button" className="btn primary big" onClick={() => app.open('tell')}>Tell them something</button>
        <button type="button" className="btn primary big" onClick={() => app.open('miss')}>What do you miss?</button>
        {Object.entries(ROOM_NAMES).map(([id, name]) => <button type="button" key={id} className="btn big" aria-current={app.room === id ? 'page' : undefined} onClick={() => app.go(id)}>{id === 'pets' ? 'Moti’s courtyard' : name}</button>)}
      </div>
      <div className="choices">{ALSO.map(([id, icon, name]) => <button type="button" key={id} className="btn" onClick={() => app.open(id)}><Icon name={icon} size={24} />{name}</button>)}</div>
    </>
  );
}
