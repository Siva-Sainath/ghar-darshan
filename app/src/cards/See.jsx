import { useEffect, useState } from 'react';
import { tonight, messagesOf, storyFor, nameOf, answersIn } from '../state/store.js';
import { answersTo } from '../core/family.js';
import reactions from '../data/reactions.json';
import { Scene, Photo } from '../ui/Screen.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';

// The TV built to be read: one story to a screen, nothing only in sound, and it waits for you.
export default function See({ state, app, card }) {
  const items = tonight(state);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const at = Math.min(i, Math.max(0, items.length - 1));
  const story = items[at]?.story;
  const when = s => messagesOf(state).find(m => storyFor(state, m)?.id === s.id)?.at ?? 'Today';
  const step = d => setI(Math.max(0, Math.min(items.length - 1, at + d)));

  useEffect(() => { if (card.command === 'next') step(1); }, [card.stamp]);
  useEffect(() => {
    if (!auto || !story) return;
    if (at === items.length - 1) return setAuto(false);
    // A slow reading pace.
    const t = setTimeout(() => step(1), 4000 + (story.anchor.length + (story.sidekick?.length ?? 0)) * 110);
    return () => clearTimeout(t);
  }, [auto, at]);

  if (!story) return <p>Nothing new yet. A quiet evening is a good time to call.</p>;
  const answers = answersTo(story, state.viewer, answersIn(state));
  return (
    <>
      <ol className="timeline" aria-label="The stories in order">
        {items.map((x, n) => <li key={x.story.id}><button type="button" className="btn small" aria-current={n === at ? 'step' : undefined} onClick={() => setI(n)}>{n + 1}. {when(x.story)}</button></li>)}
      </ol>
      <p className="who"><Face id={story.by} size={80} /><span>Sent by <b>{nameOf(story.by)}</b></span></p>
      <h3 className="huge">{story.headline}</h3>
      <div className="screen"><Scene story={story} />{story.photo && <Photo key={story.id} story={story} />}</div>
      <p className="huge-text">{story.anchor}</p>
      {story.sidekick && <p className="huge-text">{story.sidekick}</p>}
      {answers.map(r => <p className="who" key={r.by}><Face id={r.by} size={40} /><span><b>{nameOf(r.by)}</b> {reactions.kinds[r.kind].toLowerCase()}: {r.text}</span></p>)}
      <p><b>{story.ask}</b></p>
      <div className="choices pager">
        <button type="button" className="btn" disabled={at === 0} onClick={() => step(-1)}>Back</button>
        <button type="button" className="btn primary big" disabled={at === items.length - 1} onClick={() => step(1)}><Icon name="next" size={24} />Next</button>
        <button type="button" className="btn" aria-pressed={auto} onClick={() => setAuto(!auto)}>Go on by itself</button>
      </div>
    </>
  );
}
