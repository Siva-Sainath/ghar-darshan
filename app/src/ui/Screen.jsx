import { useEffect, useRef } from 'react';
import { drawNews, newsOf, cachedImage } from './broadcast.js';
import { photoSrc } from './photo.js';

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still');

// The news picture, drawn to fit its box. `id` changes when the story does, and the new one swipes in.
// The old picture stays up until the new photo has arrived, so nothing flashes.
export function NewsCanvas({ id, frame, gag = false, label, className = 'news' }) {
  const ref = useRef(null), latest = useRef();
  latest.current = { id, frame, gag };
  useEffect(() => {
    const canvas = ref.current, g = canvas.getContext('2d'), prev = document.createElement('canvas');
    let raf = 0, last = 0, on = null, since = 0, swiped = -1e9, gagAt = 0, drawn = '', fonts = false, held = null, told = '';
    document.fonts.ready.then(() => { fonts = true; });
    // Which line of a part is on screen, and since when.
    let line = null, lineAt = 0;
    // How far the news has cut to the photograph: 0 pinned up in the house, 1 filling the picture.
    let cut = 0, cutFrom = 0, cutTo = 0, cutAt = 0, cutSince = 0;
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
        // The cold open covers the set, so there is nothing to swipe away from.
        if (on !== null && on !== 'cold' && !quiet && !next.frame.hard && canvas.width) { prev.width = canvas.width; prev.height = canvas.height; prev.getContext('2d').drawImage(canvas, 0, 0); swiped = now; }
        on = next.id; since = now; gagAt = 0; cut = cutTo = 0;
      }
      if (changed || next.frame.line !== line) { line = next.frame.line; lineAt = now; }
      const to = next.frame.full ? 1 : 0;
      if (to !== cutTo) { cutFrom = cut; cutTo = to; cutAt = now; if (to) cutSince = now; }
      // A quiet story cross-fades slowly; the others grow quickly and ease to a stop.
      const gone = Math.min(1, (now - cutAt) / (next.frame.gentle ? 1400 : 450));
      cut = quiet ? cutTo : cutFrom + (cutTo - cutFrom) * (next.frame.gentle ? gone * gone * (3 - 2 * gone) : 1 - (1 - gone) ** 3);
      if (!next.gag) gagAt = 0; else if (!gagAt) gagAt = now;
      const resized = canvas.width !== w || canvas.height !== h;
      if (resized) { canvas.width = w; canvas.height = h; drawn = ''; }
      const frame = { ...next.frame, foot: (next.frame.foot ?? 0) * k, side: (next.frame.side ?? 0) * k, head: (next.frame.head ?? 0) * k, img: next.img, cut, drift: quiet ? 0 : (now - cutSince) / 1000, t: quiet ? 14 : (now - since) / 1000, beatT: quiet ? 14 : (now - lineAt) / 1000, still: quiet, px: k, gagOn: !gagAt ? 0 : quiet ? 1 : Math.min(1, (now - gagAt) / 520) };
      if (quiet) {
        const key = JSON.stringify([next.id, next.frame, Boolean(next.img), Boolean(next.frame.stage && cachedImage(next.frame.stage.room)), frame.gagOn, w, h, fonts, next.frame.big?.photos.map(p => Boolean(cachedImage(photoSrc(p))))]);
        if (key === drawn) return;
        drawn = key;
      }
      // Behind the cold open nobody can see it, so it is drawn once and then left alone.
      if (next.id === 'cold' && !changed && !resized) return;
      const slide = (now - swiped) / 340;
      let boxes;
      if (slide < 1) {
        const e = 1 - (1 - slide) ** 3;
        g.save(); g.translate(Math.round(w * (1 - e)), 0); boxes = drawNews(g, w, h, frame); g.restore();
        g.drawImage(prev, Math.round(-w * e), 0, w, h);
      } else boxes = drawNews(g, w, h, frame);
      // Where the parts of the picture are, in screen pixels: the cold open lands on the headline.
      const found = Object.fromEntries(Object.entries(boxes ?? {}).filter(([, b]) => b).map(([part, b]) => [part, Object.fromEntries(Object.entries(b).map(([side, v]) => [side, Math.round(v / k)]))]));
      const now_ = JSON.stringify({ on: next.id, ...found });
      if (now_ !== told) canvas.dataset.boxes = told = now_;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className={className} role="img" aria-label={label} />;
}

// One story's picture, for the screens that show a story at a time.
export function Scene({ story, tape }) {
  const frame = newsOf(story, { tape });
  return <NewsCanvas id={(tape ?? story).id} frame={frame} label={`${frame.headline}${frame.sample ? `. ${frame.sample}` : ''}`} className="scene" />;
}
// The photo is now part of the picture itself.
export const Photo = () => null;
