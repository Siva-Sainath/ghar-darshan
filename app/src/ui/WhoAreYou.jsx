// Someone opened the family's one link. They say which person they are, and go straight in as them.
import { useEffect, useState } from 'react';
import { familyOf } from '../core/families.js';
import { voice } from '../state/store.js';
import { askSeats, claimSeat, joinHome } from '../state/sync.js';
import Face from './Face.jsx';
import '../cards/home.css';

export default function WhoAreYou({ words, door, onFound, onIn, onLeave }) {
  // What is behind the link, once the server has said.
  const [found, setFound] = useState(null);
  const [why, setWhy] = useState('');
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  async function look() {
    const out = await askSeats(door);
    // The house behind the question is theirs from here on.
    if (out.ok) { setOver(false); onFound(out.invite); return setFound(out); }
    setWhy(out.why);
    setOver(['gone', 'bad key'].includes(out.error));
  }
  const again = () => { setWhy(''); setOver(false); look(); };
  useEffect(() => { look(); }, []);

  if (!found || over) {
    return (
      <>
        {why ? (
          <>
            <p className="announce" role="alert">{why}</p>
            <button type="button" className="btn primary big" onClick={again}>{words.again}</button>
          </>
        ) : <p className="lead" role="status">{words.wait}</p>}
        <button type="button" className="btn fine" onClick={onLeave}>{words.notNow}</button>
      </>
    );
  }

  const { invite, seats, key, tried } = found;
  const family = familyOf(invite.family, invite.own);
  const person = id => family.people.find(p => p.id === id);
  const starter = person(invite.as)?.name;

  async function take(id) {
    voice.unlock();
    setBusy(true);
    setWhy('');
    const out = await claimSeat(invite, door, id);
    if (out.ok) return onIn();
    setBusy(false);
    if (out.error !== 'taken') { setWhy(out.why); return setOver(['gone', 'bad key'].includes(out.error)); }
    setWhy(words.taken(person(id).name, starter));
    look();
  }

  // Opened again on a phone that is already in: nothing to choose.
  if (key) {
    const me = person(key.split('.')[1]);
    return (
      <>
        <p className="lead">{words.alreadyYou(me.name, family.name)}</p>
        <button type="button" className="btn primary big" onClick={() => { voice.unlock(); joinHome(invite, key); onIn(); }}>{words.comeInAs(me.name)}</button>
        <button type="button" className="btn fine" onClick={onLeave}>{words.notNow}</button>
      </>
    );
  }
  return (
    <>
      <p className="lead">{words.which(family.name)}</p>
      {why && <p className="announce" role="alert">{why}</p>}
      <ul className="seats">
        {seats.filter(s => person(s.id)).map(s => (
          <li key={s.id}>
            {s.taken && s.id !== tried
              ? <p className="in"><Face id={s.id} size={40} family={family} /><span>{words.isIn(person(s.id).name)}</span></p>
              : <button type="button" className="btn chip" disabled={busy} onClick={() => take(s.id)}><Face id={s.id} size={40} family={family} />{person(s.id).name}</button>}
          </li>
        ))}
      </ul>
      {seats.some(s => s.taken && s.id !== tried) && <p className="note">{words.mine(starter)}</p>}
      <p className="note">{words.travels}</p>
      <button type="button" className="btn fine" onClick={onLeave}>{words.notNow}</button>
    </>
  );
}
