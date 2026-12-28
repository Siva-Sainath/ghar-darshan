import { useEffect, useRef, useState } from 'react';
import { voice, familyNow, get } from '../state/store.js';
import { lizard, ghost, spider } from '../art/pranks.js';
import { person } from '../art/people.js';
import { moti } from '../iso/home.js';
import { lookId } from './looks.js';
import Sprite from './Sprite.jsx';
import Sticker from './Sticker.jsx';

const DRAWN = { ghost, spider, lizard, moti }, STUCK_ON = { chappal: 'scold', laddoo: 'proud' };
const WAIT = 4200, MOST = 28;

// What comes at them: a drawing, a photo somebody chose, or the one who set the trap.
export function Thing({ scene, from, size, still }) {
  if (scene.photo) return <img className="thing-photo" src={scene.photo} alt="" style={{ width: size, height: size }} />;
  if (STUCK_ON[scene.thing]) return <Sticker kind={STUCK_ON[scene.thing]} size={size} />;
  if (scene.thing === 'me') { const id = lookId(familyNow().sprites[from] ?? from, get().look[from]); return <Sprite draw={f => person(id, 'down', f)} size={`${Math.round(size * .55)}px`} still={still} />; }
  return <Sprite draw={DRAWN[scene.thing] ?? ghost} size={`${size}px`} still={still} />;
}

// Everything that moves by itself: bouncing off the edges, or walking about and running from a finger.
function Loose({ scene, from, still, onFound }) {
  const crawls = scene.act === 'crawl', size = crawls ? 150 : 104, box = useRef(null), all = useRef(null), [, draw] = useState(0);
  all.current ??= [...Array(crawls ? 1 : 6)].map((_, i) => ({ id: i, x: 40 + (i * 137) % Math.max(60, innerWidth - 180), y: 70 + (i * 97) % Math.max(60, innerHeight * .5), vx: (i % 2 ? -1 : 1) * (210 + i * 34), vy: 120 + i * 30, turn: 0 }));
  useEffect(() => {
    if (still) return;
    let raf = 0, last = performance.now(), goal = null, finger = null;
    const move = e => { finger = { x: e.clientX, y: e.clientY, at: performance.now() }; };
    const step = now => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(.04, (now - last) / 1000), w = innerWidth - size, h = innerHeight - size; last = now;
      for (const a of all.current) {
        if (crawls) {
          const near = finger && now - finger.at < 900 && Math.hypot(a.x + size / 2 - finger.x, a.y + size / 2 - finger.y) < 190;
          if (near && !a.fled) { goal = { x: finger.x > innerWidth / 2 ? 10 : w - 10, y: finger.y > innerHeight / 2 ? 60 : h - 90, fast: true }; a.fled = true; voice.cue('scuttle'); }
          if (!goal || Math.hypot(goal.x - a.x, goal.y - a.y) < 14) { goal = { x: Math.random() * w, y: 50 + Math.random() * (h - 130) }; a.fled = false; }
          const way = Math.atan2(goal.y - a.y, goal.x - a.x), fast = goal.fast ? 1100 : 190;
          a.x += Math.cos(way) * fast * dt; a.y += Math.sin(way) * fast * dt; a.turn = way * 180 / Math.PI + 90;
        } else {
          a.vy += 900 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.turn += a.vx * dt * .8;
          if (a.x < 0 || a.x > w) { a.vx *= -1; a.x = Math.max(0, Math.min(w, a.x)); }
          if (a.y > h) { a.y = h; a.vy = -Math.max(560, Math.abs(a.vy) * .94); }
          if (a.y < 0) { a.y = 0; a.vy = Math.abs(a.vy) * .5; }
        }
        const el = box.current?.querySelector(`[data-n="${a.id}"]`);
        if (el) el.style.transform = `translate(${a.x}px, ${a.y}px) rotate(${a.turn}deg)`;
      }
    };
    raf = requestAnimationFrame(step);
    addEventListener('pointermove', move); addEventListener('pointerdown', move);
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerdown', move); };
  }, []);
  function touch(a) {
    if (crawls || still) return onFound();
    voice.cue('boing');
    a.vy = -640;
    if (all.current.length < MOST) all.current.push({ ...a, id: all.current.length, vx: -a.vx * 1.1, vy: -760 });
    draw(n => n + 1);
  }
  return <div ref={box}>{all.current.map(a => <button type="button" key={a.id} data-n={a.id} className="loose" style={{ transform: `translate(${a.x}px, ${a.y}px)` }} onPointerDown={() => touch(a)} onKeyDown={e => e.key === 'Enter' && touch(a)} aria-label="Catch it"><Thing scene={scene} from={from} size={size} still={still} /></button>)}</div>;
}

