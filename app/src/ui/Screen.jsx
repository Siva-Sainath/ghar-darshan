import { useEffect, useRef } from 'react';
import { drawNews, newsOf, cachedImage } from './broadcast.js';

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still');

// The news picture, drawn to fit its box. `id` changes when the story does, and the new one swipes in.
// The old picture stays up until the new photo has arrived, so nothing flashes.
export function NewsCanvas({ id, frame, gag = false, label, className = 'news' }) {
  const ref = useRef(null), latest = useRef();
  latest.current = { id, frame, gag };
  useEffect(() => {
    const canvas = ref.current, g = canvas.getContext('2d'), prev = document.createElement('canvas');
    let raf = 0, last = 0, on = null, since = 0, swiped = -1e9, gagAt = 0, drawn = '', fonts = false, held = null;
    document.fonts.ready.then(() => { fonts = true; });
    const tick = now => {
      raf = requestAnimationFrame(tick);
      if (now - last < 30 || !canvas.clientWidth || !canvas.clientHeight) return;
      last = now;
      const want = latest.current, img = cachedImage(want.frame.src), quiet = still();
      // Not arrived yet: keep what is showing.
      const next = img === null && held ? held : { ...want, img: img || null };
      held = next;
      const changed = next.id !== on;
      const k = Math.min(1, canvas.clientWidth ? 1600 / (canvas.clientWidth * devicePixelRatio) : 1) * devicePixelRatio;
      const w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
      if (changed) {
        if (on !== null && !quiet && canvas.width) { prev.width = canvas.width; prev.height = canvas.height; prev.getContext('2d').drawImage(canvas, 0, 0); swiped = now; }
        on = next.id; since = now; gagAt = 0;
      }
      if (!next.gag) gagAt = 0; else if (!gagAt) gagAt = now;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; drawn = ''; }
      const frame = { ...next.frame, foot: (next.frame.foot ?? 0) * k, img: next.img, t: quiet ? 14 : (now - since) / 1000, gagOn: !gagAt ? 0 : quiet ? 1 : Math.min(1, (now - gagAt) / 520) };
      if (quiet) {
        const key = JSON.stringify([next.id, next.frame, Boolean(next.img), Boolean(next.frame.stage && cachedImage(next.frame.stage.room)), frame.gagOn, w, h, fonts]);
        if (key === drawn) return;
        drawn = key;
      }
      const slide = (now - swiped) / 340;
      if (slide < 1) {
        const e = 1 - (1 - slide) ** 3;
        g.save(); g.translate(Math.round(w * (1 - e)), 0); drawNews(g, w, h, frame); g.restore();
        g.drawImage(prev, Math.round(-w * e), 0, w, h);
      } else drawNews(g, w, h, frame);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className={className} role="img" aria-label={label} />;
}

// One story's picture, for the screens that show a story at a time.
export function Scene({ story, tape }) {
  const frame = newsOf(story, { tape });
  return <NewsCanvas id={(tape ?? story).id} frame={frame} label={`${frame.headline}${frame.sample ? '. Sample photo' : ''}`} className="scene" />;
}
// The photo is now part of the picture itself.
export const Photo = () => null;
