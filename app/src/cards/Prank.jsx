import { Fragment, useEffect, useState } from 'react';
import { familyNow, membersOf, nameOf, playPrank, watchAs, set, get } from '../state/store.js';
import { PRANKS } from '../core/share.js';
import { secretsFor } from '../core/eggs.js';
import { phraseIn } from '../voice/phrase.js';
import { ROOM_NAMES } from '../iso/rooms.js';
import Face from '../ui/Face.jsx';

export default function Prank({ state, app, card }) {
  const people = membersOf(state).filter(p => p.id !== state.viewer && !state.noPranks.includes(p.id));
  const [to, setTo] = useState(people.find(p => p.id === card.to)?.id ?? null);
  const [kind, setKind] = useState(PRANKS[card.prank] ? card.prank : null);
  const [words, setWords] = useState('');
  const [done, setDone] = useState(null);
  const [note, setNote] = useState('');
  const secrets = secretsFor(familyNow(state).id, state.viewer), got = secrets.filter(e => state.eggs.includes(e.id));
  const mine = state.pranks.filter(p => p.from === state.viewer).slice(-4).reverse();
  const [busy, setBusy] = useState(false);
  // Asked for by voice while this is already open.
  useEffect(() => {
    if (people.some(p => p.id === card.to)) { setTo(card.to); setDone(null); }
    if (PRANKS[card.prank]) { setKind(card.prank); setDone(null); }
  }, [card.to, card.prank]);
  // "Do it" is the yes that sets it up.
  useEffect(() => { if (card.command === 'go' && to && kind && !done && !busy) play(); }, [card.stamp]);
  async function play() {
    // The loudspeaker needs its Hindi first. With no words of yours, or no server, it has a line of its own.
    setBusy(true);
    const hindi = kind === 'station' && words.trim() ? (await phraseIn(words.trim(), 'hi', { formal: true }))?.text : undefined;
    setBusy(false);
    const prank = playPrank({ to, kind, words, hindi });
    prank ? setDone(prank) : setNote('Keep it kind. Try other words.');
  }
  if (done) {
    const room = PRANKS[done.kind].room;
    return (
      <>
        <p className="announce" role="status">Done. It’s waiting for {nameOf(done.to)}{room ? ` in the ${ROOM_NAMES[room].toLowerCase()}` : ''}. Act normal.</p>
        <button type="button" className="btn primary" onClick={() => { watchAs(done.to); app.go(room ?? app.room); app.say(`You are ${nameOf(done.to)} now.`); }}>See it as {nameOf(done.to)}</button>
        <button type="button" className="btn" onClick={() => { setDone(null); setKind(null); setWords(''); }}>One more</button>
      </>
    );
  }
  const relation = to && familyNow(state).relation(state.viewer, to);
  return (
    <div className="composer">
      <div className="choices" role="group" aria-label="Who is it for">
        {people.map(p => <button type="button" key={p.id} className="btn chip small" aria-pressed={to === p.id} onClick={() => setTo(p.id)}><Face id={p.id} size={32} />{p.name}</button>)}
      </div>
      {!to && <p>Who gets it tonight?</p>}
      {to && <p>{relation ? `${nameOf(to)}, ${relation.line}. What happens to them?` : `What happens to ${nameOf(to)}?`}</p>}
      {to && <div className="people">{Object.entries(PRANKS).map(([id, p]) => (
        <Fragment key={id}>
          <button type="button" className="btn row" aria-pressed={kind === id} onClick={() => setKind(id)}><b>{p.name}</b><small>{p.does}</small></button>
          {/* Right under the one chosen, so nobody has to scroll past all the others to find the button. */}
          {kind === id && (
            <div className="composer" ref={el => el?.scrollIntoView({ block: 'nearest' })}>
              <textarea aria-label={id === 'station' ? 'What the announcement says' : 'What they see at the end'} placeholder={id === 'station' ? p.says : 'A line for the end, if you like'} rows="2" maxLength={140} value={words} onChange={e => setWords(e.target.value)} />
              <button type="button" className="btn primary big" disabled={busy} onClick={play}>{busy ? 'Finding the grandest Hindi' : 'Set it up'}</button>
            </div>
          )}
        </Fragment>
      ))}</div>}
      {note && <p className="announce" role="alert">{note}</p>}
      {mine.length > 0 && <><h3>Your pranks</h3>{mine.map(p => <p key={p.id}>{PRANKS[p.kind].name}: {p.laughed ? `${nameOf(p.to)} laughed.` : p.found ? `${nameOf(p.to)} fell for it.` : `${nameOf(p.to)} hasn’t found it yet.`}</p>)}</>}
      {secrets.length > 0 && (
        <>
          <h3>Secrets of the house: {got.length} of {secrets.length}</h3>
          {got.length > 0 && <ul className="secrets">{got.map(e => <li key={e.id}>{e.line}</li>)}</ul>}
          <p className="note">Tap the odd things in the rooms. Some words work too: try “{secrets.find(e => e.say && !state.eggs.includes(e.id))?.say[0] ?? 'chai'}”. The top left corner likes a good thump.</p>
        </>
      )}
      <label className="check"><input type="checkbox" checked={state.noPranks.includes(state.viewer)} onChange={e => set({ noPranks: e.target.checked ? [...get().noPranks, state.viewer] : get().noPranks.filter(x => x !== state.viewer) })} /><span>No pranks on me, please</span></label>
    </div>
  );
}
