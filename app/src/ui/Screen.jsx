import { useEffect, useRef } from 'react';
import { drawScene, drawMark, SCENE_W, SCENE_H } from '../art/scenes.js';
import { LOOK } from '../art/people.js';
import { familyNow } from '../state/store.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still');

// A story's moving picture, with any reaction marks over it.
export function Scene({ story, tape, mark }) {
  const ref = useRef(null);
  // The scene is drawn with the teller's sprite; without one, the words stand on their own.
  const teller = familyNow().sprites[story.by] ?? story.by;
  const drawn = tape || story.by === 'desk' || LOOK[teller];
  useEffect(() => {
    if (!drawn) return;
    const g = ref.current.getContext('2d');
    let raf = 0, start = performance.now();
    const frame = now => {
      const t = still() ? 1.5 : (now - start) / 1000;
      drawScene(g, { ...story, by: teller }, t, tape);
      if (mark) drawMark(g, mark, t);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [story?.id, tape?.id, mark]);
  if (!drawn) return <div className="scene words"><b>{story.scene?.title}</b><span>{story.headline}</span></div>;
  return <canvas ref={ref} className="scene" width={SCENE_W} height={SCENE_H} role="img" aria-label="A small moving picture of the story" />;
}

// The photo arrives as big squares and sharpens in four steps.
export function Photo({ story, className = 'photo' }) {
  const ref = useRef(null);
  useEffect(() => {
    const img = new Image();
    let timers = [];
    img.onload = () => {
      const c = ref.current;
      if (!c) return;
      c.width = 320; c.height = Math.round(320 * img.height / img.width);
      const g = c.getContext('2d'), small = document.createElement('canvas');
      (still() ? [1] : [20, 10, 5, 1]).forEach((n, i) => timers.push(setTimeout(() => {
        small.width = Math.ceil(c.width / n); small.height = Math.ceil(c.height / n);
        small.getContext('2d').drawImage(img, 0, 0, small.width, small.height);
        g.imageSmoothingEnabled = n === 1;
        g.drawImage(n === 1 ? img : small, 0, 0, c.width, c.height);
      }, i * 200)));
    };
    img.src = story.photo.startsWith('data:') || story.photo.startsWith('blob:') ? story.photo : `/photos/${story.photo}`;
    return () => timers.forEach(clearTimeout);
  }, [story.photo]);
  return (
    <figure className={className}>
      <canvas ref={ref} role="img" aria-label={story.sample ? 'Sample photo' : 'Photo from the sender'} />
      {story.sample && <figcaption>Sample photo</figcaption>}
    </figure>
  );
}
