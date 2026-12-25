import { useEffect, useRef, useState } from 'react';
import welcome from '../data/welcome.json';
import { listenTo } from '../core/needs.js';
import { get, applyNeeds, voice } from '../state/store.js';
import { listen } from '../voice/listen.js';
import Icon from './Icon.jsx';

export const lineFor = reply => welcome.replies[reply] ?? welcome[reply];
export const speak = (line, signal) => voice.say({ text: line.text, audio: line.audio, role: 'tara' }, signal);

// Tara asks, you tell her in your own words, and the house changes to suit. No list to pick from.
export default function Welcome({ onDone, boxRef }) {
  const [text, setText] = useState('');
  const [reply, setReply] = useState(null);
  const [hearing, setHearing] = useState(false);
  const [micNote, setMicNote] = useState('');
  const talk = useRef(null), stopMic = useRef(null), timer = useRef(0);
  const hush = () => { talk.current?.abort(); talk.current = new AbortController(); return talk.current.signal; };

  useEffect(() => {
    const signal = hush();
    (async () => { await speak(welcome.ask, signal); if (!signal.aborted) await speak(welcome.private, signal); })();
    return () => { talk.current.abort(); stopMic.current?.(); clearTimeout(timer.current); };
  }, []);

  function answer(words) {
    if (!words.trim()) return;
    stopMic.current?.(); setHearing(false); clearTimeout(timer.current);
    const out = listenTo(words, get().needs[get().viewer]);
    if (out.needs.length) applyNeeds(out.settings);
    setReply(out.reply);
    setText('');
    const signal = hush();
    speak(lineFor(out.reply), signal);
    // Long enough to read the answer, then in we go.
    if (out.reply !== 'unclear') timer.current = setTimeout(() => onDone(out.settings), 4500);
  }
  function mic() {
    if (hearing) { stopMic.current?.(); return setHearing(false); }
    hush();
    setHearing(true); setMicNote('');
    stopMic.current = listen({
      onInterim: setText,
      onWords: words => { setHearing(false); answer(words); },
      onFail: () => { setHearing(false); setMicNote('I couldn’t hear the mic here. You can type it instead.'); },
      onLevel: () => {},
    });
  }

  return (
    <section className="arrival" aria-labelledby="welcome-ask">
      <div className="board welcome" ref={boxRef}>
        <h2 id="welcome-ask" aria-live="polite">{reply ? lineFor(reply).text : welcome.ask.text}</h2>
        {!reply && <p className="lead">{welcome.private.text}</p>}
        {(!reply || reply === 'unclear') && (
          <>
            <button type="button" className={`btn primary big talk${hearing ? ' recording' : ''}`} onClick={mic}><Icon name="mic" />{hearing ? 'I’m listening' : 'Talk to me'}</button>
            <form className="tell" onSubmit={e => { e.preventDefault(); answer(text); }}>
              <label className="sr-only" htmlFor="tell">Tell Tara in your own words</label>
              <input id="tell" value={text} onChange={e => setText(e.target.value)} placeholder="Or type it here" autoComplete="off" />
              <button type="submit" className="btn">Tell her</button>
            </form>
            {micNote && <p className="note" role="status">{micNote}</p>}
            <button type="button" className="btn fine" onClick={() => { hush(); speak(welcome.fine, talk.current.signal); onDone(null, talk.current); talk.current = new AbortController(); }}>I’m fine</button>
          </>
        )}
      </div>
    </section>
  );
}
