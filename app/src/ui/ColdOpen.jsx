// The cold open: over the dark living room, tonight's first message just as it was sent. Then it lifts, tilts
// and flies into the headline bar of the news behind it, which forms where it lands.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useShow, bubbleFor } from './OnAir.jsx';
import { still } from './Screen.jsx';
import Face from './Face.jsx';
import { htmlLang } from '../core/showtongues.js';
import { director, familyNow, askedTongue } from '../state/store.js';
import { roomSrc } from '../core/stage.js';
import { FLY_MS } from '../core/coldopen.js';
import { showWords } from '../core/showwords.js';

// Where the headline is on the screen, once the news behind has drawn this story.
function headline(tv, id) {
  const canvas = tv?.querySelector('canvas.news');
  if (!canvas?.dataset.boxes) return null;
  const { on, headline: at } = JSON.parse(canvas.dataset.boxes), box = canvas.getBoundingClientRect();
  return on === id && at ? { x: box.left + at.x, y: box.top + at.y, w: at.w, h: at.h } : null;
}

// Moves the message onto the headline. Only transform and opacity change, so a slow phone keeps up.
function fly(bubble, to) {
  const from = bubble.getBoundingClientRect();
  const dx = to.x + to.w / 2 - (from.left + from.width / 2), dy = to.y + to.h / 2 - (from.top + from.height / 2);
  const small = Math.min(to.w / from.width, to.h / from.height);
  return bubble.animate([
    { transform: 'none', opacity: 1 },
    // Up and over, as if picked off the table.
    { transform: `translate(${dx * .08}px, ${dy * .08 - 34}px) rotate(-5deg) scale(1.04)`, opacity: 1, offset: .24 },
    { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${small})`, opacity: 1, offset: .86 },
    { transform: `translate(${dx}px, ${dy}px) scale(${small})`, opacity: 0 },
  ], { duration: FLY_MS, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'forwards' });
}

export default function ColdOpen({ state }) {
  const show = useShow(), phase = show.cold, story = show.story;
  const { opening, lang } = showWords(askedTongue(state));
  const msg = phase && story ? bubbleFor(story, state) : null;
  const bubble = useRef(null), layer = useRef(null);
  // Said once, to a screen reader, when the message appears.
  const [said, setSaid] = useState('');
  useEffect(() => {
    if (phase === 'message') setSaid(`${msg.from}: ${msg.words} ${opening}`);
    else if (!phase) setSaid('');
  }, [phase]);

  // Next, Space, Escape or a tap goes straight to the news.
  useEffect(() => {
    if (!phase) return;
    const key = e => {
      const onControl = e.target.closest?.('button, a, input, select, textarea');
      if (e.key !== 'Escape' && (onControl || (e.key !== ' ' && e.key !== 'Enter'))) return;
      // Escape would otherwise close the whole set.
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) director.skip();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [Boolean(phase)]);

  useLayoutEffect(() => {
    if (phase !== 'fly' || still()) return;
    let raf = 0, flight = null, tries = 0;
    const go = () => {
      const to = headline(layer.current.parentElement, story.id);
      if (to) flight = fly(bubble.current, to);
      else if (tries++ < 20) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => { cancelAnimationFrame(raf); flight?.cancel(); };
  }, [phase]);

  return (
    <>
      <p className="sr-only" role="status">{said}</p>
      {msg && (
        <div ref={layer} className={`cold ${phase}`} aria-hidden="true" onClick={() => director.skip()}>
          <div className="cold-room" style={{ backgroundImage: `url(${roomSrc(`${familyNow(state).home}-living`)})` }} />
          <div className="cold-mid">
            {phase !== 'tune' && (
              <>
                <div className="cold-bubble" ref={bubble}>
                  <p className="cold-who"><Face id={msg.by} size={64} /><span><b>{story.via || story.clip ? msg.from : msg.name}</b>{msg.time && <time>{msg.time}</time>}</span></p>
                  <p className="cold-words" lang={htmlLang(show.lang)}>{msg.words}</p>
                </div>
                <p className="cold-line" lang={lang}>{opening}</p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
