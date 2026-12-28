import { useState } from 'react';
import { familyNow, nameOf, voice, addNote, hearClip } from '../state/store.js';
import { voicesFor, askedAbout, askWords } from '../core/almirahvoice.js';
import Recorder from '../ui/Recorder.jsx';
import { almirahFor } from '../core/almirah.js';
import { photoSrc, smallSrc } from '../ui/photo.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';
import './almirah.css';

// The steel almirah: everyday things every home keeps, each with its picture and somebody to ask about it.
// Every thing ends in a person to call, because the point of an old sari is the story behind it.
export default function Almirah({ state, app }) {
  const book = almirahFor(familyNow(state), state.viewer);
  const all = book.shelves.flat();
  const [chosen, setChosen] = useState(all.find(t => t.photo)?.id ?? all[0]?.id);
  const thing = all.find(t => t.id === chosen) ?? all[0];
  const pick = t => { voice.cue('ping'); setChosen(t.id); setNote(''); };
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const voices = thing ? voicesFor(state.notes, thing.id, state.viewer) : [];
  // Whoever keeps it tells it; everyone else can ask them to. Their own voice is kept as it is.
  const keeper = thing?.keeper ?? null, mine = thing && (!keeper || keeper === state.viewer);
  async function tell({ clip, seconds }) {
    const id = thing.id, name = thing.name;
    setBusy(true);
    const { words } = await hearClip(clip);
    addNote({ to: 'all', text: words, clip, seconds, room: 'almirah', about: id });
    setBusy(false);
    voice.cue('ping');
    setNote(`Kept with the ${name.toLowerCase()}, in your own voice. The family can hear it when they open the almirah.`);
  }
  function ask() {
    addNote({ to: keeper, text: askWords(thing.name), room: 'almirah', about: thing.id, ask: true, private: true });
    setNote(`${nameOf(keeper)} will find your question. Only ${nameOf(keeper)} can see it.`);
  }

  return (
    <article className="almirah">
      <p className="by">{book.line}</p>
      {thing && (
        <section className="almirah-thing" aria-live="polite">
          {thing.photo && (
            <figure className="print">
              <img src={photoSrc(thing.photo)} alt={thing.name} loading="lazy" />
              <span className="almirah-sample">Sample photo</span>
            </figure>
          )}
          <h3>{thing.name}</h3>
          <p>{thing.line}</p>
          {thing.ask && (
            <div className="almirah-ask">
              <Face id={thing.ask} size={40} />
              <p><b>Ask {nameOf(thing.ask)}:</b> {thing.question}</p>
            </div>
          )}
          {voices.map(v => (
            <div className="almirah-voice" key={v.id}>
              <Face id={v.from} size={48} />
              <div>
                <p><b>In {v.from === state.viewer ? 'your' : `${nameOf(v.from)}’s`} own voice</b></p>
                <audio controls src={v.clip} aria-label={`${nameOf(v.from)} tells the story of the ${thing.name.toLowerCase()}`} />
                {v.text && <p className="heard">“{v.text}”</p>}
              </div>
            </div>
          ))}
          {mine && <div className="almirah-tell">{busy ? <p role="status">Keeping it safe…</p> : <Recorder main label={voices.some(v => v.from === state.viewer) ? 'Tell it again' : 'Tell its story'} onDone={tell} />}</div>}
          {!mine && !voices.some(v => v.from === keeper) && (askedAbout(state.notes, thing.id, state.viewer, keeper)
            ? <p className="note">You asked {nameOf(keeper)} to tell this one.</p>
            : <button type="button" className="btn" onClick={ask}><Face id={keeper} size={32} />Ask {nameOf(keeper)} to tell it</button>)}
          {note && <p className="slip found" role="status">{note}</p>}
          <div className="choices">
            {thing.ask && <button type="button" className="btn primary" onClick={() => app.open('person', { person: thing.ask })}><Icon name="phone" size={24} />Call {nameOf(thing.ask)}</button>}
            {thing.memory && <button type="button" className="btn small" onClick={() => app.open('memory', { id: thing.memory })}>Open the album</button>}
          </div>
        </section>
      )}
      <div className="almirah-doors" role="group" aria-label="What’s inside">
        {book.shelves.map((row, i) => (
          <div className="almirah-shelf" key={i}>
            {row.map(t => (
              <button type="button" key={t.id} className="almirah-item" aria-pressed={t.id === thing?.id} onClick={() => pick(t)}>
                {t.photo ? <img src={smallSrc(t.photo)} alt="" loading="lazy" /> : <span className="almirah-blank" aria-hidden="true" />}
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="choices almirah-yours">
        <button type="button" className="btn small" onClick={() => app.open('say')}>Tell the family what’s in yours</button>
        <button type="button" className="btn small" onClick={() => app.open('look')}>Look in its mirror</button>
      </div>
    </article>
  );
}
