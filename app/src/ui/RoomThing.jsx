import Icon from './Icon.jsx';
import { familyNow } from '../state/store.js';
import { allMemories } from '../core/memories.js';
import { onThisDay } from '../core/onthisday.js';

// Every room has one thing it is for, said on a button, so nobody has to guess what to tap.
const THINGS = {
  chai: ['chai', 'Who’s free to talk?', 'everyone'],
  kitchen: ['ladle', 'Cook something together', 'cook'],
  archive: ['photo', 'Family pictures', 'pictures'],
  pets: ['heart', 'Spend time with Sultan', 'moti'],
  bedroom: ['heart', 'Notes left for you', 'notes'],
};
// A second, lighter thing in the room where the family sits together.
const PLAY = { chai: ['voice', 'Guess who said it', 'guess'], archive: ['play', 'Sit with the album', 'slideshow'] };

export default function RoomThing({ room, state, open }) {
  const thing = THINGS[room];
  if (!thing) return null;
  // In the memories room, the first thing is today's old day.
  const today = room === 'archive' ? onThisDay(allMemories(familyNow(state), state.memories), Date.now(), state.viewer) : null;
  const [icon, words, card] = today ? ['photo', `On this day: ${today.memory.year}`, 'memory'] : thing, unread = card === 'notes' ? state.notes.filter(n => n.to === state.viewer && !n.thanked).length : 0;
  return (
    <div className="room-thing">
      <button type="button" className="btn primary" onClick={() => open(card, today ? { id: today.memory.id, today: true } : undefined)}><Icon name={icon} size={20} />{words}{unread > 0 && ` (${unread})`}</button>
      {PLAY[room] && <button type="button" className="btn" onClick={() => open(PLAY[room][2])}><Icon name={PLAY[room][0]} size={20} />{PLAY[room][1]}</button>}
    </div>
  );
}
