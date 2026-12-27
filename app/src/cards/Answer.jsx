// An answer to somebody's news, by voice or typed, that only they get. They may answer back once.
import { useState } from 'react';
import { addReply, storiesOf, nameOf } from '../state/store.js';
import Recorder from '../ui/Recorder.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './cards.css';

export default function Answer({ state, card }) {
  const { story: id, to } = card, me = state.viewer;
  const story = storiesOf(state).find(s => s.id === id);
  // In the order they were said, which is the same on both phones.
  const lines = state.replies.filter(r => r.storyId === id && ((r.from === me && r.to === to) || (r.from === to && r.to === me))).sort((a, b) => a.at - b.at);
  const answered = lines.some(r => r.from === me);
  const [text, setText] = useState('');
  function send(e) {
    e.preventDefault();
    if (text.trim()) addReply(id, to, { text: text.trim() });
  }
  return (
    <div className="answer">
      {story && <p className="lead"><span className="by">About this news</span>{story.headline}</p>}
      {lines.length > 0 && (
        <ol className="answers">
          {lines.map(r => (
            <li key={r.id}>
              <Face id={r.from} size={44} />
              <div>
                <p><b>{r.from === me ? 'You' : nameOf(r.from)}</b>{r.text ? `: ${r.text}` : ''}</p>
                {r.clip && <audio controls src={r.clip} aria-label={`${r.from === me ? 'Your' : `${nameOf(r.from)}’s`} voice`} />}
              </div>
            </li>
          ))}
        </ol>
      )}
      {answered ? <p className="announce" role="status">Sent. Only {nameOf(to)} gets your answer.</p> : (
        <>
          <Recorder main label={lines.length ? 'Say it back' : 'Say it'} onDone={({ clip, seconds }) => addReply(id, to, { clip, seconds })} />
          <form className="compose" onSubmit={send}>
            <label className="sr-only" htmlFor="answer-words">Your answer</label>
            <textarea id="answer-words" rows="2" maxLength={500} value={text} onChange={e => setText(e.target.value)} placeholder="Or type it" />
            <button type="submit" className="btn primary"><Icon name="send" size={24} />Send</button>
          </form>
          <p className="note">Only {nameOf(to)} gets this.</p>
        </>
      )}
    </div>
  );
}
