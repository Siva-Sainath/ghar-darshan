import home from '../data/home.json';
import { clockWords } from '../core/callwindow.js';
import Icon from './Icon.jsx';

const time = c => { const [h, m] = c.time.split(':').map(Number); return clockWords(h * 60 + m).replace(' ', '\u00a0'); };

export default function TopBar({ barRef, name, muted, onSound, onOpen }) {
  return (
    <header className="top" ref={barRef}>
      <h1 className="sign">Ghar Darshan</h1>
      <p className="clocks">{home.clocks.map(c => <span key={c.city}>{c.city} <b>{time(c)}</b></span>)}</p>
      <nav aria-label="The house">
        <button type="button" className="btn" onClick={() => onOpen('everyone')}><Icon name="people" size={24} />Who is free</button>
        <button type="button" className="btn" onClick={() => onOpen('decorate')}><Icon name="brush" size={24} />Decorate</button>
        <button type="button" className="btn" aria-pressed={!muted} onClick={onSound}><Icon name={muted ? 'soundOff' : 'soundOn'} size={24} />{muted ? 'Sound off' : 'Sound on'}</button>
        <button type="button" className="btn" onClick={() => onOpen('easy')}><Icon name="eye" size={24} />Make it comfy</button>
        <button type="button" className="btn" onClick={() => onOpen('who')}><Icon name="person" size={24} />You are {name}</button>
      </nav>
    </header>
  );
}
