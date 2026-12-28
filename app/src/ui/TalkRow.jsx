import { useEffect, useRef, useState } from 'react';
import { listen, HEARING } from '../voice/listen.js';
import { voice } from '../state/store.js';
import Icon from './Icon.jsx';

// Say it or type it. Used wherever a step can be answered in your own words.
export default function TalkRow({ label, onWords, onStart, speakOnly }) {
  const [text, setText] = useState('');
  const [hearing, setHearing] = useState(false);
  const [note, setNote] = useState('');
  const [failed, setFailed] = useState(false);
  const stop = useRef(null);
  useEffect(() => () => stop.current?.cancel(), []);

  const done = words => { if (!words.trim()) return; stop.current?.cancel(); setHearing(false); setText(''); setNote(''); onWords(words); };
  function mic() {
    if (hearing) return stop.current?.();
    voice.unlock();
    onStart?.();
    setHearing(true); setNote('');
    stop.current = listen({
      onInterim: setText,
      onWords: words => { setHearing(false); done(words); },
      onFail: why => { setHearing(false); setFailed(why !== 'silent'); setNote(HEARING[why] ?? HEARING.mic); },
      onLevel: () => {},
    });
  }
  return (
    <>
      <form className={`tell${speakOnly && !failed ? ' only' : ''}`} onSubmit={e => { e.preventDefault(); done(text); }}>
        <button type="button" className={`btn${hearing ? ' recording' : ''}`} aria-pressed={hearing} onClick={mic}><Icon name="mic" size={24} />{hearing ? 'Tap to send' : 'Tap to talk'}</button>
        {(!speakOnly || failed) && (
          <>
            <label className="sr-only" htmlFor="talk-row">{label}</label>
            <input id="talk-row" value={text} onChange={e => setText(e.target.value)} placeholder={hearing ? 'I’m listening' : label} autoComplete="off" />
            <button type="submit" className="btn">OK</button>
          </>
        )}
      </form>
      {note && <p className="note" role="status">{note}</p>}
    </>
  );
}
