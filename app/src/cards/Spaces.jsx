import { useState } from 'react';
import { addNote, nameOf, membersOf, get, voice } from '../state/store.js';
import { checkPicture } from '../core/share.js';
import { spacesOf, LOOKS } from '../core/memoryrooms.js';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';
import './cards.css';

const MARK = { club: '🏏', hostel: '🛏️', school: '📚', trip: '🧳', ground: '⚽' };
// What is brought in stays about the past you shared: news about one person is still theirs to tell.
function allowed(words) {
  const s = get(), check = checkPicture({ from: s.viewer, to: 'all', words, people: membersOf(s) });
  return check.ok ? null : check.why === 'needs-yes' ? 'That sounds like someone’s big news. Let them tell it.' : check.why ?? 'That can’t go to everyone.';
}

// Rooms for a shared past: a club, a hostel, a trip. Make one by saying its name, then everyone brings a memory in.
export default function Spaces({ state }) {
  const spaces = spacesOf(state.notes, state.viewer), me = state.viewer;
  const [inside, setInside] = useState(null);
  const [note, setNote] = useState('');
  const who = id => (id === me ? 'You' : nameOf(id));
  const room = spaces.find(s => s.id === inside);

  function make(words) {
    const stop = allowed(words);
    if (stop) return setNote(stop);
    addNote({ to: 'all', text: words.trim().slice(0, 60), room: 'space' });
    setNote('Your room is open. Bring the first memory in.'); voice.cue('ping');
  }
  function bring(words) {
    const stop = allowed(words);
    if (stop) return setNote(stop);
    addNote({ to: 'all', text: words.trim(), room: 'space', about: room.id });
    setNote(''); voice.cue('love');
  }

  if (room) return (
    <div className={`spaces in look-${room.look}`}>
      <button type="button" className="btn quiet" onClick={() => { setInside(null); setNote(''); }}>All rooms</button>
      <p className="huge-text"><span aria-hidden="true">{MARK[room.look]} </span>{room.text}</p>
      <p className="by">{LOOKS[room.look]}, opened by {room.from === me ? 'you' : nameOf(room.from)}</p>
      {room.memories.length === 0 && <p className="by">Nothing in here yet. What do you remember?</p>}
      {room.memories.map(m => <div key={m.id} className="slip"><Face id={m.from} size={40} /><div><p>{m.text}</p><p className="by">{who(m.from)}</p></div></div>)}
      <TalkRow label="Type a memory" onWords={bring} />
      {note && <p className="slip found" role="status">{note}</p>}
    </div>
  );
  return (
    <div className="spaces">
      <p className="huge-text">Rooms for a past you share: a club, a hostel, a trip.</p>
      <p className="by">Say its name, like “Hostel room 214” or “Gully cricket club”.</p>
      <TalkRow label="Name the room" onWords={make} />
      {note && <p className="slip found" role="status">{note}</p>}
      {spaces.map(s => (
        <button type="button" key={s.id} className="btn row" onClick={() => { setInside(s.id); setNote(''); }}>
          <b><span aria-hidden="true">{MARK[s.look]} </span>{s.text}</b>
          <small>{LOOKS[s.look]} · {s.memories.length === 1 ? '1 memory' : `${s.memories.length} memories`} · {who(s.from)}</small>
        </button>
      ))}
    </div>
  );
}
