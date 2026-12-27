import { createPortal } from 'react-dom';
import { useState } from 'react';
import { get, set } from '../state/store.js';

const STEP = .4;
// Put a piece somewhere else: `dx` metres along the back wall, `dy` metres out from it.
function shift(room, p, dx, dy) {
  const [x0, x1, y0, y1] = p.lim, keep = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)) * 100) / 100;
  const moved = get().moved ?? {};
  set({ moved: { ...moved, [room]: { ...moved[room], [p.id]: [keep(p.dx + dx, x0, x1), keep(p.dy + dy, y0, y1)] } } });
}

// Furniture is moved by dragging its handle, or by choosing it and pressing the arrows.
export default function Arrange({ room, pieces, onLook }) {
  const [chosen, setChosen] = useState(null), [drag, setDrag] = useState(null);
  const piece = pieces.find(p => p.id === chosen) ?? pieces[0];
  // On a phone a piece may be out of view: choosing it brings it to the middle.
  const choose = p => { setChosen(p.id); if (p.x < 60 || p.x > innerWidth - 60) onLook(p.x); };
  const grab = (p, e) => {
    e.stopPropagation(); e.preventDefault(); setChosen(p.id);
    const x = e.clientX, y = e.clientY;
    const move = m => setDrag({ id: p.id, u: m.clientX - x, v: m.clientY - y });
    const up = u => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setDrag(null);
      const du = u.clientX - x, dv = u.clientY - y, [a, b] = p.ex, [c, d] = p.ey, det = a * d - c * b;
      if (u.type === 'pointerup' && Math.hypot(du, dv) > 6) shift(room, p, (du * d - dv * c) / det, (dv * a - du * b) / det);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const reset = () => { const { [room]: _, ...rest } = get().moved ?? {}; set({ moved: rest }); };
  return (<>
    <div className="arrange-handles">
      {pieces.map(p => <button type="button" key={p.id} className="handle" aria-pressed={piece?.id === p.id} style={{ left: Math.max(56, Math.min(innerWidth - 56, p.x)), top: p.y, transform: drag?.id === p.id ? `translate(calc(-50% + ${drag.u}px), calc(-50% + ${drag.v}px))` : undefined }} onPointerDown={e => grab(p, e)} onClick={() => choose(p)}>{p.label}</button>)}
    </div>
    {createPortal(
      <section className="arrange-bar" aria-label="Move the furniture">
        <p>{piece ? `Drag a name, or move the ${piece.label.toLowerCase()} with the arrows.` : 'Nothing moves in this room.'}</p>
        {pieces.length > 1 && <div className="choices">{pieces.map(p => <button type="button" key={p.id} className="btn small" aria-pressed={piece?.id === p.id} onClick={() => choose(p)}>{p.label}</button>)}</div>}
        {piece && <div className="choices">
          {[['Left', -STEP, 0], ['Right', STEP, 0], ['Back', 0, -STEP], ['Forward', 0, STEP]].map(([name, dx, dy]) => <button type="button" key={name} className="btn small" onClick={() => shift(room, piece, dx, dy)}>{name}</button>)}
        </div>}
        <div className="choices">
          <button type="button" className="btn small" onClick={reset}>Put it all back</button>
          <button type="button" className="btn small primary" onClick={() => set({ arranging: false })}>Done</button>
        </div>
      </section>, document.body)}
  </>);
}
