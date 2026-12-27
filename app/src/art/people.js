// The family: big heads, bright eyes, about three heads tall. Built from layers; each gets its own light, shade and
// soft coloured edge, and only the outside of the whole figure is inked. Sizes are spoken of as 34x62 (which is how
// the rest of the app places people); the figure itself is painted at twice that.
import { canvas, outline, flip } from './draw.js';
import { ramp, skinRamp } from './ramp.js';
import { C } from './palette.js';

export const W = 34, H = 62;
const HW = W * 2, HH = H * 2, FLOOR = 118;

const SKINS = ['#d99a72', '#e3a87c', '#efbd92', '#dd9e70', '#eab488', '#cd8f66', '#f1c29c', '#e2a578', '#b97a52', '#c48a60'];
const tones = colour => (SKINS.includes(colour) ? skinRamp(colour) : ramp(colour));

export const LOOK = {
  // The Raichands dress the way the grand film family did: ivory, deep red and gold, black for the sons. The faces are our own.
  dadi: { size: 5, skin: '#d99a72', hair: '#e9e5e2', style: 'bun', brow: '#a59e9a', glasses: 'half', wear: 'saree', main: '#fbf1da', trim: '#d9a02e', blouse: '#8e1c34', lips: '#b3584a' },
  yash: { skin: '#e3a87c', hair: '#8d878e', style: 'quiff', brow: '#5f5a60', glasses: 'square', moustache: '#a39ea6', wear: 'sherwani', main: '#2a2333', trim: '#e3b23c', pant: '#e6d3a8', shawl: '#8e1c34', lips: '#a85f4c' },
  nandini: { skin: '#efbd92', hair: '#34201f', style: 'plait', brow: '#3a2422', bindi: true, sindoor: true, jewels: true, wear: 'saree', main: '#a81c38', trim: '#f4c33a', blouse: '#6e1026', lips: '#c4475a' },
  rahul: { skin: '#dd9e70', hair: '#2b1b18', style: 'crop', brow: '#2b1b18', wear: 'jacket', main: '#24202c', trim: '#f6f2ea', pant: '#2f2b38', lips: '#a85a4a' },
  anjali: { skin: '#eab488', hair: '#2f1c22', style: 'pony', brow: '#35211f', bindi: true, sindoor: true, jewels: true, wear: 'kurta', main: '#dd2f3c', trim: '#f4c33a', pant: '#a81c38', lips: '#c4525a' },
  rohan: { skin: '#cd8f66', hair: '#33221f', style: 'crop', brow: '#2b1b18', wear: 'jacket', main: '#3a2f2c', trim: '#cc3d34', pant: '#41587a', lips: '#9c5244' },
  poo: { skin: '#f1c29c', hair: '#6a3320', style: 'long', brow: '#5a2c1c', shades: true, jewels: true, wear: 'top', main: '#ff4f9a', trim: '#f4c33a', pant: '#5a6fc0', lips: '#d0506a' },
  krish: { size: 17, skin: '#e2a578', hair: '#33221f', style: 'bowl', brow: '#2b1b18', wear: 'uniform', main: '#e9eef0', trim: '#cc3d34', pant: '#2c3566', lips: '#b4604e' },
  // The Sarafs of Mumbai
  ila: { skin: '#f1c29c', hair: '#6b5f66', style: 'bun', brow: '#4a3d44', bindi: true, wear: 'saree', main: '#8fb8b4', trim: '#e9e2d2', blouse: '#3f6f78', lips: '#b8465a' },
  harish: { skin: '#e3a87c', hair: '#b9b3b6', style: 'thin', brow: '#7d767c', glasses: 'half', wear: 'sweater', main: '#8a3f3a', trim: '#e8c98f', pant: '#5a5560', lips: '#a85f4c' },
  kabir: { skin: '#dd9e70', hair: '#2b1b18', style: 'crop', brow: '#2b1b18', glasses: 'square', wear: 'waistcoat', main: '#4a5568', trim: '#dfe8ee', pant: '#3a3f4e', lips: '#a85a4a' },
  pinky: { skin: '#eab488', hair: '#3a2020', style: 'long', brow: '#35211f', bindi: true, wear: 'kurta', main: '#e8517a', trim: '#f0c25a', pant: '#7a3f8a', lips: '#d0506a' },
  ronak: { skin: '#e2a578', hair: '#33221f', style: 'messy', brow: '#2b1b18', wear: 'sherwani', main: '#6f5a9a', trim: '#f4e8d0', pant: '#3b3444', lips: '#a85a4a' },
  // The Menons of Kochi
  ammamma: { size: 5, skin: '#b97a52', hair: '#e9e5e2', style: 'bun', brow: '#a59e9a', wear: 'saree', main: '#fbf4e2', trim: '#d9a02e', blouse: '#fbf4e2', lips: '#9a4a40' },
  raghavan: { skin: '#b97a52', hair: '#8f8a90', style: 'thin', brow: '#5f5a60', moustache: '#8f8a90', glasses: 'square', wear: 'mundu', main: '#5f8fb0', trim: '#d9a02e', pant: '#fbf4e2', lips: '#8f4a3c' },
  leela: { skin: '#c48a60', hair: '#2f1d1a', style: 'plait', brow: '#2b1b18', bindi: true, wear: 'saree', main: '#2e7a54', trim: '#e8b23a', blouse: '#a72f3c', lips: '#a8463c' },
  arjun: { skin: '#b97a52', hair: '#241614', style: 'crop', brow: '#241614', beard: true, wear: 'shirt', main: '#2f6f78', trim: '#f4ead6', pant: '#4a4038', lips: '#8f4a3c' },
  unni: { skin: '#b97a52', hair: '#241614', style: 'messy', brow: '#241614', wear: 'hoodie', main: '#f0a02e', trim: '#3b2418', pant: '#4a5a7a', lips: '#8f4a3c' },
  // The Agarwals of Jaipur
  babuji: { skin: '#dd9e70', hair: '#efeae6', style: 'thin', brow: '#cfc9c4', moustache: '#f4f0ec', wear: 'sherwani', main: '#fbf4e2', trim: '#7a4a2c', pant: '#f0e6d0', lips: '#a85f4c' },
  maaji: { size: 4, skin: '#e3a87c', hair: '#d8d2d0', style: 'bun', brow: '#9a9390', bindi: true, glasses: 'half', wear: 'saree', main: '#e8743b', trim: '#ffd45a', blouse: '#a32c26', lips: '#b3584a' },
  vinod: { skin: '#dd9e70', hair: '#2f1d1a', style: 'crop', brow: '#2b1b18', moustache: '#2f1d1a', wear: 'sweater', main: '#4f7d3a', trim: '#e8c98f', pant: '#6a4530', lips: '#a85a4a' },
  sunita: { skin: '#efbd92', hair: '#34201f', style: 'plait', brow: '#3a2422', bindi: true, sindoor: true, wear: 'saree', main: '#3e62a8', trim: '#f0c25a', blouse: '#26407a', lips: '#c4475a' },
  meenu: { skin: '#eab488', hair: '#2f1c22', style: 'pony', brow: '#35211f', wear: 'top', main: '#58b08a', trim: '#fdf6e4', pant: '#3f4a7a', lips: '#c4525a' },
  golu: { size: 18, skin: '#e3a87c', hair: '#2b1b18', style: 'bowl', brow: '#2b1b18', wear: 'hoodie', main: '#ffc22e', trim: '#c4382e', pant: '#3e62a8', lips: '#b4604e' },
  // Avatars anyone may pick for themselves.
  zoya: { skin: '#eab488', hair: '#3f7d86', style: 'scarf', brow: '#2b1b18', wear: 'kurta', main: '#58a0a8', trim: '#f4ead6', pant: '#2f5f68', lips: '#c4525a' },
  harpreet: { skin: '#dd9e70', hair: '#e07a2c', style: 'turban', brow: '#2b1b18', beard: '#2b1b18', wear: 'shirt', main: '#f4ead6', trim: '#34407f', pant: '#34407f', lips: '#a85a4a' },
  tara: { skin: '#c48a60', hair: '#2b1b1c', style: 'curly', brow: '#2b1b18', bindi: true, wear: 'jacket', main: '#8e2f4c', trim: '#f0c25a', pant: '#3a3444', lips: '#b8465a' },
  // Tara's colleague at the desk. Nobody picks him.
  bunty: { skin: '#dd9e70', hair: '#241614', style: 'quiff', brow: '#241614', moustache: '#241614', wear: 'jacket', main: '#1f6a5a', trim: '#f6e2b8', pant: '#2c3550', lips: '#9c5244' },
  dev: { skin: '#b97a52', hair: '#241614', style: 'quiff', brow: '#241614', beard: true, wear: 'sherwani', main: '#3f7d4f', trim: '#f0c25a', pant: '#f4ead6', lips: '#8f4a3c' },
  mira: { skin: '#efbd92', hair: '#4a2a22', style: 'bob', brow: '#35211f', glasses: 'square', wear: 'shirt', main: '#ffc648', trim: '#fdf6e4', pant: '#4a6a9a', lips: '#c4475a' },
  imran: { skin: '#e2a578', hair: '#2b1b18', style: 'crop', brow: '#2b1b18', beard: true, wear: 'sherwani', main: '#e8eef0', trim: '#5f8f86', pant: '#f4f4ee', lips: '#a85a4a' },
  lata: { skin: '#cd8f66', hair: '#c9c2c4', size: 3, style: 'bob', brow: '#8a8286', glasses: 'half', bindi: true, wear: 'kurta', main: '#6f5a9a', trim: '#f0c25a', pant: '#4a3a6a', lips: '#b3584a' },
  joseph: { skin: '#b97a52', hair: '#241614', style: 'bald', brow: '#6f686c', beard: '#a39ea6', wear: 'shirt', main: '#c4623a', trim: '#f4ead6', pant: '#5a5048', lips: '#8f4a3c' },
  ayesha: { skin: '#d99a72', hair: '#34201f', style: 'long', brow: '#2b1b18', wear: 'hoodie', main: '#5f9a7a', trim: '#fdf6e4', pant: '#3f4a6a', lips: '#c4525a' },
  neel: { skin: '#eab488', hair: '#2f1d1a', style: 'quiff', brow: '#2b1b18', wear: 'kurta', main: '#2f7d86', trim: '#f4ead6', pant: '#f4ead6', lips: '#a85a4a' },
  chintu: { skin: '#dd9e70', hair: '#2b1b18', size: 17, style: 'messy', brow: '#2b1b18', wear: 'top', main: '#3e8fc0', trim: '#ffd45a', pant: '#6a4530', lips: '#b4604e' },
  guddi: { skin: '#e3a87c', hair: '#2f1d1a', size: 18, style: 'plait', brow: '#2b1b18', wear: 'kurta', main: '#e8517a', trim: '#ffd45a', pant: '#7a3f8a', lips: '#c4525a' },
};
export const AVATARS = ['zoya', 'harpreet', 'tara', 'dev', 'mira', 'imran', 'lata', 'joseph', 'ayesha', 'neel', 'guddi', 'chintu'];
// Who reads as a woman or girl; everyone else as a man or boy. The looks offered to you follow this.
const SHE = new Set(['dadi', 'nandini', 'anjali', 'poo', 'ila', 'pinky', 'ammamma', 'leela', 'maaji', 'sunita', 'meenu', 'guddi', 'zoya', 'tara', 'mira', 'lata', 'ayesha']);
export const sexOf = id => (SHE.has(String(id).split('~')[0]) ? 'f' : 'm');
export const looksFor = sex => AVATARS.filter(a => sexOf(a) === sex);

