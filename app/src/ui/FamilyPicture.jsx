import { useEffect, useRef } from 'react';
import { createHome } from '../iso/home.js';
import { familyOf } from '../core/families.js';

// A family's own living room, small and alive: their home style and their people in it. With no id, an empty one.
export default function FamilyPicture({ id, still }) {
  const ref = useRef(null);
  useEffect(() => {
    const home = createHome(ref.current, { still }), family = id && familyOf(id);
    const cast = family ? family.cast(family.you).slice(0, 8).map(c => ({ id: c.id, room: 'living', you: c.you })) : [];
    home.set({ room: 'living', home: family?.home ?? 'modern', cast });
    return () => home.destroy();
  }, [id, still]);
  // Drawn at full size in a box, then shown at half.
  return <span className="picture" aria-hidden="true"><span><canvas ref={ref} /></span></span>;
}
