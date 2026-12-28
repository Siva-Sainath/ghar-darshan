import { useEffect, useRef, useState } from 'react';
import { useShow } from './OnAir.jsx';
import { react, voice, answersIn, nameOf, cameIn } from '../state/store.js';
import { isShared } from '../state/sync.js';
import Icon from './Icon.jsx';
import { quickKinds, whoAnswered } from '../core/family.js';
import reactions from '../data/reactions.json';
import Face from './Face.jsx';
import Sticker from './Sticker.jsx';

// One tap while a story plays: the thing flies up the screen, and it is kept for the person whose news it is.
export default function Cheers({ state, mark, onMark, onAnswer }) {
  const show = useShow(), { story } = show;
  const [flying, setFlying] = useState([]);
  const [more, setMore] = useState(false);
  const count = useRef(0), shown = useRef(null);
  function throwUp(kind) {
    const fresh = Array.from({ length: 7 }, (_, i) => ({ key: ++count.current, kind, i, x: 6 + Math.random() * 78, turn: Math.random() * 70 - 35, size: 44 + Math.random() * 40 }));
    setFlying(now => [...now, ...fresh].slice(-28));
  }
  // Yours, whether tapped here, chosen in the list or said out loud; and the family's, as each one speaks.
  useEffect(() => { if (mark) throwUp(mark.kind); }, [mark]);
  useEffect(() => { if (show.beat === 'react' && show.reaction !== shown.current) throwUp(show.reaction.kind); shown.current = show.reaction; }, [show.beat, show.reaction]);

  const onAir = show.at === 'story' && story && !show.cold && !story.voices;
  useEffect(() => { setMore(false); }, [story?.id]);
  const answered = onAir ? whoAnswered(story, state.reactions, answersIn(state)) : {};
  const kinds = onAir ? quickKinds(story, reactions) : [];
  const main = new Set(['love', 'proud', 'scold', 'hug']);
  return (
    <>
      <div className="flying-up" aria-hidden="true">
        {flying.map(f => <span key={f.key} style={{ left: `${f.x}%`, '--turn': `${f.turn}deg`, animationDelay: `${f.i * 70}ms` }} onAnimationEnd={() => setFlying(now => now.filter(x => x.key !== f.key))}><Sticker kind={f.kind} size={f.size} /></span>)}
      </div>
      {onAir && (
        <div className={`cheers${more ? ' is-open' : ''}`} role="group" aria-label="Answer this story">
          {kinds.map(kind => {
            const who = answered[kind] ?? [], mine = who.includes(state.viewer);
            return (
              <button type="button" key={kind} className={kinds.length > 3 && !main.has(kind) ? 'extra' : undefined} aria-pressed={mine} aria-label={`${reactions.names[kind]}${who.length ? `. From ${who.map(id => (id === state.viewer ? 'you' : nameOf(id))).join(', ')}` : ''}`}
                onClick={() => { react(story.id, kind); voice.cue(kind); onMark(kind); }}>
                <Sticker kind={kind} />
                <span>{reactions.names[kind]}</span>
                {who.length > 0 && <i>{who.slice(-2).map(id => <Face key={id} id={id} size={24} />)}</i>}
              </button>
            );
          })}
          {/* Somebody at another phone told this, so there is a person to answer. */}
          {isShared() && story.by !== state.viewer && cameIn(state, story) && (
            <button type="button" aria-label="Answer them" onClick={() => onAnswer(story)}><Icon name="mic" size={30} /><span>Answer</span></button>
          )}
          {kinds.length > 3 && <button type="button" className="more-toggle" aria-expanded={more} onClick={() => setMore(m => !m)}><span>{more ? 'Less' : 'More'}</span></button>}
        </div>
      )}
    </>
  );
}
