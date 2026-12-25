// Tiny canvas helpers. Everything is drawn once at 1x; the screen scales it by whole device pixels.
import { C } from './palette.js';

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function brush(g) {
  const b = {
    g,
    r(x, y, w, h, c) { g.fillStyle = C[c] ?? c; g.fillRect(x, y, w, h); return b; },
    p(x, y, c) { return b.r(x, y, 1, 1, c); },
    // A filled oval on whole pixels.
    o(cx, cy, rx, ry, c) {
      for (let y = -ry; y <= ry; y++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + .4) * (ry + .4)))));
        b.r(cx - half, cy + y, half * 2 + 1, 1, c);
      }
      return b;
    },
    line(x0, y0, x1, y1, c) {
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (;;) {
        b.p(x0, y0, c);
        if (x0 === x1 && y0 === y1) return b;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; x0 += sx; }
        if (e2 <= dx) { e += dx; y0 += sy; }
      }
    },
    // Pixels written as rows of letters. `key` maps a letter to a colour; anything else is left alone.
    m(x, y, rows, key) {
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (key[row[i]]) b.p(x + i, y + j, key[row[i]]); });
      return b;
    },
    img(source, x, y) { g.drawImage(source, x, y); return b; },
  };
  return b;
}

export function make(w, h, fn) {
  const c = canvas(w, h);
  fn(brush(c.getContext('2d', { willReadFrequently: true })));
  return c;
}

// One pixel of ink round every shape. This and the palette are what make the sprites one set.
// `corners` also inks the diagonal neighbours, so nothing shows through at the steps.
export function outline(c, colour = C.ink, corners = false) {
  const g = c.getContext('2d'), { width: w, height: h } = c, data = g.getImageData(0, 0, w, h).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 120;
  g.fillStyle = colour;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)
        || (corners && (solid(x - 1, y - 1) || solid(x + 1, y - 1) || solid(x - 1, y + 1) || solid(x + 1, y + 1))))) g.fillRect(x, y, 1, 1);
  return c;
}

export const sprite = (w, h, fn, ink) => outline(make(w, h, fn), ink);

export function flip(c) {
  const out = canvas(c.width, c.height), g = out.getContext('2d');
  g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
  return out;
}
