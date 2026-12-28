import { useEffect, useRef, useState } from 'react';
import { familyNow, nameOf, voice } from '../state/store.js';
import { isShared } from '../state/sync.js';
import { voicesHeard, guessRound } from '../core/guesswho.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';

// "Guess who said it": press play, hear one line in someone's own voice, tap their face. Every round ends in a call.
export default function Guess({ state, app }) {
  const people = familyNow(state).people;
  const voices = voicesHeard({ viewer: state.viewer, people, daily: state.daily, notes: state.notes, replies: state.replies, sample: !isShared() });
  const [turn, setTurn] = useState(() => Math.floor(Math.random() * 1000)), [tried, setTried] = useState([]), [playing, setPlaying] = useState(false);
  const round = guessRound(voices, people, state.viewer, turn), stop = useRef(null);
  const right = round && tried.includes(round.answer);

  async function play() {
    if (!round) return;
    stop.current?.abort();
    const c = new AbortController(); stop.current = c;
    voice.unlock(); setPlaying(true);
    const v = round.voice;
    await voice.say(v.clip ? { clip: v.clip, seconds: v.seconds, text: v.text, role: v.by } : { text: v.text, role: v.by, audio: v.audio }, c.signal).catch(() => {});
    if (stop.current === c) setPlaying(false);
  }
  useEffect(() => { play(); return () => stop.current?.abort(); }, [turn]);

  function guess(id) {
    if (right || tried.includes(id)) return;
    setTried(t => [...t, id]);
    voice.cue(id === round.answer ? 'ping' : 'tune');
  }

  if (!round) return <p>Nobody’s voice is here yet. When the family answers today’s question or tells a story by voice, you can play.</p>;
  return (
    <article className="guess">
      <button type="button" className="btn primary big" onClick={play}><Icon name={playing ? 'soundOn' : 'play'} size={28} />{playing ? 'Listening…' : 'Hear it again'}</button>
      <p className="big-q">{right ? `Yes! It was ${nameOf(round.answer)}.` : tried.length ? `Not ${nameOf(tried.at(-1))}. Listen once more.` : 'Who said it?'}</p>
      <div className="guess-faces" role="group" aria-label="Pick who said it">
        {round.faces.map(id => (
          <button type="button" key={id} className={`guess-face${tried.includes(id) ? (id === round.answer ? ' right' : ' wrong') : ''}`} disabled={right && id !== round.answer} aria-pressed={tried.includes(id)} onClick={() => guess(id)}>
            <Face id={id} size={88} /><span>{nameOf(id)}</span>
          </button>
        ))}
      </div>
      {right && <>
        {round.voice.text && <p className="heard">“{round.voice.text}”</p>}
        <div className="choices">
          <button type="button" className="btn primary" onClick={() => app.open('person', { person: round.answer })}><Icon name="phone" size={24} />Call {nameOf(round.answer)}</button>
          <button type="button" className="btn" onClick={() => { setTried([]); setTurn(t => t + 1); }}>Another one</button>
        </div>
      </>}
    </article>
  );
}