// ---------------- masks ----------------
// A mask builder. Coordinates are pixels of the painted figure.
function shape(fn) {
  const m = new Uint8Array(HW * HH);
  const put = (x, y, v = 1) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < HW && y < HH) m[y * HW + x] = v; };
  const oval = (cx, cy, rx, ry, v) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) put(x, y, v); };
  const s = {
    r(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j); return s; },
    // Ellipse by centre and radii.
    o(cx, cy, rx, ry = rx) { oval(cx, cy, rx, ry, 1); return s; },
    // A tapering block: x0..x1 at the top to x2..x3 at the bottom.
    t(y0, y1, x0, x1, x2, x3) { for (let y = Math.round(y0); y <= y1; y++) { const k = (y - y0) / Math.max(1, y1 - y0); for (let x = Math.round(x0 + (x2 - x0) * k); x <= Math.round(x1 + (x3 - x1) * k); x++) put(x, y); } return s; },
    // A round-ended stroke.
    cap(x0, y0, x1, y1, r) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) oval(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, r, 1); return s; },
    cut(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, 0); return s; },
    hollow(cx, cy, rx, ry) { oval(cx, cy, rx, ry, 0); return s; },
  };
  fn(s);
  return m;
}

function painter(g) {
  const has = (m, x, y) => x >= 0 && y >= 0 && x < HW && y < HH && m[y * HW + x];
  return {
    g,
    // One part of the figure: a soft edge onto what is behind it, then light from the top left.
    layer(colour, fn, { flat = false, edge = true } = {}) {
      const m = shape(fn), [hi, base, shade, deep, line] = tones(colour), below = edge ? g.getImageData(0, 0, HW, HH).data : null;
      for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
        if (has(m, x, y)) {
          let c = base;
          if (!flat) {
            if (!has(m, x, y + 2) || !has(m, x + 2, y)) c = !has(m, x, y + 1) ? deep : shade;
            else if (!has(m, x + 4, y + 1) || !has(m, x + 1, y + 4)) c = shade;
            else if (!has(m, x - 2, y) || !has(m, x, y - 2) || !has(m, x - 2, y - 2)) c = hi;
          }
          g.fillStyle = c; g.fillRect(x, y, 1, 1);
        } else if (edge && below[(y * HW + x) * 4 + 3] > 120 && (has(m, x - 1, y) || has(m, x + 1, y) || has(m, x, y - 1) || has(m, x, y + 1))) {
          g.fillStyle = line; g.fillRect(x, y, 1, 1);
        }
      }
    },
    px(x, y, c, w = 1, h = 1) { g.fillStyle = C[c] ?? c; g.fillRect(Math.round(x), Math.round(y), w, h); },
    oval(cx, cy, rx, ry, c) { g.fillStyle = c; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) g.fillRect(x, y, 1, 1); },
  };
}

