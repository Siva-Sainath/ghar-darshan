// Someone opened the family's one link. They say which person they are, and go straight in as them.
import { useEffect, useState } from 'react';
import { familyOf } from '../core/families.js';
import { voice } from '../state/store.js';
import { askSeats, claimSeat, joinHome, myKeyFor } from '../state/sync.js';
import Face from './Face.jsx';
import '../cards/home.css';

export default function WhoAreYou({ invite, door, onIn, onLeave }) {
  const family = familyOf(invite.family, invite.own);
  const person = id => family.people.find(p => p.id === id);
  const starter = person(invite.as)?.name ?? 'whoever sent it';
  // Opened again on a phone that is already in: nothing to choose.
  const [had] = useState(() => myKeyFor(invite, door));
  const [seats, setSeats] = useState(null);
  const [why, setWhy] = useState('');
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  async function look() {
    const out = await askSeats(door);
    if (out.ok) return setSeats(out.seats);
    setWhy(out.why);
    setOver(['gone', 'bad key'].includes(out.error));
  }
  useEffect(() => { if (!had) look(); }, []);

  async function take(id) {
    voice.unlock();
    setBusy(true);
    setWhy('');
    const out = await claimSeat(invite, door, id);
    if (out.ok) return onIn();
    setBusy(false);
    if (out.error !== 'taken') { setWhy(out.why); return setOver(['gone', 'bad key'].includes(out.error)); }
    setWhy(`Someone has just come in as ${person(id).name}. Pick your own name, or ask ${starter} for your own link.`);
    look();
  }

  if (had) {
    const me = person(had.split('.')[1]);
    return (
      <>
        <p className="lead">{me.name}, you’re already in. {family.name}.</p>
        <button type="button" className="btn primary big" onClick={() => { voice.unlock(); joinHome(invite, had); onIn(); }}>Come in as {me.name}</button>
        <button type="button" className="btn fine" onClick={onLeave}>Not now</button>
      </>
    );
  }
  return (
    <>
      <p className="lead">{family.name}. {over ? '' : 'Which one are you?'}</p>
      {why && <p className="announce" role="alert">{why}</p>}
      {!seats && !why && <p className="note" role="status">One moment.</p>}
      {!seats && why && !over && <button type="button" className="btn primary big" onClick={() => { setWhy(''); look(); }}>Try again</button>}
      {seats && !over && (
        <>
          <ul className="seats">
            {seats.filter(s => person(s.id)).map(s => (
              <li key={s.id}>
                {s.taken
                  ? <p className="in"><Face id={s.id} size={40} family={family} /><span>{person(s.id).name} is already in</span></p>
                  : <button type="button" className="btn chip" disabled={busy} onClick={() => take(s.id)}><Face id={s.id} size={40} family={family} />{person(s.id).name}</button>}
              </li>
            ))}
          </ul>
          {seats.some(s => s.taken) && <p className="note">Is it you, but your name is taken? Ask {starter} for your own link.</p>}
          <p className="note">What you share with everyone travels to the others. Nobody sees news about themselves.</p>
        </>
      )}
      <button type="button" className="btn fine" onClick={onLeave}>Not now</button>
    </>
  );
}
