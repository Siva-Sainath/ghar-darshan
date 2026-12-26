// Takes a small drawing to twice the size: smooths the steps, gives each colour its own light and
// shade, adds the grain of wood, cloth, metal and clay, and inks only the outside edge.
import { canvas, brush } from './draw.js';
import { ramp } from './ramp.js';
import { C } from './palette.js';

const rgb = h => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const hexOf = v => `#${[v & 255, (v >> 8) & 255, (v >> 16) & 255].map(c => c.toString(16).padStart(2, '0')).join('')}`;
const MATERIAL = {
  wood: ['teak', 'teakLight'], cloth: ['rani', 'marigold', 'indigo', 'neem', 'indigoLight', 'terracotta'], metal: ['steel', 'brass'], clay: ['terracotta'],
};
const isA = (kind, v) => MATERIAL[kind].some(k => rgb(C[k]) === v);
const hash = (x, y) => Math.abs(((x * 374761393) ^ (y * 668265263)) % 97);

// A drawing may carry its own finer details, added once it has been doubled.
export function remaster(src, inked = true, detail = src.detail) {
  const w = src.width, h = src.height, W = w * 2, H = h * 2;
  const from = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : from[y * w + x]);
  const big = new Uint32Array(W * H);
  // Scale2x: corners are filled only where two neighbours agree, so diagonals become smooth.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), Cc = at(x - 1, y), D = at(x, y + 1), i = y * 2 * W + x * 2;
    big[i] = Cc === A && Cc !== D && A !== B ? A : P;
    big[i + 1] = A === B && A !== Cc && B !== D ? B : P;
    big[i + W] = D === Cc && D !== B && Cc !== A ? Cc : P;
    big[i + W + 1] = B === D && B !== A && D !== Cc ? B : P;
  }
  const get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : big[y * W + x]);
  // Size of each patch of one colour: small patches are left as drawn.
  const size = new Int32Array(W * H), seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || !big[i]) continue;
    const patch = [i];
    seen[i] = 1;
    for (let k = 0; k < patch.length; k++) {
      const p = patch[k], x = p % W;
      for (const q of [p - W, p + W, x ? p - 1 : -1, x < W - 1 ? p + 1 : -1]) if (q >= 0 && q < W * H && !seen[q] && big[q] === big[i]) { seen[q] = 1; patch.push(q); }
    }
    for (const p of patch) size[p] = patch.length;
  }
  const out = canvas(W, H), g = out.getContext('2d', { willReadFrequently: true });
  const image = g.createImageData(W, H), to = new Uint32Array(image.data.buffer), tones = new Map();
  const of = v => tones.get(v) ?? tones.set(v, ramp(hexOf(v)).map(rgb)).get(v);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = big[i];
    if (!v) continue;
    let c = v;
    if ((v >>> 24) === 255 && size[i] >= 24 && v !== rgb(C.ink)) {
      const [hi, , shade, deep] = of(v);
      const up = get(x, y - 1) !== v, down = get(x, y + 1) !== v, left = get(x - 1, y) !== v, right = get(x + 1, y) !== v;
      if (down && !up) c = deep;
      else if (right && !left) c = shade;
      else if ((up && !down) || (left && !right)) c = hi;
      else if (get(x, y + 2) !== v && get(x, y - 2) === v) c = shade;
      else if (size[i] > 90 && get(x - 2, y) === v && get(x + 2, y) === v) {
        if (isA('wood', v) && (y + ((x / 13) | 0) * 2) % 6 === 0 && hash(x >> 3, y) > 24) c = shade;
        else if (isA('clay', v) && hash(x, y) > 91) c = hi;
        else if (isA('metal', v) && get(x - 5, y) !== v && get(x - 3, y) === v) c = hi;
        else if (isA('cloth', v) && (x + y * 3) % 13 === 0) c = shade;
      }
    }
    to[i] = c;
  }
  g.putImageData(image, 0, 0);
  if (inked) {
    const solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (to[y * W + x] >>> 24) > 120;
    g.fillStyle = C.ink;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
  }
  detail?.(brush(g));
  return out;
}
