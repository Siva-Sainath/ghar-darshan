import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoom } from '../world/room.js';
import { nameOf } from '../state/store.js';
import { Picture, Caption, whoIs } from './OnAir.jsx';

const ACTIVITY = { dadi: 'free', anjali: 'watching TV' };

// The living room, full screen. The story plays on its television; people and things can be tapped.
export default function LivingRoom({ state, free, showing, mark, roomRef, onOpen, more, onMore }) {
  const host = useRef(null);
  const room = useRef(null);
  const [at, setAt] = useState(null);
  useLayoutEffect(() => {
    const r = createRoom(host.current, { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches || state.still, onLayout: setAt });
    room.current = r;
    roomRef.current = r;
    return () => { roomRef.current = null; r.destroy(); };
  }, [state.still]);
  useEffect(() => { room.current.setViewer(state.viewer); }, [state.viewer, state.still]);
  useEffect(() => { if (free) room.current.setFree(free); }, [free, state.still]);
  useEffect(() => { room.current.setTv(showing); }, [showing]);

  const captionTop = at && at.screen.top + at.screen.height + 26;
  return (
    <section className="inside" aria-label="The TV room">
      <div className="room-host" ref={host} />
      {at && at.spots.map(s => (
        <button type="button" key={s.id} className={`spot${s.id === 'radio' ? ' low' : ''}`} style={{ left: s.left, top: s.top, width: s.width, height: s.height }}
          onClick={() => onOpen(s.id, s.who)}>
          <span className="tag">{s.label ?? (s.id === 'you' ? <><b>You</b> {nameOf(s.who)}</> : <><b>{whoIs(state, s.who)}</b> {ACTIVITY[s.who] ?? ''}</>)}</span>
        </button>
      ))}
      {at && <Picture state={state} mark={mark} style={at.screen} />}
      {at && showing && <Caption state={state} more={more} onMore={onMore} style={{ top: captionTop, left: Math.max(8, at.screen.left), width: Math.min(at.screen.width, window.innerWidth - 16) }} />}
    </section>
  );
}
