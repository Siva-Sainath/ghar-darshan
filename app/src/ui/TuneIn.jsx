import { useEffect, useRef, useState } from 'react';
import { still } from './Screen.jsx';
import { voice } from '../state/store.js';

// The set warms up the old way: a second of analog static, then the channel. Skipped when motion is off.
export default function TuneIn({ ms = 1100 }) {
  const ref = useRef(null), [on, setOn] = useState(() => !still());
  useEffect(() => {
    if (!on) return;
    voice.cue('tune');
    const canvas = ref.current, g = canvas.getContext('2d'), noise = g.createImageData(160, 90), px = new Uint32Array(noise.data.buffer);
    let raf = 0;
    const tick = () => {
      for (let i = 0; i < px.length; i++) { const v = Math.random() * 230 | 0; px[i] = 0xff000000 | v << 16 | v << 8 | v; }
      g.putImageData(noise, 0, 0);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, (performance.now() / 6) % 110 - 20, 160, 12);
      raf = requestAnimationFrame(tick);
    };
    tick();
    const done = setTimeout(() => setOn(false), ms);
    return () => { cancelAnimationFrame(raf); clearTimeout(done); };
  }, []);
  return on ? <div className="tunein" aria-hidden="true" style={{ animationDuration: `${ms}ms` }}><canvas ref={ref} width="160" height="90" /><p>GHAR DARSHAN</p></div> : null;
}
