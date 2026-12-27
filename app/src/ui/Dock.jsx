import { useState } from 'react';
import Icon from './Icon.jsx';

const PROMPT = { listening: 'Listening. Say what happened, or where to go.', thinking: 'One moment.', idle: 'Say what happened at home, or type it' };
// For someone who wants it simple: four things, said plainly, each a big button.
const EASY = [['tv', 'tv', 'Family news'], ['say', 'mic', 'Say something'], ['pictures', 'photo', 'Pictures'], ['everyone', 'phone', 'Call someone']];

const narrow = () => matchMedia('(max-width: 759px)').matches;

export default function Dock({ dockRef, card, feedback, voiceState, heard, onSend, onMic, onRooms, onOpen, inputRef, muted, onSound, easy, fresh }) {
  const [text, setText] = useState('');
  const send = e => { e.preventDefault(); if (text.trim()) { onSend(text.trim()); setText(''); } };
  const listening = voiceState === 'listening';
  return (
    <footer className="dock" ref={dockRef}>
      <div className={`feedback is-${voiceState}`} role="status" aria-live="polite">
        <p>{listening ? heard || PROMPT.listening : feedback.text}</p>
        {!listening && feedback.action && <button type="button" className="btn primary" onClick={feedback.action.run}>{feedback.action.label}</button>}
      </div>
      <button type="button" className="btn sound" aria-pressed={!muted} onClick={onSound}><Icon name={muted ? 'soundOff' : 'soundOn'} size={24} />{muted ? 'Sound off' : 'Sound on'}</button>
      {easy ? (
        <div className="easybar">
          {EASY.map(([id, icon, label]) => <button type="button" key={id} className="btn" onClick={() => onOpen(id)}><Icon name={icon} />{label}{id === 'pictures' && fresh > 0 && <em>{fresh} new</em>}</button>)}
          <button type="button" className={`btn mic${listening ? ' on' : ''}`} aria-pressed={listening} onClick={onMic}><Icon name="mic" />{listening ? 'Stop' : 'Or just tell me what you want'}</button>
        </div>
      ) : (
        <form className="bar" onSubmit={send}>
          <button type="button" className={`btn mic${listening ? ' on' : ''}`} aria-pressed={listening} onClick={onMic}><Icon name="mic" />{listening ? 'Stop' : 'Speak'}</button>
          <label className="sr-only" htmlFor="prompt">Say or type what you need</label>
          <input id="prompt" ref={inputRef} value={text} onChange={e => setText(e.target.value)} placeholder={voiceState === 'idle' || !PROMPT[voiceState] ? (narrow() ? 'Ask me' : PROMPT.idle) : PROMPT[voiceState]} autoComplete="off" enterKeyHint="send" />
          {text.trim() ? <button type="submit" className="btn primary"><Icon name="send" size={24} />Send</button>
            : <button type="button" className="btn tell" onClick={() => onOpen('say')}><Icon name="heart" size={24} />Tell family</button>}
          <button type="button" className="btn" aria-current={card === 'rooms' ? 'page' : undefined} onClick={onRooms}><Icon name="home" size={24} />More</button>
        </form>
      )}
    </footer>
  );
}