// The glass, broken from one point outwards.
const RAYS = [...Array(13)].map((_, i) => { const a = i / 13 * 6.283 + (i % 3) * .13, far = 60 + (i * 29) % 45, p = (r, k) => `${(50 + Math.cos(a + k) * r).toFixed(1)} ${(42 + Math.sin(a + k) * r).toFixed(1)}`; return `M50 42L${p(far * .22, .12)}L${p(far * .5, -.06)}L${p(far, .05)}`; });
const RINGS = [9, 19, 32].map((r, n) => `M${[...Array(13)].map((_, i) => { const a = i / 13 * 6.283 + (i % 3) * .13, k = r + ((i * 7 + n) % 5) - 2; return `${(50 + Math.cos(a) * k).toFixed(1)} ${(42 + Math.sin(a) * k).toFixed(1)}`; }).join('L')}Z`);

// One trap: first the line that makes them look, then what they were not expecting. A plain button always ends it.
export default function Trap({ prank, still, onFound }) {
  const { scene } = prank, sudden = scene.act === 'jump' || scene.act === 'crack', baited = scene.act === 'jump' || Boolean(scene.bait);
  const [sprung, setSprung] = useState(!baited), found = useRef(onFound);
  found.current = onFound;
  useEffect(() => {
    const stop = new AbortController();
    if (!sprung) {
      if (scene.bait) voice.say({ text: scene.bait, role: 'tara' }, stop.signal);
      const t = setTimeout(() => setSprung(true), WAIT);
      return () => { clearTimeout(t); stop.abort(); };
    }
    if (scene.clip) voice.say({ clip: scene.clip, seconds: scene.seconds, text: '', noise: true }, stop.signal);
    else voice.cue(scene.noise);
    const t = scene.act === 'jump' && setTimeout(() => found.current(), Math.max(1900, Math.min(5, scene.seconds ?? 0) * 1000));
    return () => { clearTimeout(t); stop.abort(); };
  }, [sprung]);
  return (
    <div className={`prank trap act-${scene.act}${still ? ' still' : ''}`} role="dialog" aria-label={sprung ? 'Something jumped out' : scene.bait || 'A picture'}>
      {!sprung && <div className="bait"><div className="bait-look"><img src="/photos/kitchen-fridge.jpg" alt="" /></div><p>{scene.bait || 'Look here for a moment.'}</p></div>}
      {sprung && scene.act === 'jump' && <button type="button" className="lunge" onClick={onFound} aria-label="Boo"><Thing scene={scene} from={prank.from} size={Math.round(Math.min(innerWidth, innerHeight) * .92)} still={still} /></button>}
      {sprung && scene.act === 'crack' && <><svg className="glass" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{[...RAYS, ...RINGS].map(d => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}</svg><div className="thrown"><Thing scene={scene} from={prank.from} size={260} still={still} /></div></>}
      {sprung && !sudden && <Loose scene={scene} from={prank.from} still={still} onFound={onFound} />}
      {!(sprung && scene.act === 'jump') && <button type="button" className="btn huh" onClick={onFound}>{!sprung ? 'I don’t trust this' : scene.act === 'crack' ? 'My screen!' : 'Make it stop!'}</button>}
    </div>
  );
}
