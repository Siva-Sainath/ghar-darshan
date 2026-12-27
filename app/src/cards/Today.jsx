// The question of the day: your answer, by voice or typed, and then everybody else's.
import { useState } from 'react';
import { answerToday, nameOf } from '../state/store.js';
import { useToday, sealed } from '../ui/Today.jsx';
import { questionFor, dayBefore } from '../core/daily.js';
import Recorder from '../ui/Recorder.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';

function Said({ list, me }) {
  return (
    <ol className="answers" tabIndex={0} aria-label="Answers">
      {list.map(a => (
        <li key={a.from}>
          <Face id={a.from} size={44} />
          <div>
            <p><b>{a.from === me ? 'You' : nameOf(a.from)}</b>: {a.text}</p>
            {a.clip && <audio controls src={a.clip} aria-label={`${a.from === me ? 'Your' : `${nameOf(a.from)}’s`} voice`} />}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function Today({ state }) {
  const today = useToday(), me = state.viewer;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState('');
  if (!today) return <p className="announce" role="status">One moment.</p>;
  const { day, question, mine, others, answers } = today;
  const earlier = state.daily.filter(a => a.day === dayBefore(day));
  async function give(said) {
    setBusy(true);
    setWhy('');
    const out = await answerToday(day, said);
    setBusy(false);
    if (out.why) setWhy(out.why);
  }
  return (
    <div className="answer">
      <p className="lead">{question}</p>
      {mine ? (
        <>
          <Said list={[...answers].sort((a, b) => a.at - b.at)} me={me} />
          <p className="note" role="status">{mine.waiting ? 'Yours is waiting for the network, and will go by itself.' : answers.length > 1 ? 'Everyone who has answered can hear yours.' : 'Yours is in. The others hear it once they answer.'}</p>
        </>
      ) : (
        <>
          <p className="announce">{sealed(others)}</p>
          {others.length > 0 && (
            <ul className="sealed" aria-label="Answers you can hear after yours">
              {others.map(id => <li key={id}><Face id={id} size={44} /><span>{nameOf(id)}</span><em>Sealed</em></li>)}
            </ul>
          )}
          {busy ? <p className="announce" role="status">Writing it down.</p> : <Recorder main label="Say it" onDone={give} />}
          <form className="compose" onSubmit={e => { e.preventDefault(); if (text.trim() && !busy) give({ text: text.trim() }); }}>
            <label className="sr-only" htmlFor="today-words">Your answer</label>
            <textarea id="today-words" rows="2" maxLength={300} value={text} onChange={e => setText(e.target.value)} placeholder="Or type it" />
            <button type="submit" className="btn primary" disabled={busy}><Icon name="send" size={24} />Send</button>
          </form>
          {why && <p className="announce" role="alert">{why}</p>}
          <p className="note">Everyone at home who answers can hear it.</p>
        </>
      )}
      {earlier.length > 0 && (
        <details className="earlier">
          <summary>Yesterday: {questionFor(dayBefore(day))}</summary>
          <Said list={earlier} me={me} />
        </details>
      )}
    </div>
  );
}
