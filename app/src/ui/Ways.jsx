import { ROOM_NAMES } from '../iso/rooms.js';

// The rooms on either side, always in reach. They match the doors in the picture.
export default function Ways({ left, right, onGo }) {
  return (
    <nav className="ways" aria-label="Rooms beside this one">
      <button type="button" className="way" onClick={() => onGo(left)}><i aria-hidden="true">‹</i><span>{ROOM_NAMES[left]}</span></button>
      <button type="button" className="way right" onClick={() => onGo(right)}><span>{ROOM_NAMES[right]}</span><i aria-hidden="true">›</i></button>
    </nav>
  );
}
