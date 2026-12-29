import { voice, nameOf, thankNote } from '../state/store.js';
import Face from '../ui/Face.jsx';

// What was left for you, and only for you.
export default function Notes({ state, app }) {
  const mine = state.notes.filter(n => n.to === state.viewer).reverse();
  if (!mine.length) return <><p>Nothing has been left for you yet.</p><button type="button" className="btn primary" onClick={() => app.open('tell')}>Tell them something</button></>;
  return (
    <ul className="chat">
      {mine.map(n => (
        <li key={n.id}>
          <Face id={n.from} size={40} />
          <div className="bubble">
            <p className="meta"><b>{nameOf(n.from)}</b>{n.ask && ' asks'}</p>
            {n.text && <p>{n.text}</p>}
            {n.clip && <audio controls src={n.clip} />}
            {/^https:\/\//.test(n.video ?? '') && <video src={n.video} controls playsInline aria-label={`A video from ${nameOf(n.from)}`} />}
            <div className="choices">
              {n.ask && <button type="button" className="btn small primary" onClick={() => app.open('say', { ask: n.text, from: n.from })}>Answer out loud</button>}
              {n.text && <button type="button" className="btn small" onClick={() => { voice.unlock(); voice.say({ text: n.text, role: 'tara' }, new AbortController().signal); }}>Read it to me</button>}
              {n.thanked ? <span className="note">You said thank you.</span> : <button type="button" className="btn small" onClick={() => thankNote(n)}>Say thank you</button>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