const SLIM = ['pony', 'long', 'plait', 'bob', 'curly', 'scarf'], GOLD = '#f7d470', INK = '#2a1512';

// ---------------- the figure ----------------
// Down the middle of the figure is x = 34. Heights hang from the top of the skull.
function paint(g, id, dir, frame, pose) {
  const L = LOOK[id], P = painter(g), { layer, px } = P, [mHi, , mSh, mDeep] = ramp(L.main);
  const side = dir === 'left', back = dir === 'up', front = dir === 'down', sit = pose === 'sit' || pose.startsWith('sit-');
  const act = pose.startsWith('sit-') ? pose.slice(4) : pose;
  const step = frame % 2 === 1 && !sit && !['speak', 'wave', 'scold', 'clap', 'hug', 'fuss', 'tease', 'report', 'think', 'laugh'].includes(pose) && !/^(mic|call)/.test(pose);
  const swing = !step ? 0 : frame === 1 ? 1 : -1, size = L.size ?? 0, kid = size > 12;
  const trunk = kid ? 22 : 30, head = 40;
  const top = sit ? FLOOR - 16 - trunk - head : 9 + size * 2 + (step ? 2 : 0), neck = top + head, hip = neck + trunk;
  const skin = L.skin, saree = L.wear === 'saree', SHOE = saree || ['kurta', 'sherwani', 'mundu'].includes(L.wear) ? '#8a5430' : '#4a3038';
  const slim = saree || SLIM.includes(L.style);
  const sw = slim || kid ? 11 : 14, ww = slim || kid ? 9 : 12, mid = 34;
  const sleeve = L.wear === 'waistcoat' ? L.trim : saree ? L.blouse : L.main;
  const long = !sit && (L.wear === 'kurta' || L.wear === 'sherwani');
  const hx = mid + (pose === 'listen' ? 2 : pose === 'think' || pose === 'fuss' ? -2 : 0), cy = top + 20;

  // ---- hair that falls behind everything ----
  if (!back) hairBehind(P, L, hx, cy, neck, side);

  // ---- legs ----
  const shoe = (x, y, toe = 0) => { layer(SHOE, s => s.o(x + toe, y, 6, 3.4)); px(x + toe - 3, y - 2, ramp(SHOE)[0], 3, 1); };
  if (sit) {
    const c = saree ? L.main : L.pant;
    if (side) { layer(c, s => s.cap(36, hip, 20, hip + 2, 6).cap(20, hip + 3, 20, FLOOR - 6, 4.5)); shoe(20, FLOOR - 2, -2); }
    else if (saree) { layer(c, s => s.t(hip - 2, FLOOR - 3, mid - 13, mid + 13, mid - 15, mid + 15).o(mid - 8, hip + 5, 8, 6).o(mid + 8, hip + 5, 8, 6)); layer(L.trim, s => s.r(mid - 16, FLOOR - 5, 33, 3), { edge: false }); for (let x = mid - 14; x < mid + 15; x += 5) px(x, FLOOR - 4, GOLD, 2, 1); px(mid - 1, hip + 8, mSh, 2, FLOOR - hip - 14); shoe(mid - 6, FLOOR); shoe(mid + 6, FLOOR); }
    else { layer(c, s => s.r(mid - 11, hip - 3, 23, 7)); for (const d of [-1, 1]) { layer(c, s => s.cap(mid + d * 7, hip + 3, mid + d * 8, FLOOR - 5, 4.6)); layer(c, s => s.o(mid + d * 8, hip + 4, 6.5, 6)); shoe(mid + d * 8, FLOOR - 1); } }
  } else if (saree) {
    shoe(mid - 6, FLOOR - (step && frame === 1 ? 2 : 0)); shoe(mid + 6, FLOOR - (step && frame === 3 ? 2 : 0));
    layer(L.main, s => side ? s.t(hip - 4, FLOOR - 3, 26, 42, 21, 44) : s.t(hip - 4, hip + 10, mid - 10, mid + 10, mid - 12, mid + 12).t(hip + 10, FLOOR - 3, mid - 12, mid + 12, mid - 15, mid + 15));
    layer(L.trim, s => s.r(side ? 21 : mid - 15, FLOOR - 7, side ? 24 : 31, 3), { edge: false });
    for (let x = side ? 24 : mid - 13; x < (side ? 44 : mid + 15); x += 5) px(x, FLOOR - 6, GOLD, 2, 1);
    // Pleats fall straight down the front.
    if (front) for (const x of [-5, -1, 3]) { px(mid + x, hip + 6, mSh, 1, FLOOR - 15 - hip); px(mid + x + 1, hip + 9, mHi, 1, FLOOR - 20 - hip); }
    if (side) px(30, hip + 4, mSh, 1, FLOOR - 13 - hip);
  } else if (L.wear === 'mundu') {
    for (const d of [-1, 1]) { layer(skin, s => s.cap(mid + d * 6, FLOOR - 12, mid + d * 6, FLOOR - 4, 3.6)); shoe(mid + d * 6, FLOOR - 1); }
    layer(L.pant, s => side ? s.t(hip - 3, FLOOR - 8, 26, 42, 24, 42) : s.t(hip - 3, FLOOR - 8, mid - 10, mid + 10, mid - 12, mid + 12));
    layer(L.trim, s => s.r(side ? 24 : mid - 12, FLOOR - 10, side ? 19 : 25, 2), { edge: false, flat: true });
    if (front) { px(mid + 4, hip + 4, L.trim, 2, FLOOR - 14 - hip); px(mid + 3, hip + 4, ramp(L.pant)[2], 1, FLOOR - 14 - hip); }
  } else if (side) {
    const s1 = step ? (frame === 1 ? 8 : -8) : 0;
    layer(ramp(L.pant)[2], s => s.cap(35, hip - 1, 35 + s1, FLOOR - 4, 4.4)); shoe(35 + s1, FLOOR - 1, -3);
    layer(L.pant, s => s.cap(32, hip - 1, 32 - s1, FLOOR - 4, 4.6)); shoe(32 - s1, FLOOR - 1, -3);
  } else {
    const l = step && frame === 1 ? 4 : 0, r = step && frame === 3 ? 4 : 0;
    for (const [d, up] of [[-1, l], [1, r]]) { layer(L.pant, s => s.cap(mid + d * 5.5, hip, mid + d * 6, FLOOR - 5 - up, 5)); shoe(mid + d * 6.5, FLOOR - 1 - up); }
    layer(L.pant, s => s.r(mid - 11, hip - 4, 23, 8), { edge: false }); px(mid - 1, hip + 3, ramp(L.pant)[3], 2, 5);
  }

  // ---- body ----
  layer(tones(skin)[2], s => s.r(hx - 4, neck - 5, 9, 9), { edge: false });
  if (side) layer(L.main, s => s.t(neck, hip + 2, 28, 40, 26, 41));
  else layer(L.main, s => s.o(mid - sw + 5, neck + 6, 6, 6).o(mid + sw - 5, neck + 6, 6, 6).t(neck, neck + 6, mid - sw + 4, mid + sw - 4, mid - sw, mid + sw).t(neck + 6, hip + 2, mid - sw, mid + sw, mid - ww, mid + ww));
  if (long) layer(L.main, s => side ? s.t(hip - 6, hip + (kid ? 6 : 16), 27, 40, 24, 43) : s.t(hip - 6, hip + (kid ? 6 : 16), mid - ww, mid + ww, mid - ww - 4, mid + ww + 4));

  const vee = c => layer(c, s => s.t(neck, neck + 7, mid - 6, mid + 6, mid - 1, mid + 1), { edge: false, flat: true });
  const buttons = (y0, y1, c) => { for (let y = y0; y < y1; y += 5) px(mid - 1, y, c, 2, 2); };
  if (front) {
    if (saree) {
      layer(L.blouse, s => s.t(neck, neck + 13, mid - sw, mid + sw, mid - ww, mid + ww)); vee(skin);
      // The pallu, from the hip up over the shoulder, its border catching the light.
      const n = trunk; layer(L.main, s => { for (let i = 0; i <= n; i++) s.r(Math.round(mid + 4 - i * .5), neck + i, 7 + Math.round(i * .3), 1); });
      for (let i = 0; i <= n; i++) { px(mid + 3 - i * .5, neck + i, L.trim, 3, 1); if (i % 5 === 0) px(mid + 4 - i * .5, neck + i, GOLD, 2, 1); }
      for (let x = -4; x <= 4; x += 2) px(mid + x, neck + 8 - Math.abs(x) / 2, GOLD, 1, 2);
    }
    if (L.wear === 'waistcoat') { layer(L.trim, s => s.t(neck, hip + 4, mid - 6, mid + 6, mid - 6, mid + 6)); for (const d of [-1, 1]) layer(L.main, s => s.t(neck + 1, hip, Math.min(mid + d * (sw - 1), mid + d * 6), Math.max(mid + d * (sw - 1), mid + d * 6), Math.min(mid + d * ww, mid + d * 2), Math.max(mid + d * ww, mid + d * 2))); buttons(neck + 10, hip - 2, '#8a5430'); px(mid + 5, neck + 9, GOLD, 4, 2); }
    if (L.wear === 'jacket') { layer(L.trim, s => s.t(neck, hip, mid - 7, mid + 7, mid - 6, mid + 6)); vee(skin); for (const d of [-1, 1]) { layer(L.main, s => s.t(neck, hip + 2, Math.min(mid + d * sw, mid + d * 4), Math.max(mid + d * sw, mid + d * 4), Math.min(mid + d * ww, mid + d * 6), Math.max(mid + d * ww, mid + d * 6))); layer(mHi, s => s.cap(mid + d * 4.5, neck + 1, mid + d * 6, neck + 12, 1.4), { edge: false, flat: true }); px(mid + d * 8 - 2, hip - 7, mDeep, 4, 1); } }
    if (L.wear === 'sweater') { vee('#f4e8d0'); layer(L.trim, s => s.r(mid - ww, neck + 12, ww * 2 + 1, 4), { edge: false, flat: true }); for (let x = -ww + 1; x < ww; x += 4) { px(mid + x, neck + 13, '#fff6e2', 2, 2); px(mid + x, neck + 19, mSh, 2, 2); } px(mid - ww, hip - 2, mDeep, ww * 2 + 1, 2); }
    if (L.wear === 'kurta') {
      vee(skin); px(mid - 1, neck + 7, mDeep, 2, 10); buttons(neck + 8, neck + 17, GOLD);
      for (let x = -ww; x < ww; x += 4) px(mid + x, hip + (kid ? 4 : 13), GOLD, 2, 2);
      // Dupatta: down one side, thrown over the other shoulder.
      layer(L.trim, s => s.t(neck, hip + (kid ? 4 : 12), mid - sw + 1, mid - sw + 7, mid - sw - 1, mid - sw + 5)); layer(L.trim, s => s.cap(mid + sw - 4, neck + 1, mid + sw - 1, neck + 12, 3)); px(mid - sw - 1, hip + (kid ? 2 : 10), GOLD, 6, 1);
    }
    if (L.wear === 'sherwani') { layer(L.trim, s => s.r(mid - 4, neck, 9, 3), { edge: false, flat: true }); px(mid, neck + 3, mDeep, 1, 17); buttons(neck + 5, neck + 22, L.trim); layer(L.trim, s => s.r(mid - ww - 1, hip + (kid ? 3 : 13), ww * 2 + 3, 2), { edge: false, flat: true }); px(mid, hip + 3, mDeep, 1, kid ? 4 : 13); }
    if (L.wear === 'shirt' || L.wear === 'mundu') { vee(skin); for (const d of [-1, 1]) layer(mHi, s => s.cap(mid + d * 5, neck + 1, mid + d * 2, neck + 6, 2), { flat: true }); px(mid, neck + 8, mDeep, 1, trunk - 10); buttons(neck + 10, hip - 2, '#fff6e2'); layer(mSh, s => s.r(mid + 4, neck + 11, 6, 5)); }
    if (L.wear === 'hoodie') { layer(mSh, s => s.cap(mid - 8, neck + 1, mid, neck + 5, 3).cap(mid + 8, neck + 1, mid, neck + 5, 3)); layer(mSh, s => s.t(hip - 12, hip - 3, mid - 6, mid + 6, mid - 9, mid + 9)); for (const d of [-3, 2]) { px(mid + d, neck + 7, L.trim, 2, 9); px(mid + d, neck + 16, mDeep, 2, 2); } px(mid - ww, hip - 1, mDeep, ww * 2 + 1, 2); }
    if (L.wear === 'top') { vee(skin); for (let x = -5; x <= 5; x += 2) px(mid + x, neck + 9 - Math.abs(x) / 2, GOLD, 1, 2); px(mid - 1, neck + 10, GOLD, 3, 3); layer(L.trim, s => s.r(mid - ww, hip - 3, ww * 2 + 1, 4), { edge: false, flat: true }); px(mid - 2, hip - 3, GOLD, 4, 4); }
    if (L.wear === 'uniform') { for (const d of [-1, 1]) layer('#ffffff', s => s.cap(mid + d * 5, neck + 1, mid + d * 2, neck + 5, 2), { flat: true }); layer(L.trim, s => s.t(neck + 4, neck + 17, mid - 1, mid + 1, mid - 3, mid + 3)); layer(L.pant, s => s.r(mid - ww, hip - 3, ww * 2 + 1, 6)); px(mid - sw + 2, neck + 1, '#8a5430', 3, trunk - 4); px(mid + sw - 4, neck + 1, '#8a5430', 3, trunk - 4); }
    if (L.shawl) { layer(L.shawl, s => s.t(neck, neck + 9, mid - sw - 1, mid - sw + 8, mid - sw - 2, mid - sw + 7).t(neck + 8, hip + 14, mid - sw - 2, mid - sw + 7, mid - sw, mid - sw + 7)); px(mid - sw, hip + 12, GOLD, 8, 2); for (let y = neck + 6; y < hip + 10; y += 6) px(mid - sw + 2, y, GOLD, 2, 2); }
    if (L.jewels) { for (let x = -6; x <= 6; x += 2) px(mid + x, neck + 4 - Math.floor(Math.abs(x) / 3), GOLD, 2, 2); px(mid - 1, neck + 6, GOLD, 3, 4); px(mid, neck + 10, '#d9262c', 1, 2); }
  } else if (back) {
    if (saree) { layer(L.blouse, s => s.t(neck, neck + 11, mid - sw, mid + sw, mid - ww, mid + ww)); layer(L.main, s => s.r(mid - 10, neck, 9, trunk + 12)); px(mid - 10, neck, L.trim, 2, trunk + 12); }
    if (L.wear === 'kurta') layer(L.trim, s => s.r(mid - sw + 1, neck, sw * 2 - 1, 5).t(neck + 4, hip + 10, mid + 4, mid + 10, mid + 4, mid + 10));
    if (L.wear === 'hoodie') layer(mSh, s => s.o(mid, neck + 6, 10, 8));
    if (L.wear === 'uniform') { layer('#6f7fc4', s => s.r(mid - ww, neck + 3, ww * 2 + 1, 19)); layer('#34407f', s => s.r(mid - 6, neck + 11, 13, 7)); }
    if (['waistcoat', 'jacket', 'shirt'].includes(L.wear)) px(mid, neck + 6, mSh, 1, trunk - 8);
  } else {
    if (saree) { layer(L.blouse, s => s.t(neck, neck + 11, 29, 39, 28, 40)); layer(L.main, s => s.t(neck, hip + 4, 35, 40, 27, 37)); for (let i = 0; i <= trunk; i++) px(34 - i * .3, neck + i, L.trim, 2, 1); }
    if (L.wear === 'waistcoat' || L.wear === 'jacket') layer(L.trim, s => s.t(neck, hip, 27, 31, 26, 29));
    if (L.wear === 'kurta') layer(L.trim, s => s.t(neck, hip + 10, 29, 34, 29, 34));
    if (L.wear === 'hoodie') layer(mSh, s => s.o(41, neck + 3, 7, 7));
    if (L.wear === 'uniform') layer('#6f7fc4', s => s.r(38, neck + 3, 9, 18));
  }

  // ---- arms ----
  // Points are given on the 34-wide grid, with heights counted from the shoulders.
  const hand = (x, y) => { layer(skin, s => s.o(x * 2, neck + y * 2, 3.8)); };
  const limb = (x0, y0, x1, y1, colour = sleeve) => layer(colour, s => s.cap(x0 * 2, neck + y0 * 2, x1 * 2, neck + y1 * 2, 3.7));
  const bend = (x0, y0, x1, y1, x2, y2) => layer(sleeve, s => s.cap(x0 * 2, neck + y0 * 2, x1 * 2, neck + y1 * 2, 3.7).cap(x1 * 2, neck + y1 * 2, x2 * 2, neck + y2 * 2, 3.3));
  const A = (mid - sw + 1) / 2, B = (mid + sw - 1) / 2, T = trunk / 2, beat = frame % 2;
  const short = saree || L.wear === 'top' || L.wear === 'mundu';
  const hang = (right, lift) => {
    const d = right ? 1 : -1, x0 = right ? B : A, x1 = x0 + d * 1.8, y1 = T - 1 - (lift > 0 ? 1 : 0);
    if (short) { limb(x0, 3, x1, y1, skin); limb(x0, 3, x0 + d * .8, 3 + (y1 - 3) * .4); } else limb(x0, 3, x1, y1);
    hand(x1 + d * .1, y1 + 1.4); if (saree) px((x1 + d * .1) * 2 - 3, neck + y1 * 2 - 1, GOLD, 7, 2);
  };
  const lap = () => { bend(A, 3, A - 1.5, T - 5, 14.5, T + .5); bend(B, 3, B + 1.5, T - 5, 19.5, T + .5); hand(15.5, T + 1); hand(18.5, T + 1); };
  const arms = () => {
    if (side) {
      if (pose === 'scold') { limb(17, 3, 9, 3); hand(8, 3); layer(skin, s => s.cap(16, neck + 4, 16, neck - 4, 1.6)); }
      else if (sit) { bend(17, 3, 16.5, T - 6, 11, T); hand(10.5, T + .5); }
      else { const ax = 17 + swing * 3; limb(17, 3, ax, T - 1, ramp(sleeve)[2]); hand(ax, T + .5); }
    } else if (front) switch (act.split('-')[0]) {
      case 'sit': lap(); break;
      // Holding the channel's microphone at their chest, or a phone to their ear.
      case 'mic': hang(false, 0); bend(B, 4, 23.5, 9.5, 18, 7.5); hand(17.6, 7); break;
      case 'call': hang(false, 0); bend(B, 3, 30.5, 3, 28.5, -5); hand(28, -5.5); break;
      case 'listen': hang(false, 0); bend(B, 3, 29, 5, 27.5, -5); layer(skin, s => s.o(55, neck - 13, 4.6, 7)); break;
      case 'think': bend(A, 4, 11, 9, 20, 8); bend(B, 4, 24, 9, 20, 1.5); hand(19, .5); break;
      case 'speak': hang(false, 0); bend(B, 3, 26, 8, 29, 5 - beat * 2); hand(30, 4 - beat * 2); break;
      case 'wave': hang(false, 0); bend(B, 3, 28, 2, 29.5, -6); hand(29.5 + beat * 2, -9); break;
      case 'scold': bend(A, 3, 6, 8, 12, T - 3); hand(12.5, T - 3); bend(B, 3, 27, 6, 28 + beat * 2, -2); hand(28 + beat * 2, -4); layer(skin, s => s.cap(56 + beat * 4, neck - 10, 56 + beat * 4, neck - 18, 1.8)); break;
      case 'tease': bend(A, 3, 5, 5, 4, -4); hand(4, -6 + beat); bend(B, 3, 29, 5, 30, -4); hand(30, -6 + (1 - beat)); break;
      case 'proud': bend(A, 3, 5.5, 8, 12, T - 3); hand(12.5, T - 2.5); bend(B, 3, 28.5, 8, 22, T - 3); hand(21.5, T - 2.5); break;
      case 'fuss': bend(A, 4, 6, 6, 7, -3); hand(7.5, -5 + beat); bend(B, 4, 28, 6, 27, -3); hand(26.5, -5 + beat); break;
      case 'clap': { const gap = beat ? 0 : 3; bend(A, 3, 10, 8, 15.5 - gap, 5); bend(B, 3, 24, 8, 18.5 + gap, 5); hand(15.5 - gap, 4); hand(18.5 + gap, 4); break; }
      case 'whistle': hang(false, 0); bend(B, 3, 26, 7, 20, 0); hand(19.5, -1.5); break;
      case 'love': hang(false, 0); bend(B, 4, 23, 9, 17, 5); hand(16.5, 5); break;
      case 'hug': limb(A, 3, 3, 2 - beat); hand(2.5, 1 - beat); limb(B, 3, 31, 2 - beat); hand(31.5, 1 - beat); break;
      case 'laugh': hang(false, 0); bend(B, 4, 23, 9, 18, 9); hand(17, 9); break;
      default: hang(false, swing); hang(true, -swing);
    } else { hang(false, swing); hang(true, -swing); }
  };
  // Hands that come up to the face go over it.
  const over = front && (['think', 'whistle', 'fuss', 'listen', 'scold', 'clap'].includes(act) || act.startsWith('call'));
  if (!over) arms();

  // ---- head ----
  if (side) layer(skin, s => s.o(hx - 1, cy, 17, 19).o(hx - 4, cy + 6, 14, 14).o(hx - 18, cy + 6, 2.6));
  else { if (L.style !== 'scarf' && L.style !== 'turban') for (const d of [-1, 1]) { layer(skin, s => s.o(hx + d * 18, cy + 4, 3.6, 5)); px(hx + d * 18 - 1, cy + 3, tones(skin)[2], 2, 3); } layer(skin, s => s.o(hx, cy, 18, 19).o(hx, cy + 5, 17, 15)); }
  if (!back) face(P, L, hx, cy, side, act, frame);
  hair(P, L, hx, cy, top, neck, dir);
  if (!back) glasses(P, L, hx, cy, side);
  if (front && L.jewels) for (const d of [-1, 1]) { px(hx + d * 18 - 1, cy + 9, GOLD, 3, 5); px(hx + d * 18 - 2, cy + 13, GOLD, 5, 2); }
  if (front && L.bindi) P.oval(hx, cy - 5, 2, 2, '#c22e2e');
  if (side && L.bindi) px(hx - 16, cy - 4, '#c22e2e', 2, 3);
  if (front && slim && L.style !== 'scarf') for (const d of [-1, 1]) { px(hx + d * 18 - 1, cy + 8, GOLD, 3, 3); px(hx + d * 18, cy + 11, GOLD, 1, 2); }
  if (over) arms();
  if (front && pose.startsWith('call')) { layer('#2b2440', s => s.cap(hx + 17, cy + 1, hx + 21, cy + 17, 3.4)); px(hx + 17, cy + 2, '#8d86b4', 2, 4); layer(skin, s => s.o(hx + 20, cy + 15, 4)); }
}

