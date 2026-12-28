// "Who should hear this?", the same wherever something is told. Nothing is sent until one is chosen.
import { useRef, useState } from 'react';
import { remoteWriter, nameOf } from '../state/store.js';
import { touches, suggest, named } from '../core/audience.js';
import Face from './Face.jsx';

const WHY = { health: 'This is about health.', money: 'This is about money.', marriage: 'This is about marriage.', 'a quarrel': 'This sounds like a quarrel.', 'a private number': 'This has a private number or code in it.', 'something private': 'This sounds private.' };

// The reader's answer about the words in hand: undefined while it is being asked, null when there is none.
export function useReader(me) {
  const [reader, setReader] = useState(null), turn = useRef(0);
  function read(words, asked) {
    const n = ++turn.current;
    // Words this phone already knows are private are not sent anywhere to be read.
    if (!words || touches(words)) return setReader(null);
    setReader(undefined);
    remoteWriter({ text: words, asked }, me).then(a => n === turn.current && setReader(a));
  }
  return [reader, read];
}

// What is suggested, and what stands until they choose for themselves.
export function pickedFor(words, reader, mode) {
  const hint = words === undefined || reader === undefined ? null : suggest({ words, reader });
  return { hint, picked: mode ?? hint?.to ?? null };
}

export default function WhoHears({ words, reader, viewer, members, mode, person, onMode, onPerson, note, onSend }) {
  const { hint, picked } = pickedFor(words, reader, mode);
  const about = named(words, reader, members, viewer), names = about.map(nameOf);
  // Who it would mean most to: the person they are closest to, or the eldest who isn't them.
  const me = members.find(m => m.id === viewer), others = members.filter(m => m.id !== viewer && !about.includes(m.id));
  const nudgeTo = others.find(m => m.id === me?.prefs?.close?.[0]) ?? others.find(m => /grand|dadi|nani|dada|nana|amma/i.test(`${m.role ?? ''} ${m.id}`)) ?? others[0];
  return (
    <>
      <section>
        <h3 id="who-hears">Who should hear this?</h3>
        {!hint && <p className="note" role="status">One moment. This app is reading it.</p>}
        {hint?.to === 'one' && <p className="slip found" role="status">{WHY[hint.why]} One person may be better.</p>}
        <div className="hears" role="group" aria-labelledby="who-hears">
          {[['all', 'Everyone', 'It can go on TV'], ['one', 'One person', 'Private, never on TV'], ['keep', 'Keep it with me', 'Stays on this phone']].map(([id, label, means]) => <button type="button" key={id} className="btn" aria-pressed={picked === id} onClick={() => onMode(id)}><b>{label}</b><small>{means}</small></button>)}
        </div>
        {picked === 'keep' && hint && hint.to !== 'one' && nudgeTo && (
          // People underestimate how much a small, unexpected message is enjoyed (Liu and others, 2022).
          <div className="slip nudge" role="status">
            <p>Small news counts. A little message out of nowhere means more to the one who gets it than the sender guesses.</p>
            <button type="button" className="btn small" onClick={() => { onMode('one'); onPerson(nudgeTo.id); }}><Face id={nudgeTo.id} size={28} />Send it to {nudgeTo.name}</button>
          </div>
        )}
        {picked === 'one' && (
          <>
            <div className="choices" role="group" aria-label="Which person">
              {members.filter(m => m.id !== viewer).map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={person === p.id} onClick={() => onPerson(p.id)}><Face id={p.id} size={32} />{p.name}</button>)}
            </div>
            {about.length > 0 && <p className="note">This names {names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`}. Pick {about.length > 1 ? 'one of them' : names[0]} only if it is a message for them.</p>}
          </>
        )}
      </section>
      {note && <p className="announce" role="alert">{note}</p>}
      <div className="say-main"><button type="button" className="btn primary big" disabled={!picked || (picked === 'one' && !person)} onClick={() => onSend(picked)}>
        {picked === 'all' ? 'Send to everyone' : picked === 'keep' ? 'Keep it on this phone' : picked === 'one' ? (person ? `Send to ${nameOf(person)}` : 'Pick a person') : 'Choose who hears it'}
      </button></div>
    </>
  );
}
