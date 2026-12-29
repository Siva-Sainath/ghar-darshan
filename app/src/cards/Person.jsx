import { useState } from 'react';
import { callWindow } from '../core/callwindow.js';
import { whereabouts } from '../core/now.js';
import { picturesFor } from '../core/share.js';
import { membersOf, addNote, familyNow } from '../state/store.js';
import { isShared, useHome, wave } from '../state/sync.js';
import CallScreen from '../ui/CallScreen.jsx';
import { photoSrc } from '../ui/photo.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import Recorder from '../ui/Recorder.jsx';
import { AskThem, TheirLine } from './BeforeYouCall.jsx';
import './cards.css';

const capital = text => text[0].toUpperCase() + text.slice(1);

// One person, and whether now is a good time to ring them.
export default function Person({ state, app, card }) {
  const m = membersOf(state).find(x => x.id === card.person);
  const [note, setNote] = useState('');
  if (!m) return null;
  const family = familyNow(state);
  const now = whereabouts(family, membersOf(state), state.viewer)[m.id] ?? callWindow(m, family.clocks);
  const relation = family.relation(state.viewer, m.id);
  const last = picturesFor(state.pictures, state.viewer).find(p => p.from === m.id && p.photo);
  const [calling, setCalling] = useState(false);
  const here = Boolean(useHome().around[m.id]);
  async function hello() {
    const out = await wave(m.id);
    setNote(out.ok ? `You waved to ${m.name}.` : out.soon ? 'Give it a moment, then wave again.' : 'The wave didn’t go. Please try again.');
  }
  return (
    <div className="person">
      <div className="who-is">
        <Face id={m.id} size={96} />
        <div>
          {relation && <p className="kin">{capital(relation.line)}</p>}
          {relation && relation.detail !== relation.line && <p className="by">{capital(relation.detail)}</p>}
          {!now.asleep && now.doing && <p>{now.doing}.</p>}
        </div>
      </div>
      <p className="slip"><span><b>{now.line}</b><br />It’s {now.time} in {now.city}.</span></p>
      {here && <p className="here-now"><span aria-hidden="true" />{m.name} is here now.</p>}
      {here && <button type="button" className="btn primary big" onClick={hello}>Wave</button>}
      <button type="button" className="btn primary big" onClick={() => setCalling(true)}><Icon name="phone" />Call {m.name}</button>
      {calling && <CallScreen family={family} member={m} onEnd={() => setCalling(false)} />}
      <div className="voice-row"><Recorder label="Voice note" onDone={({ clip, seconds }) => { addNote({ to: m.id, text: '', clip, seconds, room: 'chai', private: true }); setNote(`Only ${m.name} will hear it. ${isShared() ? 'It’s on its way.' : 'Kept on this device.'}`); }} /></div>
      {note && <p className="slip found" role="status" ref={el => el?.scrollIntoView({ block: 'nearest' })}>{note}</p>}
      <TheirLine state={state} m={m} />
      <details className="section">
        <summary>Ask, send or tease</summary>
        <div>
          <AskThem m={m} relation={relation} />
          <button type="button" className="btn" onClick={() => app.open('picture', { to: m.id })}><Icon name="photo" size={24} />Send a picture</button>
          <button type="button" className="btn" onClick={() => app.open('video', { to: m.id })}><Icon name="tv" size={24} />Send a video in their language</button>
          {!state.noPranks.includes(m.id) && <button type="button" className="btn" onClick={() => app.open('prank', { to: m.id })}><Icon name="prank" size={24} />Play a prank</button>}
          {last && (
            <figure className="print">
              <img src={photoSrc(last.photo)} alt={last.words || `A picture from ${m.name}`} />
              <figcaption><span><span className="title">{last.words || `From ${m.name}`}</span><span className="by">The last picture {m.name} shared</span></span></figcaption>
            </figure>
          )}
        </div>
      </details>
    </div>
  );
}
