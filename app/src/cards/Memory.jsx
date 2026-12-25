import { useState } from 'react';
import archive from '../data/archive.json';
import { familyNow, membersOf, nameOf, addMemory, addNote, voice } from '../state/store.js';
import Face from '../ui/Face.jsx';
import Leave from './Leave.jsx';

export const memoryOf = (family, id) => (family.id === 'raichand' ? archive.memories.find(m => m.id === id) : null);

// One old day: how it is told, one thing hidden in it, what each person adds, and one question for an elder.
export default function Memory({ state, card }) {
  const family = familyNow(state);
  const m = memoryOf(family, card.id);
  const [found, setFound] = useState(false);
  const [asked, setAsked] = useState('');
  const added = state.memories.filter(x => x.itemId === card.id);
  // Someone who was there, the eldest first as the family lists them.
  const elder = m && family.people.find(p => m.people.includes(p.id) && p.id !== state.viewer && m.ask.includes(p.name));
  const lines = (
    <>
      {added.map(x => (
        <div key={x.id} className="person-row">
          <Face id={x.from} size={40} />
          <p><b>{nameOf(x.from)}:</b> {x.words}</p>
        </div>
      ))}
    </>
  );
  if (!m) return (
    <>
      <p>{added.length ? 'Your family’s own memory.' : 'This is waiting for your family’s first memory. What happened here?'}</p>
      {lines}
      <Leave label="Type what you remember" button="Keep it" onLeave={x => x.text && addMemory(card.id, x.text)} />
      <p className="note">Words are kept on this device. Voice is turned into words first.</p>
    </>
  );
  return (
    <>
      <div className="choices">{m.people.map(id => <span key={id} className="who-was"><Face id={id} size={40} />{nameOf(id)}</span>)}</div>
      {m.tell.map(line => <p key={line}>{line}</p>)}
      <div className="choices">
        <button type="button" className="btn" onClick={() => { voice.unlock(); voice.say({ text: m.tell.join(' '), role: 'tara' }, new AbortController().signal); }}>Read it to me</button>
        <button type="button" className="btn primary" onClick={() => { setFound(true); voice.cue('ping'); }}>{m.find.replace(/^Tap/, 'Look at')}</button>
      </div>
      {found && <p className="announce" role="status">{m.found}</p>}
      <h3>What do you remember?</h3>
      {lines}
      <Leave label="Add your own line" button="Add it" onLeave={x => x.text && addMemory(m.id, x.text)} />
      <h3>One question</h3>
      <p>{m.ask}</p>
      {elder && (asked
        ? <p className="announce" role="status">{asked}</p>
        : <Leave label={`Your question for ${elder.name}`} button={`Ask ${elder.name}`} onLeave={x => { addNote({ to: elder.id, text: x.text, clip: x.clip, seconds: x.seconds, room: 'archive', private: true }); setAsked(`Kept for ${elder.name} on this device.`); }} />)}
    </>
  );
}
