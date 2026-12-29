import { useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore } from 'react';
import Icon from './Icon.jsx';

const PROMPT = { listening: 'I’m listening. Talk now, then tap the red button to send.', thinking: 'One moment.', idle: 'Or type what happened' };
// For someone who wants it simple: four things, said plainly, each a big button.
const EASY = [['tv', 'tv', 'Family news'], ['say', 'mic', 'Say something'], ['pictures', 'photo', 'Pictures'], ['everyone', 'phone', 'Call someone']];

const narrow = matchMedia('(max-width: 759px)');
const watchWidth = changed => { narrow.addEventListener('change', changed); return () => narrow.removeEventListener('change', changed); };

export default function Dock({ dockRef, card, feedback, hint, voiceState, heard, onSend, onMic, onRooms, onOpen, inputRef, muted, onSound, easy, fresh }) {
  const [text, setText] = useState('');
  const listening = voiceState === 'listening';
  // A phone has no room for the field until somebody wants to type.
  const phone = useSyncExternalStore(watchWidth, () => narrow.matches);
  const [typing, setTyping] = useState(false);
  const field = useRef(null), keys = useRef(null);
  useEffect(() => { if (typing) field.current?.focus(); }, [typing]);
  useImperativeHandle(inputRef, () => ({ focus: () => (phone ? setTyping(true) : field.current?.focus()) }), [phone]);
  const shut = () => { setTyping(false); keys.current?.focus(); };
  const send = e => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim()); setText('');
    if (phone) shut();
  };
  const input = (
    <>
      <label className="sr-only" htmlFor="prompt">Say or type what you need</label>
      <input id="prompt" ref={field} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Escape' && phone) { e.stopPropagation(); setText(''); shut(); } }}
        placeholder={voiceState === 'idle' || !PROMPT[voiceState] ? (phone ? 'Ask me' : PROMPT.idle) : PROMPT[voiceState]} autoComplete="off" enterKeyHint="send" />
    </>
  );
  // How long it has been listening, so it is plain that it is recording and that a tap sends it.
  const [secs, setSecs] = useState(0);
  useEffect(() => { if (!listening) return setSecs(0); const t = setInterval(() => setSecs(n => n + 1), 1000); return () => clearInterval(t); }, [listening]);
  // The first time, a note points at the button and says what to do. Gone once it has been used, or put away.
  // A browser driven by the walkthrough checks is not a first-time visitor, so it is not shown there.
  const [coach, setCoach] = useState(() => { try { return !navigator.webdriver && !localStorage.getItem('gd-spoke'); } catch { return false; } });
  const spoke = () => { try { localStorage.setItem('gd-spoke', '1'); } catch { /* private mode keeps nothing */ } setCoach(false); };
  const press = () => { spoke(); onMic(); };
  const speak = (
    <span className="mic-wrap">
      {coach && !listening && !card && (
        <span className="mic-coach" role="note">
          <b>Tap here and just talk.</b> Say what happened at home, like “Dadi made kheer”, or where to go, like “the kitchen”.
          <button type="button" className="btn small" onClick={spoke}>Got it</button>
        </span>
      )}
      <button type="button" className={`btn mic${listening ? ' on' : ' primary'}${coach && !listening ? ' beckon' : ''}`} aria-pressed={listening} onClick={press}
        aria-label={listening ? `Listening for ${secs} seconds. Tap to send` : 'Tap to talk'}>
        <Icon name="mic" />{listening ? <span className="mic-live"><span className="mic-dot" aria-hidden="true" />{`Tap to send · ${secs}s`}</span> : 'Tap to talk'}
      </button>
    </span>
  );
  const submit = <button type="submit" className="btn primary"><Icon name="send" size={24} />Send</button>;
  const tell = <button type="button" className="btn tell-family" onClick={() => onOpen('say')}><Icon name="heart" size={24} />Tell family</button>;
  const more = <button type="button" className="btn" aria-current={card === 'rooms' ? 'page' : undefined} onClick={onRooms}><Icon name="home" size={24} />More</button>;
  const line = listening ? heard || PROMPT.listening : feedback.text || hint;
  return (
    <footer className="dock" ref={dockRef}>
      <div className={`feedback is-${voiceState}`} role="status" aria-live="polite">
        <p>{line}</p>
        {!listening && feedback.action && <button type="button" className="btn primary" onClick={feedback.action.run}>{feedback.action.label}</button>}
        {!listening && feedback.action?.also && <button type="button" className="btn" onClick={feedback.action.also.run}>{feedback.action.also.label}</button>}
      </div>
      <button type="button" className="btn sound" aria-pressed={!muted} onClick={onSound}><Icon name={muted ? 'soundOff' : 'soundOn'} size={24} />{muted ? 'Sound off' : 'Sound on'}</button>
      {easy ? (
        <div className="easybar">
          {EASY.map(([id, icon, label]) => <button type="button" key={id} className="btn" onClick={() => onOpen(id)}><Icon name={icon} />{label}{id === 'pictures' && fresh > 0 && <em>{fresh} new</em>}</button>)}
          <button type="button" className={`btn mic${listening ? ' on' : ''}`} aria-pressed={listening} onClick={onMic}><Icon name="mic" />{listening ? 'Stop' : 'Or just tell me what you want'}</button>
        </div>
      ) : phone ? (
        <>
          {typing && (
            <form className="bar typing" onSubmit={send} onBlur={e => { if (!text.trim() && !e.currentTarget.contains(e.relatedTarget)) setTyping(false); }}>
              {input}{submit}
            </form>
          )}
          <div className="bar thumbs">
            {tell}{speak}
            <div>
              {more}
              {/* Keeping the field's focus, so this closes it rather than closing and opening again. */}
              <button type="button" className="btn keys" ref={keys} aria-label="Type instead" aria-expanded={typing} onPointerDown={e => e.preventDefault()} onClick={() => setTyping(!typing)}><Icon name="keyboard" size={24} />Type</button>
            </div>
          </div>
        </>
      ) : (
        <form className="bar" onSubmit={send}>
          {speak}{input}
          {text.trim() ? submit : tell}
          {more}
        </form>
      )}
    </footer>
  );
}
