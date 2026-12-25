// The arrival: the house as ink lines on lime paper, then colour spreading out from the diya
// in ragged, stepped brush strokes. An overlay that is wiped away a few pixels at a time.
import { canvas } from '../art/draw.js';
import { C } from '../art/palette.js';

const BLOCK = 8;
const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

export function createPaint(scene, from, reduced) {
  const { width: w, height: h } = scene;
  const src = scene.getContext('2d').getImageData(0, 0, w, h).data;
  const lines = canvas(w, h), g = lines.getContext('2d');
  g.fillStyle = C.lime;
  g.fillRect(0, 0, w, h);
  const out = g.getImageData(0, 0, w, h);
  const lum = i => src[i] * .3 + src[i + 1] * .6 + src[i + 2] * .1;
  // A line wherever the colour changes sharply.
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const i = (y * w + x) * 4, a = lum(i);
    if (Math.abs(a - lum(i + 4)) > 34 || Math.abs(a - lum(i + w * 4)) > 34) { out.data[i] = 59; out.data[i + 1] = 36; out.data[i + 2] = 24; }
  }
  g.putImageData(out, 0, 0);

  const blocks = [];
  let max = 0;
  for (let y = 0; y < h; y += BLOCK) for (let x = 0; x < w; x += BLOCK) {
    const dx = x - from.x, dy = y - from.y, a = Math.atan2(dy, dx);
    // Strokes: the edge runs ahead along some directions and lags along others.
    const d = Math.hypot(dx, dy * 1.5) * (1 + .22 * Math.sin(a * 9) + .1 * Math.sin(a * 23)) + noise(x >> 4, y >> 3) * 52 + noise(x, y) * 16;
    blocks.push([d, x, y]);
    // Time is set by what is near the house; the far garden just follows.
    if (Math.abs(dx) < 680 && Math.abs(dy) < 440) max = Math.max(max, d);
  }
  blocks.sort((a, b) => a[0] - b[0]);
  let next = 0, t = 0;
  return {
    // Returns false once there is nothing left to cover.
    step(dt, target) {
      t += dt;
      if (reduced) {
        const alpha = 1 - t / .8;
        if (alpha <= 0) return false;
        target.globalAlpha = alpha; target.drawImage(lines, 0, 0); target.globalAlpha = 1;
        return true;
      }
      const k = Math.max(0, t - .45) / 2;
      const reach = max * k * k * (3 - 2 * Math.min(k, 1)) * 1.0 + (k > 1 ? (k - 1) * 8000 : 0);
      while (next < blocks.length && blocks[next][0] <= reach) { const [, x, y] = blocks[next++]; g.clearRect(x, y, BLOCK, BLOCK); }
      if (k >= 1.25 || next >= blocks.length) return false;
      target.drawImage(lines, 0, 0);
      return true;
    },
  };
}
