import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createHome } from '../iso/home.js';
import { drawScene, SCENE_W, SCENE_H } from '../art/scenes.js';
import { canvas as surface } from '../art/draw.js';
import { director, familyNow } from '../state/store.js';

// People and doors are always labelled; things show theirs on hover or focus, and on a first visit.
// Jars stand close together, so only one with something for you is named then.
// A button at least 48px each way, round the same centre, with small things lying over big ones.
const box = ({ x, y, w, h, kind }) => {
  const width = Math.max(48, w), height = Math.max(48, h);
  return { left: x - (width - w) / 2, top: y - (height - h) / 2, width, height, zIndex: (kind === 'person' ? 2000 : 1000) - Math.min(999, Math.round(width * height / 400)) };
};

// The room that fills the screen, with a real button over everything in it that can be tapped.
export default function Home({ aside, room, homeStyle, cast, still, waiting, intro, label, onPick, homeRef }) {
  const view = useRef(null), home = useRef(null), dragged = useRef(0);
  const [spots, setSpots] = useState([]);

  useLayoutEffect(() => {
    const h = createHome(view.current, { still, onSpots: setSpots });
    home.current = h;
    homeRef.current = h;
    return () => { homeRef.current = null; h.destroy(); };
  }, [still]);
  useLayoutEffect(() => { home.current.set({ room, home: homeStyle, cast, waiting }); }, [room, homeStyle, JSON.stringify(cast), still, waiting]);

  // What is on the news is on the set in the living room too.
  useEffect(() => {
    const tv = surface(SCENE_W, SCENE_H), g = tv.getContext('2d', { willReadFrequently: true });
    const show = () => {
      const now = director.get(), story = ['story', 'replay'].includes(now.at) ? now.story : null;
      if (story) {
        g.imageSmoothingEnabled = false;
        drawScene(g, { ...story, by: familyNow().sprites[story.by] ?? story.by }, still ? 1.5 : performance.now() / 1000, now.beat === 'tape' ? now.tape : null);
      }
      home.current?.set({ tv: story ? tv : null });
    };
    const timer = setInterval(show, still ? 1000 : 120);
    return () => clearInterval(timer);
  }, [still]);

  // A drag moves the view on a phone; letting go over a button must not count as a tap.
  const down = e => {
    const x = e.clientX;
    dragged.current = 0;
    const move = m => { dragged.current = Math.max(dragged.current, Math.abs(m.clientX - x)); };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };

  const named = s => s.kind !== 'thing' || (intro && (!s.id.startsWith('jar-') || label(s).includes('for you')));
  return (
    <main className={`stage${aside ? ` aside ${aside}` : ''}`} onPointerDown={down} aria-label="The home">
      <canvas ref={view} aria-hidden="true" />
      {[...spots].sort((a, b) => a.x - b.x).map(s => (
        <button type="button" key={`${s.kind}-${s.id}`} data-spot={s.id} className={`spot ${s.kind}${named(s) ? ' named' : ''}`} style={box(s)}
          onClick={e => { if (e.detail === 0 || dragged.current <= 6) onPick(s); }}>
          <span className="tag">{label(s)}</span>
        </button>
      ))}
    </main>
  );
}
