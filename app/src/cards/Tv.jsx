import { useEffect, useState } from 'react';
import { useShow, whoIs } from '../ui/OnAir.jsx';
import { director, voice, set, react, tonight, needsOf, nameOf } from '../state/store.js';
import { PRESENTERS } from '../voice/presenters.js';
import { kindsFor } from '../core/family.js';
import reactions from '../data/reactions.json';
import Icon from '../ui/Icon.jsx';
import Why from './Why.jsx';

export default function Tv({ state, app, card }) {
  const show = useShow();
  const [said, setSaid] = useState('');
  useEffect(() => { setSaid(''); }, [show.story?.id]);
  useEffect(() => { if (director.get().at === 'off') director.start(); }, []);

  const items = tonight(state);
  const { story, tape } = show;
  const onAir = ['story', 'replay'].includes(show.at) && story;
  const about = onAir && !tape ? story.people.find(id => id !== state.viewer && id !== 'desk') : null;

  function answer(kind) {
    react(story.id, kind);
    voice.cue(kind);
    app.mark(kind);
    setSaid(`${reactions.kinds[kind]}. Saved for ${nameOf(story.by === 'desk' ? story.people[0] : story.by)}.`);
  }
  // Said out loud: "laugh at that", "scold him".
  useEffect(() => {
    if (card.kind && onAir && !tape && kindsFor(story, reactions).includes(card.kind)) answer(card.kind);
  }, [card.kind, card.stamp]);

  return (
    <>
      <button type="button" className="btn primary more" onClick={app.closeMore}>Back to the TV</button>
      {about && <button type="button" className="btn" onClick={() => app.open('person', { person: about })}><Icon name="phone" size={24} />Call {nameOf(about)}</button>}

      {onAir && !tape && (
        <>
          <h3>Answer this</h3>
          <div className="choices">{kindsFor(story, reactions).map(k => <button type="button" key={k} className="btn small" onClick={() => answer(k)}>{reactions.kinds[k]}</button>)}</div>
          {said && <p className="note" role="status">{said}</p>}
        </>
      )}

      <div className="extra">
      <h3>On tonight</h3>
      {items.length ? (
        <ol className="tonight">
          {items.map(({ story: s, why }) => (
            <li key={s.id}><button type="button" className="btn row" aria-current={story?.id === s.id ? 'true' : undefined} onClick={() => director.play(s)}><b>{s.headline}</b><small>{why}</small></button></li>
          ))}
        </ol>
      ) : <p>Nothing new yet. A quiet evening is a good time to call.</p>}

      <h3>Who do you want to hear?</h3>
      <p className="note">Tara always reads the news.</p>
      <div className="choices">
        {Object.entries(PRESENTERS).filter(([id]) => id !== 'tara').map(([id, p]) => {
          const on = !state.silent.includes(id);
          return <button type="button" key={id} className="btn small" aria-pressed={on} onClick={() => set({ silent: on ? [...state.silent, id] : state.silent.filter(x => x !== id) })}>{p.name}: {on ? 'on' : 'off'}</button>;
        })}
      </div>

      </div>

      <button type="button" className="btn primary" onClick={() => app.open('chat')}><Icon name="chat" size={24} />Share with the family</button>
      <button type="button" className="btn" onClick={() => app.open('radio')}><Icon name="radio" size={24} />Turn on the radio</button>
      <Why why={card.why} />
      <a className="note" href="/photos/CREDITS.txt" target="_blank" rel="noreferrer">Photo credits</a>
    </>
  );
}
