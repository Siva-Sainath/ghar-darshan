import { useEffect, useRef } from 'react';

// A small drawing with a few frames, in the pixels of the house.
export default function Sprite({ draw, frames = 2, size, still }) {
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
