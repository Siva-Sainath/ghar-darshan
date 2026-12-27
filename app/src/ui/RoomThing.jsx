import Icon from './Icon.jsx';

// Every room has one thing it is for, said on a button, so nobody has to guess what to tap.
const THINGS = {
  chai: ['chai', 'Who’s free to talk?', 'everyone'],
  kitchen: ['ladle', 'Cook something together', 'cook'],
  archive: ['photo', 'Family pictures', 'pictures'],
  pets: ['heart', 'Spend time with Moti', 'moti'],
  bedroom: ['heart', 'Notes left for you', 'notes'],
};

export default function RoomThing({ room, state, open }) {
  const thing = THINGS[room];
  if (!thing) return null;
  const [icon, words, card] = thing, unread = card === 'notes' ? state.notes.filter(n => n.to === state.viewer && !n.thanked).length : 0;
  return (
    <div className="room-thing">
      <button type="button" className="btn primary" onClick={() => open(card)}><Icon name={icon} size={20} />{words}{unread > 0 && ` (${unread})`}</button>
    </div>
  );
}
