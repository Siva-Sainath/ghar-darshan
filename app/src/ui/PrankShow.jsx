import { useEffect, useRef, useState } from 'react';
import { PRANKS } from '../core/share.js';
import { nameOf } from '../state/store.js';
import { lizard, parcel } from '../art/pranks.js';
import { moti } from '../iso/home.js';
import Face from './Face.jsx';

function Sprite({ draw, frames = 2, size, still }) {
  const ref = useRef(null);
  useEffect(() => {
    let f = 0;
    const paint = () => { const c = ref.current, s = draw(f); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); f = (f + 1) % frames; };
    paint();
    if (still || frames < 2) return;
    const t = setInterval(paint, 160);
    return () => clearInterval(t);
  }, [draw, still]);
  return <canvas ref={ref} style={{ width: size, imageRendering: 'pixelated' }} aria-hidden="true" />;
}
const nine = [...Array(9)].map((_, i) => ({ top: `${28 + (i * 37) % 44}%`, animationDelay: `${(i * .43).toFixed(2)}s`, left: `${(i * 11) % 90}%` }));

// The prank itself, then who did it. Any tap ends it, and there is always a plain button that does.
export default function PrankShow({ prank, relation, still, onFound, onDone }) {
  const [box, setBox] = useState(0);
  const p = PRANKS[prank.kind], by = nameOf(prank.from);
  if (prank.found) return (
    <div className="gotcha" role="dialog" aria-label="It was a prank">
      <Face id={prank.from} size={96} />
      <h2>{by} got you!</h2>
      <p>{p.reveal}</p>
      {prank.words && <p className="huge-text">“{prank.words}”</p>}
      {relation && <p className="note">{by}, {relation.line}.</p>}
      <div className="choices">
        <button type="button" className="btn primary" autoFocus onClick={() => onDone('laugh')}>Ha ha, okay</button>
        <button type="button" className="btn" onClick={() => onDone('back')}>Get {by} back</button>
        <button type="button" className="btn" onClick={() => onDone('close')}>Close</button>
      </div>
    </div>
  );
  return (
    <div className={`prank is-${prank.kind}${still ? ' still' : ''}`}>
      {prank.kind === 'lizard' && <button type="button" className="crawl" onClick={onFound} aria-label="A lizard on the wall"><Sprite draw={lizard} size="184px" still={still} /></button>}
      {prank.kind === 'motis' && nine.map((s, i) => <button type="button" key={i} className="runs" style={still ? { top: s.top, left: s.left } : { top: s.top, animationDelay: s.animationDelay }} onClick={onFound} aria-label="Moti"><Sprite draw={moti} size="112px" still={still} /></button>)}
      {prank.kind === 'boxes' && <button type="button" className="parcel" onClick={() => (box < 2 ? setBox(box + 1) : onFound())}><Sprite key={box} draw={() => parcel(box)} frames={1} size={`${220 - box * 56}px`} /><b>{['Something for you. Open it.', 'Another box?', 'One more. Really.'][box]}</b></button>}
      <button type="button" className="btn huh" onClick={onFound}>{prank.kind === 'upside' ? 'Put it back!' : 'What’s going on?'}</button>
    </div>
  );
}