function face(P, L, hx, cy, side, pose, frame) {
  const { px, layer, oval, g } = P, lips = L.lips, [, , shade, deep] = tones(L.skin);
  const happy = pose === 'laugh' || pose === 'hug' || pose === 'love', ey = cy + 3, eyes = side ? [hx - 12] : [hx - 8, hx + 8];
  // Rosy cheeks.
  g.save(); g.globalAlpha = .34; for (const x of side ? [hx - 9] : [hx - 11, hx + 11]) oval(x, cy + 10, 4.4, 2.8, '#ee5a70'); g.restore();
  for (const [i, x] of eyes.entries()) {
    if (pose.endsWith('blink')) { px(x - 3, ey + 1, INK, 7, 2); }
    else if (happy || (pose === 'tease' && i === 1)) { px(x - 4, ey + 1, INK, 2, 2); px(x - 2, ey - 1, INK, 5, 2); px(x + 3, ey + 1, INK, 2, 2); }
    else {
      // A big eye: white, a tall brown iris, a dark lash line and two points of light.
      oval(x + .5, ey + .5, side ? 3 : 4.4, 5, '#fff8f0'); oval(x + .5, ey + 1, side ? 2.4 : 3.4, 4.6, '#5a3020'); oval(x + .5, ey + 1.5, 2, 3, INK);
      px(x - 2, ey - 2, '#ffffff', 2, 2); px(x + 2, ey + 3, '#ffffff', 1, 1); px(x - (side ? 3 : 4), ey - 5, INK, side ? 6 : 9, 2); px(x + (i || side ? 4 : -4), ey - 3, INK, 1, 2);
    }
    const by = ey - 10 - (pose === 'fuss' || pose === 'listen' ? 2 : 0), tilt = pose === 'scold' ? (i ? -1 : 1) : 0;
    for (let k = 0; k < 8; k++) px(x - 4 + k, by + Math.round(tilt * (k - 3.5) * .6) + (!tilt && (i ? k > 5 : k < 2) ? 1 : 0), L.brow, 1, 2);
  }
  if (!side) { px(hx - 1, cy + 9, shade, 3, 2); px(hx, cy + 8, tones(L.skin)[0], 2, 1); }
  const beard = L.beard === true ? L.hair : L.beard;
  const mx = side ? hx - 14 : hx, my = cy + 13;
  if (beard) layer(beard, s => side ? s.o(hx - 6, cy + 14, 11, 7).hollow(hx - 8, cy + 7, 12, 7) : s.o(hx, cy + 10, 15, 11).hollow(hx, cy + 3, 16, 12).hollow(hx, my + 1, 7, 3), { edge: false });
  const open = ((pose === 'speak' || pose === 'report' || pose.endsWith('-talk')) && frame % 2 === 0) || pose === 'laugh' || pose === 'fuss' || (pose === 'scold' && frame % 2 === 0), w = side ? 2 : 4;
  if (pose === 'tease') { px(mx - w, my, INK, w * 2 + 1, 2); oval(mx + 1, my + 3, 3, 3, '#e8667a'); }
  else if (pose === 'whistle') oval(mx + .5, my + 1, 2.4, 2.4, INK);
  else if (open) { const big = pose === 'laugh' ? 1.3 : 1; oval(mx + .5, my + 1, w * big + .5, 3.6 * big, INK); oval(mx + .5, my + 3, w * big - 1, 1.6, '#e0707a'); px(mx - w + 1, my - 2, '#fff8f0', w * 2 - 1, 2); }
  else if (pose === 'think' || pose === 'scold') px(mx - 2, my + 1, deep, 5, 2);
  else { px(mx - w - 1, my - 1, deep, 2, 1); px(mx - w + 1, my, deep, w * 2 - 1, 1); px(mx + w, my - 1, deep, 2, 1); px(mx - w + 1, my + 1, lips, w * 2 - 1, 2); }
  if (L.moustache) layer(L.moustache, s => side ? s.cap(hx - 17, cy + 11, hx - 11, cy + 12, 2) : s.cap(hx - 1, cy + 10, hx - 8, cy + 12, 2.2).cap(hx + 1, cy + 10, hx + 8, cy + 12, 2.2), { edge: false });
}

