// Two people talking about one piece of news: by voice or typed, back and forth, and only the two of them hear it.
// It ends where every story here ends, in a call.
import { useEffect, useRef, useState } from 'react';
import { addReply, storiesOf, nameOf, familyNow, voice } from '../state/store.js';
import { isShared } from '../state/sync.js';
import { sampleAnswer, MOST_LINES } from '../core/talkback.js';
import Recorder from '../ui/Recorder.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';

export default function Answer({ state, card, app }) {
  const { story: id, to } = card, me = state.viewer;
  const story = storiesOf(state).find(s => s.id === id);
  // In the order they were said, which is the same on both phones.
  const lines = state.replies.filter(r => r.storyId === id && ((r.from === me && r.to === to) || (r.from === to && r.to === me))).sort((a, b) => a.at - b.at);
  const full = lines.length >= MOST_LINES;
  const [text, setText] = useState('');
  // In the pretend family nobody else is holding a phone, so the one you answer answers back, and asks you to ring.
  const later = useRef(0);
  useEffect(() => () => clearTimeout(later.current), []);
  const answerBack = () => {
    if (familyNow().key !== 'raichand' || isShared()) return;
    clearTimeout(later.current);
    later.current = setTimeout(() => { const said = sampleAnswer(to, lines.filter(r => r.from === to).length); if (said) { addReply(id, me, { text: said, sample: true }, to); voice.cue('ping'); } }, 3500);
  };
  function send(e) {
    e.preventDefault();
    if (!text.trim() || full) return;
    addReply(id, to, { text: text.trim() });
    setText('');
    answerBack();
  }
  return (
    <div className="answer">
      {story && <p className="lead"><span className="by">About this news</span>{story.headline}</p>}
      {lines.length > 0 && (
        <ol className="answers">
          {lines.map(r => (
            <li key={r.id} className={r.from === me ? 'mine' : undefined}>
              <Face id={r.from} size={44} />
              <div>
                <p><b>{r.from === me ? 'You' : nameOf(r.from)}</b>{r.text ? `: ${r.text}` : ''}</p>
                {r.clip && <audio controls src={r.clip} aria-label={`${r.from === me ? 'Your' : `${nameOf(r.from)}’s`} voice`} />}
                {r.sample && <small className="by">A sample answer from the pretend family</small>}
              </div>
            </li>
          ))}
        </ol>
      )}
      <button type="button" className="btn primary" onClick={() => app?.open('person', { person: to })}><Icon name="phone" size={24} />Call {nameOf(to)}</button>
      {full ? <p className="announce" role="status">That’s a lot to say in writing. Call {nameOf(to)}.</p> : (
        <>
          <Recorder main label={lines.length ? 'Say it back' : 'Say it'} onDone={({ clip, seconds }) => { addReply(id, to, { clip, seconds }); answerBack(); }} />
          <form className="compose" onSubmit={send}>
            <label className="sr-only" htmlFor="answer-words">Your answer</label>
            <textarea id="answer-words" rows="2" maxLength={500} value={text} onChange={e => setText(e.target.value)} placeholder="Or type it" />
            <button type="submit" className="btn primary"><Icon name="send" size={24} />Send</button>
          </form>
          <p className="note">Only {nameOf(to)} hears this.</p>
        </>
      )}
    </div>
  );
}
