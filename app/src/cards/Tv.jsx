import { useEffect, useState, useSyncExternalStore } from 'react';
import { director, voice, set, react, tonight, needsOf, nameOf } from '../state/store.js';
import { PRESENTERS } from '../voice/presenters.js';
import { kindsFor } from '../core/family.js';
import reactions from '../data/reactions.json';
import { Scene, Photo } from '../ui/Screen.jsx';
import Bars from '../ui/Bars.jsx';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import home from '../data/home.json';

export const useShow = () => useSyncExternalStore(director.subscribe, director.get);

export default function Tv({ state, app, card }) {
  const show = useShow();
  const [mark, setMark] = useState(null);
  const [said, setSaid] = useState('');
  useEffect(() => { if (director.get().at === 'off') director.start(); }, []);
  useEffect(() => { setMark(null); setSaid(''); }, [show.story?.id]);
  useEffect(() => { if (!mark) return; const t = setTimeout(() => setMark(null), 2500); return () => clearTimeout(t); }, [mark]);

  const items = tonight(state);
  const who = id => (needsOf(state).whoIsWho && home.relation[state.viewer]?.[id] ? `${nameOf(id)}, ${home.relation[state.viewer][id]}` : nameOf(id));
  const { story, tape } = show;
  const onAir = ['story', 'replay'].includes(show.at) && story;
  const idle = show.at === 'idle' || show.at === 'signoff' || show.at === 'off';
  const teller = show.speaker && (PRESENTERS[show.speaker]?.name ?? nameOf(show.speaker));
  const about = onAir && !tape ? story.people.find(id => id !== state.viewer && id !== 'desk') : null;

  function answer(kind) {
    react(story.id, kind);
    voice.cue(kind);
    app.engine.act(state.viewer, kind);
    setMark(kind);
    setSaid(`${reactions.kinds[kind]}. Saved for ${nameOf(story.by === 'desk' ? story.people[0] : story.by)}.`);
  }
  // Said out loud: "laugh at that", "scold him".
  useEffect(() => {
    if (card.kind && onAir && !tape && kindsFor(story, reactions).includes(card.kind)) answer(card.kind);
  }, [card.kind, card.stamp]);

  return (
    <>
      <div className="tvset">
        <div className="screen">
          {onAir ? (
            <>
              <Scene story={story} tape={show.beat === 'tape' || show.beat === 'turn' ? tape : null} mark={mark ?? show.reaction?.kind} />
              {!tape && story.video ? <video className="photo" src={story.video} autoPlay muted loop playsInline onClick={e => { e.currentTarget.muted = !e.currentTarget.muted; }} title="Play its sound" /> : !tape && story.photo && <Photo key={story.id} story={story} />}
              {show.beat === 'react' && <p className="banner"><Face id={show.reaction.by} size={48} />The family reacted: {nameOf(show.reaction.by)}, {reactions.kinds[show.reaction.kind].toLowerCase()}</p>}
              {tape && <p className="banner">From the family album, {tape.year}</p>}
              {!tape && show.justIn && show.beat !== 'react' && <p className="banner">Just in, from {who(story.by)}</p>}
            </>
          ) : (
            <div className="ident"><b>{show.at === 'justin' ? 'Just in' : 'Ghar Darshan'}</b><span>{show.at === 'justin' ? `From ${nameOf(story.by)}` : idle ? 'That is all for now.' : 'News from home'}</span></div>
          )}
        </div>
      </div>

      <div className="caption" aria-live="off">
        {onAir && !tape && <h3>{story.headline}</h3>}
        {onAir && !tape && needsOf(state).whoIsWho && story.by !== 'desk' && <p className="who"><Face id={story.by} size={40} />From {who(story.by)}</p>}
        <p className="speaker">{teller ?? 'Ghar Darshan'} <Bars on={Boolean(show.speaker)} /></p>
        <p>{idle ? 'Watch again, or call someone who made you smile.' : show.line}</p>
      </div>

      <div className="choices">
        {idle
          ? <button type="button" className="btn primary" onClick={() => director.start()}><Icon name="play" size={24} />Watch again</button>
          : <><button type="button" className="btn primary" onClick={() => director.skip()}><Icon name="next" size={24} />Next</button>
            <button type="button" className="btn" onClick={() => director.stop()}><Icon name="stop" size={24} />Stop</button></>}
        {about && <button type="button" className="btn" onClick={() => app.open('person', { person: about })}><Icon name="phone" size={24} />Call {nameOf(about)}</button>}
      </div>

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
      <a className="note" href="/photos/CREDITS.txt" target="_blank" rel="noreferrer">Photo credits</a>
    </>
  );
}
