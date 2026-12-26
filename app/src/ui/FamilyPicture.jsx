import { useEffect, useRef } from 'react';
import { createHome } from '../iso/home.js';
import { familyOf } from '../core/families.js';

// Building one room takes long enough to freeze a phone if six are built at once, so they are built one after
// another, with the screen free to draw and answer taps in between.
let turn = Promise.resolve();
const inTurn = job => { turn = turn.then(() => new Promise(go => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 60))))).then(job).catch(e => console.error(e)); };

// A family's own living room, small and alive: their home style and their people in it. With no id, an empty one.
export default function FamilyPicture({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    let home = null, gone = false;
    inTurn(() => {
      if (gone) return;
      // Drawn once and left: six rooms moving at once is more than a phone can do.
      home = createHome(ref.current, { still: true, framed: true });
      const family = id && familyOf(id);
      const cast = family ? family.cast(family.you).slice(0, 8).map(c => ({ id: c.id, room: 'living', you: c.you })) : [];
      home.set({ room: 'living', home: family?.home ?? 'modern', cast });
    });
    return () => { gone = true; home?.destroy(); };
  }, [id]);
  // Drawn at full size in a box, then shown at half.
  return <span className="picture" aria-hidden="true"><span><canvas ref={ref} /></span></span>;
}
