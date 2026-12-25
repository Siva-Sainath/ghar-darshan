import { clockWords } from '../core/callwindow.js';
import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';

const time = c => { const [h, m] = c.time.split(':').map(Number); return clockWords(h * 60 + m).replace(' ', '\u00a0'); };

export default function TopBar({ barRef, family, muted, onSound, onOpen }) {
  // The clocks move on their own.
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 20_000); return () => clearInterval(t); }, []);
  return (
    <header className="top" ref={barRef}>
      <h1 className="sign">Ghar Darshan</h1>
      <p className="clocks">{family.clocks.map(c => <span key={c.city}>{c.city} <b>{time(c)}</b></span>)}</p>
      <nav aria-label="The house">
        <button type="button" className="btn sound" aria-pressed={!muted} onClick={onSound}><Icon name={muted ? 'soundOff' : 'soundOn'} size={24} />{muted ? 'Sound off' : 'Sound on'}</button>
        <button type="button" className="btn" onClick={() => onOpen('easy')}><Icon name="sliders" size={24} />Settings</button>
      </nav>
    </header>
  );
}