function hairBehind(P, L, hx, cy, neck, side) {
  const { layer } = P, H0 = L.hair;
  if (L.style === 'long') layer(H0, s => side ? s.t(cy, neck + 16, hx, hx + 17, hx + 3, hx + 15) : s.o(hx, cy, 22, 22).t(cy, neck + 14, hx - 22, hx + 22, hx - 19, hx + 19));
  if (L.style === 'curly') layer(H0, s => { s.o(hx + (side ? 6 : 0), cy + 1, side ? 17 : 23, 22); for (const [x, y] of [[-20, 10], [-17, 18], [20, 10], [17, 18], [-22, 0], [22, 0]]) if (!side || x > 0) s.o(hx + x, cy + y, 6); });
  if (L.style === 'bob') layer(H0, s => side ? s.t(cy, cy + 16, hx, hx + 18, hx + 1, hx + 16) : s.t(cy - 2, cy + 16, hx - 21, hx + 21, hx - 19, hx + 19));
}

function hair(P, L, hx, cy, top, neck, dir) {
  const { layer, px } = P, side = dir === 'left', back = dir === 'up', front = !side && !back, H0 = L.hair, [hi, , sh, deep] = ramp(H0), skinHi = tones(L.skin)[0];
  const shine = (x, y, w = 8) => { px(x, y, hi, w, 2); px(x - 3, y + 2, hi, 4, 2); };
  // The cap of hair every style starts from, open where the face is; `brow` moves the hairline down.
  const cap = (s, brow = 0) => {
    if (back) s.o(hx, cy - 1, 20, 21).o(hx, cy + 4, 18, 16);
    else if (side) s.o(hx, cy - 2, 19, 20).hollow(hx - 16, cy + 8 + brow, 17, 17).o(hx + 6, cy + 2, 11, 14);
    else s.o(hx, cy - 2, 20, 20).hollow(hx, cy + 8 + brow, 17, 18).cut(hx - 16, cy + 9 + brow, 33, 24);
  };
  const parted = s => { cap(s); if (front) s.cut(hx - 1, cy - 14, 2, 6); };
  const braid = (x0, y0, n, drift) => { for (let i = 0; i < n; i++) { const x = x0 + (i * drift) / n; layer(H0, s => s.o(x, y0 + i * 6, 5 - i * .3, 4.4)); px(x - 3, y0 + i * 6 - 2, hi, 2, 2); } const y = y0 + n * 6 - 1; layer('#f0961e', s => s.r(x0 + drift - 3, y - 2, 6, 3)); layer(H0, s => s.cap(x0 + drift, y + 1, x0 + drift, y + 5, 2.4)); };
  switch (L.style) {
    case 'bun': layer(H0, parted); if (back) { layer(H0, s => s.o(hx, cy - 1, 10, 9)); shine(hx - 5, cy - 6, 6); } else if (side) { layer(H0, s => s.o(hx + 18, cy, 8, 8)); px(hx + 15, cy - 4, hi, 4, 2); } else { layer(H0, s => s.o(hx, top - 1, 10, 7)); shine(hx - 5, top - 5, 6); shine(hx - 13, cy - 13, 6); } break;
    case 'thin': if (front) { for (const d of [-1, 1]) layer(H0, s => s.o(hx + d * 17, cy - 3, 4.6, 9).o(hx + d * 13, cy - 13, 7, 5)); px(hx - 8, cy - 15, skinHi, 8, 2); px(hx - 4, cy - 19, H0, 2, 3); px(hx + 1, cy - 20, H0, 1, 4); } else { layer(H0, s => back ? s.o(hx, cy + 1, 20, 18).hollow(hx, cy - 16, 13, 12) : s.o(hx + 8, cy, 11, 14).hollow(hx - 2, cy + 6, 10, 12)); px(hx - 6, cy - 15, skinHi, 8, 2); } break;
    case 'plait': { layer(H0, parted); if (!back) shine(hx - 12, cy - 14); if (L.sindoor && front) px(hx - 1, cy - 18, '#d9262c', 3, 9);
      const bloom = (x, y) => { P.oval(x, y, 3.4, 3.2, '#f7a01e'); px(x - 1, y - 2, '#ffd45a', 2, 2); px(x, y, '#d9661c', 1, 1); };
      if (back) { braid(hx, cy + 16, 5, 0); for (const x of [-9, -3, 3, 9]) bloom(hx + x, cy + 8); } else if (side) { braid(hx + 12, cy + 12, 4, 3); bloom(hx + 13, cy + 1); bloom(hx + 14, cy + 8); } else { braid(hx - 17, cy + 16, L.size > 12 ? 2 : 4, -1); if (L.size > 12) braid(hx + 17, cy + 16, 2, 1); bloom(hx - 18, cy - 6); bloom(hx - 15, cy - 12); } break; }
    case 'crop': layer(H0, s => { cap(s, -2); if (!back) s.o(hx - 4, cy - 19, 12, 5); if (front) s.t(cy - 15, cy - 9, hx - 16, hx - 2, hx - 16, hx - 13); }); shine(hx - 9, cy - 20, 9); break;
    case 'quiff': layer(sh, s => cap(s, -3)); layer(H0, s => back ? s.o(hx, cy - 12, 17, 11) : side ? s.o(hx - 6, cy - 18, 14, 9) : s.o(hx + 3, cy - 20, 15, 9).o(hx - 8, cy - 16, 9, 6)); shine(hx - 4, cy - 26, 11); break;
    case 'pony': { layer(H0, s => { cap(s, back ? 0 : -2); if (front) s.o(hx - 9, cy - 12, 11, 6); });
      if (back) { layer(H0, s => s.cap(hx, cy - 3, hx + 1, neck + 18, 6)); layer(L.trim, s => s.o(hx, cy - 5, 6, 3)); }
      else if (side) { layer(H0, s => s.cap(hx + 17, cy - 2, hx + 19, neck + 6, 5.4)); layer(L.trim, s => s.o(hx + 16, cy - 6, 3, 5)); }
      else { layer(H0, s => s.cap(hx + 19, cy - 6, hx + 22, neck + 8, 5.4)); layer(L.trim, s => s.o(hx + 17, cy - 10, 4.4)); }
      shine(hx - 11, cy - 15, 10); break; }
    case 'messy': layer(H0, s => { cap(s, -2); for (const [x, y, r] of [[-12, -17, 7], [-2, -21, 7], [9, -18, 7], [16, -11, 5], [-17, -10, 5]]) if (!side || x > -14) s.o(hx + x, cy + y, r); s.cap(hx - 4, cy - 23, hx + 2, cy - 26, 2).cap(hx + 10, cy - 20, hx + 17, cy - 24, 2); if (front) s.cap(hx - 9, cy - 13, hx - 11, cy - 7, 3).cap(hx + 1, cy - 14, hx + 4, cy - 7, 3.4).cap(hx + 11, cy - 12, hx + 9, cy - 8, 2.6); }); shine(hx - 11, cy - 20); shine(hx + 5, cy - 18, 5); break;
    case 'long': if (back) { layer(H0, s => { cap(s); s.t(cy + 4, neck + 18, hx - 20, hx + 20, hx - 18, hx + 18); }); for (const x of [-10, 2, 11]) px(hx + x, cy + 4, sh, 2, 30); shine(hx - 11, cy - 12, 10); } else { layer(H0, s => { cap(s, -3); if (side) s.cap(hx + 8, cy, hx + 10, neck + 10, 7); else { s.o(hx + 8, cy - 12, 12, 7); for (const d of [-1, 1]) s.cap(hx + d * 18, cy - 4, hx + d * 17, neck + 10, 3.6); } }); shine(hx - 11, cy - 15, 11); } break;
    case 'curly': layer(H0, s => { cap(s, -1); for (const [x, y] of [[-17, -9], [-13, -17], [-4, -21], [7, -20], [16, -13], [-20, 1], [20, 0]]) if (!side || x > -15) s.o(hx + x, cy + y, 6.6); if (back) s.o(hx, cy + 6, 20, 17); }); for (const [x, y] of [[-15, -12], [-5, -22], [8, -18], [-20, 0], [17, -7]]) if (!side || x > -14) { px(hx + x, cy + y, hi, 3, 2); px(hx + x + 4, cy + y + 3, deep, 3, 2); } break;
    case 'bob': layer(H0, s => { cap(s, -2); if (front) { s.o(hx - 6, cy - 12, 14, 7); for (const d of [-1, 1]) s.cap(hx + d * 18, cy - 4, hx + d * 17, cy + 13, 3.6); } else if (back) s.r(hx - 19, cy, 39, 16); else s.o(hx + 8, cy + 6, 11, 12); }); shine(hx - 11, cy - 15, 11); break;
    case 'scarf': layer(H0, s => { if (back) s.o(hx, cy, 22, 23).t(cy + 14, neck + 16, hx - 17, hx + 17, hx - 15, hx + 15); else if (side) s.o(hx + 2, cy - 1, 21, 22).hollow(hx - 13, cy + 5, 13, 15).t(cy + 16, neck + 12, hx - 10, hx + 14, hx - 8, hx + 12); else s.o(hx, cy - 1, 22, 23).t(cy + 14, neck + 14, hx - 17, hx + 17, hx - 13, hx + 13).hollow(hx, cy + 4, 15, 16); }); if (front) { px(hx - 9, neck + 4, sh, 18, 2); px(hx - 5, neck + 9, sh, 13, 2); px(hx - 12, cy - 17, hi, 9, 2); } break;
    case 'turban': layer(H0, s => { s.o(hx, cy - 14, 21, 13).o(hx + 2, cy - 22, 13, 8); if (!front) s.r(hx - 17, cy - 12, back ? 35 : 34, back ? 14 : 9); if (front) s.hollow(hx, cy + 3, 15, 13); }); for (let i = 0; i < 7; i++) { px(hx - 17 + i * 3, cy - 12 - i * 2, deep, 7, 2); px(hx + 3 - i * 2, cy - 24 + i * 2, sh, 7, 2); } px(hx - 8, cy - 25, hi, 9, 2); break;
    case 'bald': px(hx - 7, cy - 15, skinHi, 9, 2); px(hx - 9, cy - 13, skinHi, 4, 2); break;
    case 'bowl': layer(H0, s => { if (back) s.o(hx, cy - 1, 21, 21); else if (side) s.o(hx, cy - 3, 20, 20).cut(hx - 24, cy - 3, 24, 30).cut(hx - 2, cy + 10, 30, 20); else s.o(hx, cy - 3, 21, 20).cut(hx - 16, cy - 6, 33, 30).cut(hx - 24, cy + 6, 50, 20); }); shine(hx - 12, cy - 17, 12); break;
  }
}

