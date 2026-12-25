import { useSyncExternalStore } from 'react';
import { director, needsOf, nameOf } from '../state/store.js';
import { PRESENTERS } from '../voice/presenters.js';
import reactions from '../data/reactions.json';
import { familyNow } from '../state/store.js';
import { Scene, Photo } from './Screen.jsx';
import Bars from './Bars.jsx';
import Face from './Face.jsx';
import Icon from './Icon.jsx';

export const useShow = () => useSyncExternalStore(director.subscribe, director.get);
// "Rohan, your brother", for someone who asked to be reminded.
export const whoIs = (state, id) => {
  const relation = needsOf(state).whoIsWho && familyNow(state).relation(state.viewer, id);
  return relation ? `${nameOf(id)}, ${relation.line}` : nameOf(id);
};

// What is on the big television: laid over the glass of the set in the room.
export function Picture({ state, mark, style }) {
  const show = useShow();
  const { story, tape } = show;
  const onAir = ['story', 'replay'].includes(show.at) && story;
  return (
    <div className="screen" style={style}>
      {onAir ? (
        <>
          <Scene story={story} tape={show.beat === 'tape' || show.beat === 'turn' ? tape : null} mark={mark ?? show.reaction?.kind} />
          {!tape && story.video ? <video className="photo" src={story.video} autoPlay muted loop playsInline onClick={e => { e.currentTarget.muted = !e.currentTarget.muted; }} title="Play its sound" /> : !tape && story.photo && <Photo key={story.id} story={story} />}
          {show.beat === 'react' && <p className="banner"><Face id={show.reaction.by} size={32} />{nameOf(show.reaction.by)}: {reactions.kinds[show.reaction.kind].toLowerCase()}</p>}
          {tape && <p className="banner">From the family album, {tape.year}</p>}
          {!tape && show.justIn && show.beat !== 'react' && <p className="banner">Just in, from {whoIs(state, story.by)}</p>}
        </>
      ) : (
        <div className="ident"><b>{show.at === 'justin' ? 'Just in' : 'Ghar Darshan'}</b><span>{show.at === 'justin' ? `From ${nameOf(story.by)}` : show.at === 'idle' || show.at === 'off' ? 'That’s all for now.' : 'News from home'}</span></div>
      )}
    </div>
  );
}

// The words, large, under the set, with the show's two buttons.
export function Caption({ state, style, more, onMore }) {
  const show = useShow();
  const { story, tape } = show;
  const onAir = ['story', 'replay'].includes(show.at) && story;
  const idle = show.at === 'idle' || show.at === 'off';
  const teller = show.speaker && (PRESENTERS[show.speaker]?.name ?? nameOf(show.speaker));
  return (
    <div className="caption" style={style}>
      <div className="caption-words">
        {onAir && !tape && <h3>{story.headline}</h3>}
        {onAir && !tape && needsOf(state).whoIsWho && story.by !== 'desk' && <p className="who"><Face id={story.by} size={32} />From {whoIs(state, story.by)}</p>}
        <p className="speaker">{teller ?? 'Ghar Darshan'} <Bars on={Boolean(show.speaker)} /></p>
        {idle ? <p>Watch it again, or call someone who made you smile.</p> : show.line !== story?.headline && <p>{show.line}</p>}
      </div>
      <div className="choices">
        {idle
          ? <button type="button" className="btn primary" onClick={() => director.start()}><Icon name="play" size={24} />Watch again</button>
          : <><button type="button" className="btn primary" onClick={() => director.skip()}><Icon name="next" size={24} />Next</button>
            <button type="button" className="btn" onClick={() => director.stop()}><Icon name="stop" size={24} />Stop</button></>}
        <button type="button" className="btn more" aria-expanded={more} onClick={onMore}>{more ? 'Close' : 'Answer'}</button>
      </div>
    </div>
  );
}
