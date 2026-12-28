import { clockWords } from '../core/callwindow.js';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { sundayShow } from '../core/sunday.js';

const time = c => { const [h, m] = c.time.split(':').map(Number); return clockWords(h * 60 + m).replace(' ', '\u00a0'); };

export default function TopBar({ barRef, family, muted, onSound, onOpen, onSecret }) {
  // Five taps on the name board, like thumping an old set. A phone has no room for the board, so the clocks in its
  // place take the thumps too.
  const taps = useRef({ n: 0, at: 0 });
  const thump = () => { const now = Date.now(), t = taps.current; t.n = now - t.at < 900 ? t.n + 1 : 1; t.at = now; if (t.n === 5) { t.n = 0; onSecret(); } };
  // The clocks move on their own.
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 20_000); return () => clearInterval(t); }, []);
  return (
    <header className="top" ref={barRef}>
      <h1 className="sign" onClick={thump}>Ghar Darshan</h1>
      <SundayPill onOpen={onOpen} />
      <p className="clocks" onClick={thump}>{family.clocks.map(c => <span key={c.city}>{c.city} <b>{time(c)}</b></span>)}</p>
      <nav aria-label="The house">
        <button type="button" className="btn sound" aria-pressed={!muted} onClick={onSound}><Icon name={muted ? 'soundOff' : 'soundOn'} size={24} />{muted ? 'Sound off' : 'Sound on'}</button>
        <button type="button" className="btn" onClick={() => onOpen('easy')}><Icon name="sliders" size={24} />Settings</button>
      </nav>
    </header>
  );
}

// The family show has one fixed time a week, so everyone knows when to sit down together. On the night, it says so.
function SundayPill({ onOpen }) {
  const show = sundayShow();
  return (
    <button type="button" className={`btn sunday${show.live ? ' live' : ''}`} onClick={() => onOpen(show.live ? 'tv' : 'sunday')}
      aria-label={show.live ? 'The Sunday family show is on now. Watch it' : `The family show is ${show.words}`}>
      <Icon name="tv" size={20} />{show.live ? 'Family show on now' : `Family show ${show.words}`}
    </button>
  );
}
