import { useEffect, useRef } from 'react';
import { voice } from '../state/store.js';

// Five bars that move with the voice. They show that someone is speaking, for those who cannot hear it.
export default function Bars({ on }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!on) return;
    const data = new Uint8Array(512);
    let raf = 0;
    const frame = now => {
      const a = voice.analyser;
      let level = 0;
      if (a) { a.getByteTimeDomainData(data); for (const v of data) level = Math.max(level, Math.abs(v - 128) / 80); }
      [...ref.current.children].forEach((bar, i) => {
        const v = level > .03 ? level * (1 - Math.abs(i - 2) * .2) : .25 + .2 * Math.sin(now / 160 + i * 1.3);
        bar.style.transform = `scaleY(${Math.max(.15, Math.min(1, v))})`;
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return <span ref={ref} className={`bars${on ? '' : ' off'}`} aria-hidden="true"><i /><i /><i /><i /><i /></span>;
}
