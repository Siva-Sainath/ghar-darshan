import { whereabouts } from '../core/now.js';
import { familyNow, membersOf, nameOf, addNote, sitHere } from '../state/store.js';
import { isShared } from '../state/sync.js';
import Face from '../ui/Face.jsx';
import Leave from './Leave.jsx';
import { useState } from 'react';

const at = when => new Date(when).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

// The balcony: who is there, two cups, just sitting, a voice note and a thank you.
export default function Chai({ state, app }) {
  const family = familyNow(state);
  const others = membersOf(state).filter(p => p.id !== state.viewer);
  const now = whereabouts(family, membersOf(state), state.viewer);
  const here = others.filter(p => now[p.id].room === 'chai');
  const sat = Object.entries(state.sat).filter(([id]) => others.some(p => p.id === id));
  const [done, setDone] = useState('');
  return (
    <>
      {here.length ? here.map(p => (
        <div key={p.id} className="person-row">
          <Face id={p.id} size={48} />
          <p><b>{p.name}</b> is on the balcony.<br /><small>{p.city}, {now[p.id].time} there</small></p>
        </div>
      )) : <p>Nobody else is on the balcony just now.</p>}
      <p className="note">This is a sample evening.</p>
      {sat.map(([id, when]) => <p key={id}>{nameOf(id)} sat here at {at(when)}.</p>)}
      <div className="choices">
        <button type="button" className="btn primary" onClick={() => app.open('compose', { type: 'miss', id: 'chai' })}>Pour two cups</button>
        <button type="button" className="btn" aria-pressed={Boolean(state.sat[state.viewer])} onClick={() => sitHere()}>I’m sitting here</button>
        <button type="button" className="btn" onClick={() => app.open('compose', { type: 'tell', id: 'thank' })}>Say thank you</button>
        <button type="button" className="btn" onClick={() => app.open('notes')}>Left for you</button>
      </div>
      {state.sat[state.viewer] && <p className="note" role="status">You’re sitting here. Nobody has to speak. Others on this device can see you sat.</p>}
      <h3>Leave a voice note</h3>
      <Leave people={others} label="Or type a few words" button="Leave it" onLeave={({ to, text, clip, seconds }) => { addNote({ to, text, clip, seconds, room: 'chai', private: true }); setDone(`Kept for ${nameOf(to)}${isShared() ? '' : ' on this device'}.`); }} />
      {done && <p className="announce" role="status">{done}</p>}
    </>
  );
}
