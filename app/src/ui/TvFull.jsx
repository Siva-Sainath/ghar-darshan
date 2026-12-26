import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Picture, Caption } from './OnAir.jsx';
import Cheers from './Cheers.jsx';
import Icon from './Icon.jsx';
import TuneIn from './TuneIn.jsx';
import '../tv.css';

// The view has gone into the television: the news fills the whole screen, and the words are said along the bottom.
export default function TvFull({ state, mark, onMark, more, onMore, onBack, onSound, onTell, onMic, voiceState, heard, feedback }) {
  const words = useRef(null), [foot, setFoot] = useState(0);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(() => setFoot(words.current?.offsetHeight ?? 0));
    watch.observe(words.current);
    return () => watch.disconnect();
  }, []);
  const listening = voiceState === 'listening';
  // What the home heard, said over the picture for a few seconds, since the bar is behind the TV.
  const told = listening ? heard || 'Listening. Say “next”, “laugh at that” or “go to the kitchen”.' : feedback?.text;
  const [shown, setShown] = useState('');
  const first = useRef(told);
  useEffect(() => {
    if (told === first.current) return;
    first.current = null;
    setShown(told);
    if (listening || feedback?.action) return;
    const t = setTimeout(() => setShown(''), 5000);
    return () => clearTimeout(t);
  }, [told, listening, feedback]);
  return (
    <section className="tvfull" aria-label="Family TV" style={{ '--foot': `${foot}px` }}>
      <header>
        <button type="button" className="btn" onClick={onBack}><Icon name="home" size={24} />Back<span className="wide">to the room</span></button>
        <h1 className="sr-only">Family TV</h1>
        <button type="button" className="btn" aria-pressed={!state.muted} onClick={onSound}><Icon name={state.muted ? 'soundOff' : 'soundOn'} size={24} />{state.muted ? 'Sound off' : 'Sound on'}</button>
        <button type="button" className={`btn mic${listening ? ' on' : ''}`} aria-pressed={listening} onClick={onMic}><Icon name="mic" size={24} />{listening ? 'Stop' : 'Speak'}</button>
      </header>
      <div className="tvheard" role="status" aria-live="polite">
        {shown && <p>{shown}{!listening && feedback?.action && <button type="button" className="btn primary" onClick={feedback.action.run}>{feedback.action.label}</button>}</p>}
      </div>
      <Picture state={state} mark={mark} foot={foot} />
      <TuneIn />
      <Cheers state={state} mark={mark} onMark={onMark} />
      <div className="tvwords" ref={words}><Caption state={state} more={more} onMore={onMore} onTell={onTell} /></div>
    </section>
  );
}
