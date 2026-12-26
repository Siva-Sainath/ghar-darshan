import { useEffect } from 'react';
import { Sprite } from './PrankShow.jsx';
import { candle, chappal, laddoo, diya } from '../art/pranks.js';

const FALLS = { laddoo: [laddoo, '56px'], chappal: [chappal, '48px'], diya: [diya, '66px'] };
const DROPS = [...Array(18)].map((_, i) => ({ left: `${(i * 29) % 96}%`, animationDelay: `${((i * 7) % 18 / 14).toFixed(2)}s` }));

// What a secret looks like. It clears by itself; the test card also clears with a tap. With less motion, nothing falls.
export default function Secret({ secret, still, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, secret.testcard ? 6000 : 4200); return () => clearTimeout(t); }, []);
  if (secret.testcard) return <button type="button" className="testcard" onClick={onDone}><b>{secret.line}</b></button>;
  if (secret.dark) return <div className="blackout" aria-hidden="true"><Sprite draw={candle} size="90px" still={still} /></div>;
  if (!secret.rain || still || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const [draw, size] = FALLS[secret.rain];
  return <div className="rain" aria-hidden="true">{DROPS.map((d, i) => <span key={i} style={d}><Sprite draw={draw} frames={1} size={size} /></span>)}</div>;
}
