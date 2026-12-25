import { useState } from 'react';
import Icon from './Icon.jsx';

const ROOMS = [['tv', 'tv', 'Family TV'], ['cook', 'pot', 'Cooking Help'], ['study', 'study', 'Career & Advice'], [null, 'home', 'Home'], ['chat', 'chat', 'Family chat'], ['radio', 'radio', 'Radio']];
const PROMPT = { listening: 'Listening. Say what you need.', thinking: 'One moment.', idle: 'Say or type what you need' };

export default function Dock({ inRoom, dockRef, card, feedback, voiceState, heard, onSend, onMic, onOpen, inputRef }) {
  const [text, setText] = useState('');
  const send = e => { e.preventDefault(); if (text.trim()) { onSend(text.trim()); setText(''); } };
  const listening = voiceState === 'listening';
  return (
    <footer className={`dock${card ? ' has-card' : ''}${inRoom ? ' in-room' : ''}`} ref={dockRef}>
      <div className={`feedback is-${voiceState}`} role="status" aria-live="polite">
        <p>{listening ? heard || PROMPT.listening : feedback.text}</p>
        {!listening && feedback.action && <button type="button" className="btn primary" onClick={feedback.action.run}>{feedback.action.label}</button>}
      </div>
      <form className="bar" onSubmit={send}>
        <button type="button" className={`btn mic${listening ? ' on' : ''}`} aria-pressed={listening} onClick={onMic}><Icon name="mic" />{listening ? 'Stop' : 'Speak'}</button>
        <label className="sr-only" htmlFor="prompt">Say or type what you need</label>
        <input id="prompt" ref={inputRef} value={text} onChange={e => setText(e.target.value)} placeholder={PROMPT[voiceState] ?? PROMPT.idle} autoComplete="off" enterKeyHint="send" />
        <button type="submit" className="btn primary"><Icon name="send" size={24} />Send</button>
      </form>
      <nav className="rooms" aria-label="Rooms">
        {ROOMS.map(([name, icon, label]) => (
          <button type="button" key={label} className="btn room" aria-current={card === name && name ? 'page' : undefined} onClick={() => onOpen(name)}><Icon name={icon} />{label}</button>
        ))}
      </nav>
    </footer>
  );
}