function glasses(P, L, hx, cy, side) {
  const { px } = P, y = cy + 3;
  if (L.glasses) {
    const rim = L.glasses === 'half' ? '#a8741c' : '#3a2a40';
    const ring = x => {
      if (L.glasses === 'square') { px(x - 6, y - 5, rim, 13, 1); px(x - 6, y + 6, rim, 13, 1); px(x - 6, y - 4, rim, 1, 10); px(x + 6, y - 4, rim, 1, 10); }
      else { px(x - 6, y + 1, rim, 1, 4); px(x + 6, y + 1, rim, 1, 4); px(x - 5, y + 5, rim, 2, 1); px(x + 4, y + 5, rim, 2, 1); px(x - 3, y + 6, rim, 7, 1); }
      px(x + 2, y - 3, 'rgba(255,255,255,.55)', 3, 1);
    };
    if (side) { ring(hx - 12); px(hx - 5, y, rim, 12, 1); } else { ring(hx - 8); ring(hx + 8); px(hx - 1, y, rim, 3, 1); }
  }
  // Sunglasses pushed up into the hair.
  if (L.shades) { for (const x of side ? [hx - 13] : [hx - 9, hx + 9]) { px(x - 6, cy - 17, '#2b2030', 12, 6); px(x - 5, cy - 11, '#2b2030', 10, 1); px(x - 4, cy - 16, '#8d86b4', 4, 2); } if (!side) px(hx - 3, cy - 16, '#d9a02e', 6, 2); }
}

