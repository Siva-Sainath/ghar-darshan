import { useEffect, useMemo, useState } from 'react';
import { familyNow, membersOf } from '../state/store.js';
import { callTimes, calendarFile } from '../core/reminder.js';
import Icon from '../ui/Icon.jsx';
import './cards.css';

// Asked to be reminded to ring someone. It says plainly that it can't, and offers what does work.
export default function Remind({ state, app, card }) {
  const m = membersOf(state).find(x => x.id === card.person), home = familyNow(state).clocks[0];
  const times = callTimes(new Date(), home.offset);
  const [picked, setPicked] = useState(times[0].id), [done, setDone] = useState(false);
  const { at } = times.find(t => t.id === picked) ?? times[0];
  const title = m ? `Call ${m.name}` : 'Call home';
  const url = useMemo(() => URL.createObjectURL(new Blob([calendarFile({ title, at })], { type: 'text/calendar' })), [title, +at]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return (
    <>
      <p className="slip">This app can’t remind you. It sends no notifications.</p>
      <button type="button" className="btn primary big" onClick={() => app.open(m ? 'person' : 'everyone', m && { person: m.id })}><Icon name="phone" size={24} />{m ? `Call ${m.name} now` : 'Call someone now'}</button>
      <h3 id="remind-when">Or let your calendar remind you</h3>
      <div className="choices" role="group" aria-labelledby="remind-when">
        {times.map(t => <button type="button" key={t.id} className="btn chip" aria-pressed={t.id === picked} onClick={() => { setPicked(t.id); setDone(false); }}>{t.label}</button>)}
      </div>
      <p className="note">These are {home.city} times.</p>
      <a className="btn" href={url} download={`${title.toLowerCase().replace(/\s+/g, '-')}.ics`} onClick={() => setDone(true)}>Add to my calendar</a>
      {done && <p className="note" role="status">A calendar file is saved. Open it to add it to your calendar.</p>}
    </>
  );
}
