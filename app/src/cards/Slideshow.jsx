import { useEffect, useRef, useState } from 'react';
import { familyNow, nameOf, voice } from '../state/store.js';
import { allMemories } from '../core/memories.js';
import { photoSrc } from '../ui/photo.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import LookingToo from '../ui/LookingToo.jsx';
import './slideshow.css';

// Sitting with the album: one old day at a time, the photo drifting slowly, the story read out, and then whatever
// the family said about it, in their own voices. It turns its own pages, and stops whenever you want.
export default function Slideshow({ state, app, card }) {
  const all = allMemories(familyNow(state), state.memories).filter(m => m.photo || m.tell?.length);
  const first = Math.max(0, all.findIndex(m => m.id === card.id));
  const [at, setAt] = useState(first), [on, setOn] = useState(true), [line, setLine] = useState(-1);
  const m = all[at % Math.max(1, all.length)], stop = useRef(null);
  const voices = m ? state.memories.filter(x => x.itemId === m.id && x.clip) : [];

  useEffect(() => {
    if (!m || !on) return;
    const c = new AbortController(); stop.current = c;
    (async () => {
      voice.unlock();
      await new Promise(r => setTimeout(r, 900));
      for (const [i, text] of (m.tell ?? [m.title]).entries()) { if (c.signal.aborted) return; setLine(i); await voice.say({ text: i ? text : `${m.year}. ${text}`, role: 'tara', pace: 'slow' }, c.signal).catch(() => {}); }
      for (const v of voices) { if (c.signal.aborted) return; setLine(-2); await voice.say({ clip: v.clip, seconds: v.seconds, text: v.words ?? '', role: v.from }, c.signal).catch(() => {}); }
      if (c.signal.aborted) return;
      await new Promise(r => setTimeout(r, 2200));
      if (!c.signal.aborted) { setLine(-1); setAt(a => (a + 1) % all.length); }
    })();
    return () => c.abort();
  }, [at, on, m?.id]);

  if (!m) return <p>The album is empty. Hang the first memory and it will be here.</p>;
  const turn = d => { stop.current?.abort(); voice.cue('ping'); setLine(-1); setAt(a => (a + d + all.length) % all.length); };
  const lines = m.tell ?? [m.title];
  return (
    <div className="slideshow">
      <figure className="slide" key={m.id}>
        {m.photo ? <img src={photoSrc(m.photo)} alt={m.title} className={`drift d${at % 4}`} /> : <div className="no-photo slide-blank"><span>{m.year}</span></div>}
        <figcaption>
          <span className="slide-year">{m.year}</span>
          <span className="slide-title">{m.title}</span>
          <span className="slide-line" aria-live="polite">{line >= 0 ? lines[line] : line === -2 ? 'The family remembers…' : '\u00a0'}</span>
        </figcaption>
      </figure>
      {m.people?.length > 0 && <ul className="slide-faces" aria-label="Who was there">{m.people.map(id => <li key={id}><Face id={id} size={44} /><span>{nameOf(id)}</span></li>)}</ul>}
      <div className="choices slide-keys">
        <button type="button" className="btn" onClick={() => turn(-1)} aria-label="The page before">‹</button>
        <button type="button" className="btn primary" onClick={() => { stop.current?.abort(); voice.unlock(); setOn(o => !o); }}><Icon name={on ? 'stop' : 'play'} size={24} />{on ? 'Pause' : 'Play'}</button>
        <button type="button" className="btn" onClick={() => turn(1)} aria-label="The next page">›</button>
        <button type="button" className="btn" onClick={() => app.open('memory', { id: m.id })}>Open this page</button>
      </div>
      <LookingToo viewer={state.viewer} app={app} />
      <p className="note">{at + 1} of {all.length}</p>
    </div>
  );
}