// Lamp light from the upper left, cool shade to the lower right. Only ever paints on the figure, never round it.
function lamp(g) {
  const light = g.createLinearGradient(HW * .2, 0, HW * .85, HH);
  light.addColorStop(0, 'rgba(255,226,170,.16)'); light.addColorStop(.45, 'rgba(255,226,170,0)'); light.addColorStop(1, 'rgba(44,24,92,.26)');
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = light; g.fillRect(0, 0, HW, HH); g.restore();
}

const cache = new Map();
export const DIRS = ['down', 'up', 'left', 'right'];
// pose: stand | blink | sit | listen | think | speak | wave | scold | tease | proud | fuss | laugh | love | clap | whistle | hug
export function person(id, dir = 'down', frame = 0, pose = 'stand') {
  const key = `${id}|${dir}|${frame}|${pose}`;
  let hit = cache.get(key);
  if (hit) return hit;
  if (dir === 'right') hit = flip(person(id, 'left', frame, pose));
  else { hit = canvas(HW, HH); const g = hit.getContext('2d', { willReadFrequently: true }); paint(g, id, dir, frame, pose); outline(hit, INK); lamp(g); }
  // Already at the room's detail, so it is not to be doubled again.
  hit.fine = true;
  cache.set(key, hit);
  return hit;
}
// In a room people stand a little smaller than they are drawn, so the house has space around them.
export const ROOM_SCALE = .86;
export function inRoom(id, dir = 'down', frame = 0, pose = 'stand') {
  const key = `room|${id}|${dir}|${frame}|${pose}`;
  let hit = cache.get(key);
  if (hit) return hit;
  if (dir === 'right') hit = flip(inRoom(id, 'left', frame, pose));
  else {
    const full = canvas(HW, HH), f = full.getContext('2d', { willReadFrequently: true }); paint(f, id, dir, frame, pose);
    hit = canvas(HW, HH); const g = hit.getContext('2d', { willReadFrequently: true }), from = f.getImageData(0, 0, HW, HH).data, to = g.createImageData(HW, HH);
    // Sampled about the middle and the floor, so both eyes lose the same rows and the feet stay down.
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) { const sx = Math.floor(34 + (x + .5 - 34) / ROOM_SCALE), sy = Math.floor(FLOOR + (y + .5 - FLOOR) / ROOM_SCALE); if (sx >= 0 && sx < HW && sy >= 0 && sy < HH) to.data.set(from.subarray((sy * HW + sx) * 4, (sy * HW + sx) * 4 + 4), (y * HW + x) * 4); }
    g.putImageData(to, 0, 0); outline(hit, INK); lamp(g);
  }
  hit.fine = true;
  cache.set(key, hit);
  return hit;
}
// The same person facing you, for wherever they are seen close.
export const closeUp = (id, frame = 0, pose = 'stand') => person(id, 'down', frame, pose);
// How tall someone is on screen, in sprite pixels, for tags and arrows.
export const tallness = (id, pose = 'stand') => { const size = LOOK[id]?.size ?? 0, trunk = size > 12 ? 11 : 15; return pose === 'sit' ? 32 + trunk : H - 2 - size; };

// Head and shoulders for cards, 80x80.
export function portrait(id) {
  const key = `portrait|${id}`;
  if (cache.has(key)) return cache.get(key);
  const out = canvas(80, 80), g = out.getContext('2d'), size = LOOK[id].size ?? 0, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  box(0, 0, 80, 80, '#5e3720');
  const wall = g.createRadialGradient(40, 28, 4, 40, 40, 52);
  wall.addColorStop(0, '#fff0c9'); wall.addColorStop(1, '#e2a95c');
  g.fillStyle = wall; g.fillRect(3, 3, 74, 74);
  g.imageSmoothingEnabled = false;
  // Close on the face: head and shoulders fill the frame.
  g.drawImage(closeUp(id), 5, size * 2 + 2, 58, 58, 3, 3, 74, 74);
  box(0, 77, 80, 3, '#5e3720');
  cache.set(key, out);
  return out;
}
