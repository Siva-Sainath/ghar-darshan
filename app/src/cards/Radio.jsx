import { useEffect, useRef, useState } from 'react';
import { voice, needsOf } from '../state/store.js';
import { STATIONS } from './radioStations.js';
import Bars from '../ui/Bars.jsx';
import Icon from '../ui/Icon.jsx';

// News to listen to. No need to look: every story is announced, and arrows and voice work it.
export default function Radio({ state, app, card }) {
  const [station, setStation] = useState('today');
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(Boolean(needsOf(state).slow));
  const [again, setAgain] = useState(0);
  const items = STATIONS[station].items(state);
  const item = items[Math.min(at, items.length - 1)];
  const step = d => { setAt(Math.max(0, Math.min(items.length - 1, at + d))); setPlaying(true); };
  const replay = () => { setAgain(n => n + 1); setPlaying(true); };

  useEffect(() => { app.engine.setRadio(playing); return () => app.engine.setRadio(false); }, [playing]);
  useEffect(() => {
    if (!playing) return;
    const stop = new AbortController(), pace = slow ? 'slow' : 'normal';
    (async () => {
      const lines = item ? [{ text: `${at ? 'Next' : 'First'}, ${item.who}.`, role: 'tara' }, ...item.lines] : [{ text: 'Nothing here yet.', role: 'tara' }];
      for (const line of lines) { await voice.say({ ...line, pace }, stop.signal); if (stop.signal.aborted) return; }
      if (item && at < items.length - 1 && !needsOf(state).waits) setAt(at + 1); else setPlaying(false);
    })();
    return () => stop.abort();
  }, [playing, station, at, slow, again]);

  useEffect(() => {
    if (card.command === 'next') step(1);
    if (card.command === 'again') replay();
    if (card.command === 'slower') setSlow(true);
    if (card.command === 'pause' || card.command === 'stop') setPlaying(false);
  }, [card.stamp]);

  const keys = useRef(null);
  keys.current = e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  };
  useEffect(() => { const f = e => keys.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);

  const knob = Object.keys(STATIONS).indexOf(station);
  return (
    <>
      <div className="radio" aria-hidden="true">
        <span className="dial">{Object.values(STATIONS).map((s, i) => <i key={s.label} className={i === knob ? 'on' : ''} />)}</span>
        <span className="knob" style={{ transform: `rotate(${knob * 60 - 60}deg)` }} />
      </div>
      <div className="stations">
        {Object.entries(STATIONS).map(([id, s]) => <button type="button" key={id} className="btn big" aria-pressed={station === id} onClick={() => { setStation(id); setAt(0); setPlaying(true); }}>{s.label}</button>)}
      </div>
      <div className="caption">
        <p className="speaker">{item ? item.who : 'Radio'} <Bars on={playing} /></p>
        <p>{item ? item.title : 'Nothing here yet.'}</p>
      </div>
      <div className="choices pager">
        <button type="button" className="btn primary big" onClick={() => setPlaying(!playing)}><Icon name={playing ? 'stop' : 'play'} size={24} />{playing ? 'Pause' : 'Play'}</button>
        <button type="button" className="btn big" onClick={replay}>Again</button>
        <button type="button" className="btn big" aria-pressed={slow} onClick={() => setSlow(!slow)}>Slower</button>
        <button type="button" className="btn big" onClick={() => step(1)}>Next</button>
      </div>
    </>
  );
}
