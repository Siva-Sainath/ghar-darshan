import { useState } from 'react';
import { callWindow } from '../core/callwindow.js';
import { membersOf, addNote, familyNow } from '../state/store.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import Recorder from '../ui/Recorder.jsx';

// One person, and whether now is a good time to ring them.
export default function Person({ state, app, card }) {
  const m = membersOf(state).find(x => x.id === card.person);
  const [note, setNote] = useState('');
  if (!m) return null;
  const family = familyNow(state);
  const now = callWindow(m, family.clocks);
  const relation = family.relation(state.viewer, m.id);
  return (
    <>
      <div className="who"><Face id={m.id} size={80} /><p>{relation && <><b>{relation.detail[0].toUpperCase() + relation.detail.slice(1)}.</b><br /></>}{family.doing[m.id]}.</p></div>
      <p>It’s {now.time} in {now.city}.</p>
      <p className="announce"><b>{now.line}</b></p>
      <div className="choices">
        <button type="button" className="btn primary big" onClick={() => setNote(`This is a pretend family, so there’s no number to ring. With your own family, this would open your phone to call ${m.name}.`)}><Icon name="phone" />Call {m.name}</button>
        <button type="button" className="btn" onClick={() => app.open('picture', { to: m.id })}><Icon name="photo" size={24} />Send a picture</button>
        {!state.noPranks.includes(m.id) && <button type="button" className="btn" onClick={() => app.open('prank', { to: m.id })}><Icon name="next" size={24} />Play a prank</button>}
        <Recorder label="Voice note" onDone={({ clip, seconds }) => { addNote({ to: m.id, text: '', clip, seconds, room: 'chai', private: true }); setNote(`Only ${m.name} will hear it. Kept on this device.`); }} />
      </div>
      {note && <p role="status" ref={el => el?.scrollIntoView({ block: 'nearest' })}>{note}</p>}
      <button type="button" className="btn" onClick={() => app.open('everyone')}><Icon name="people" size={24} />Everyone</button>
    </>
  );
}
