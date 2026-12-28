import { useState } from 'react';
import { addNote, nameOf, membersOf, get, voice } from '../state/store.js';
import { checkPicture } from '../core/share.js';
import { problemsOf } from '../core/helpcorner.js';
import TalkRow from '../ui/TalkRow.jsx';
import Face from '../ui/Face.jsx';
import './cards.css';

const list = n => (n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`);
// The words have to stay about the one asking: news about somebody else is theirs to tell.
function allowed(words) {
  const s = get(), check = checkPicture({ from: s.viewer, to: 'all', words, people: membersOf(s) });
  const about = check.about ?? check.hide ?? [];
  if (about.length) return `That’s about ${list(about.map(nameOf))}. Say what is hard for you, and leave their part to them.`;
  return check.ok ? null : check.why ?? 'That can’t go to everyone.';
}

// The help corner: say what is hard, and the family pitches in. Voice first, with typing beside it.
export default function Help({ state, card }) {
  const problems = problemsOf(state.notes, state.viewer), me = state.viewer;
  const [note, setNote] = useState('');
  const [open, setOpen] = useState(null);
  // What they said to get here, waiting for their own tap: the whole family hears it.
  const [hard, setHard] = useState(card?.hard ?? null);
  const who = id => (id === me ? 'You' : nameOf(id));

  function ask(words) {
    const stop = allowed(words);
    if (stop) return setNote(stop);
    addNote({ to: 'all', text: words.trim(), room: 'help' });
    setNote('Shared with the family. They can offer to help from here.');
    setHard(null); voice.cue('ping');
  }
  function offer(p, words) {
    const stop = allowed(words);
    if (stop) return setNote(stop);
    addNote({ to: 'all', text: words.trim(), room: 'help', about: p.id });
    setOpen(null); setNote(`${nameOf(p.from)} will see your offer.`);
    voice.cue('ping');
  }
  const sorted = p => { addNote({ to: 'all', text: 'Sorted, thank you.', room: 'help-done', about: p.id }); voice.cue('love'); };

  return (
    <div className="help-corner">
      <p className="huge-text">Something hard? Say it here, and the family can pitch in.</p>
      {hard && <div className="slip"><div><p>“{hard}”</p><div className="choices">
        <button type="button" className="btn primary" onClick={() => ask(hard)}>Ask the family</button>
        <button type="button" className="btn quiet" onClick={() => setHard(null)}>Not now</button>
      </div></div></div>}
      <TalkRow label="Type what is hard" onWords={ask} />
      {note && <p className="slip found" role="status">{note}</p>}
      {problems.length === 0 && <p className="by">Nobody has asked for a hand yet.</p>}
      {problems.map(p => (
        <section key={p.id} className={`slip help${p.sorted ? ' sorted' : ''}`}>
          <Face id={p.from} size={48} />
          <div>
            <p><b>{who(p.from)}</b>{p.sorted ? ' · sorted' : ''}</p>
            <p>{p.text}</p>
            {p.offers.map(o => <p key={o.id} className="by">{who(o.from)}: {o.text}</p>)}
            {!p.sorted && p.from === me && p.offers.length > 0 && <button type="button" className="btn small" onClick={() => sorted(p)}>It’s sorted</button>}
            {!p.sorted && p.from !== me && (open === p.id
              ? <TalkRow label="How you can help" onWords={words => offer(p, words)} />
              : <div className="choices">
                  <button type="button" className="btn small" onClick={() => offer(p, 'I can help with this. Call me.')}>I can help</button>
                  <button type="button" className="btn small quiet" onClick={() => setOpen(p.id)}>Say how</button>
                </div>)}
          </div>
        </section>
      ))}
    </div>
  );
}
