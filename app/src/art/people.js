// The family, 34x62: a grown-up is a little over three heads tall. Built from layers; each gets its own light,
// shade and soft coloured edge, and only the outside of the whole figure is inked.
import { canvas, outline, flip } from './draw.js';
import { ramp, skinRamp } from './ramp.js';
import { remaster } from './remaster.js';
import { C } from './palette.js';

export const W = 34, H = 62;
const FLOOR = 59;

const SKINS = ['#d99a72', '#e3a87c', '#efbd92', '#dd9e70', '#eab488', '#cd8f66', '#f1c29c', '#e2a578', '#b97a52', '#c48a60'];
const tones = colour => (SKINS.includes(colour) ? skinRamp(colour) : ramp(colour));

export const LOOK = {
  dadi: { size: 5, skin: '#d99a72', hair: '#e9e5e2', style: 'bun', brow: '#a59e9a', glasses: 'half', wear: 'saree', main: '#f3e3c2', trim: '#c4623a', blouse: '#97432a', lips: '#b3584a' },
  yash: { skin: '#e3a87c', hair: '#a39ea6', style: 'thin', brow: '#77717c', glasses: 'square', moustache: '#c4bfc4', wear: 'waistcoat', main: '#34407f', trim: '#f0e0bc', pant: '#e6d3a8', lips: '#a85f4c' },
  nandini: { skin: '#efbd92', hair: '#34201f', style: 'plait', brow: '#3a2422', bindi: true, sindoor: true, wear: 'saree', main: '#b8315f', trim: '#e0aa35', blouse: '#862145', lips: '#c4475a' },
  rahul: { skin: '#dd9e70', hair: '#3a2723', style: 'crop', brow: '#2b1b18', beard: true, wear: 'jacket', main: '#37467f', trim: '#f0e0bc', pant: '#6a4530', lips: '#a85a4a' },
  anjali: { skin: '#eab488', hair: '#2f1c22', style: 'pony', brow: '#35211f', bindi: true, wear: 'kurta', main: '#f09a22', trim: '#4f7d3a', pant: '#33592b', lips: '#c4525a' },
  rohan: { skin: '#cd8f66', hair: '#33221f', style: 'messy', brow: '#2b1b18', wear: 'hoodie', main: '#cc3d34', trim: '#f4e8d0', pant: '#6f7d88', lips: '#9c5244' },
  poo: { skin: '#f1c29c', hair: '#6a3320', style: 'long', brow: '#5a2c1c', shades: true, wear: 'top', main: '#ee7aa6', trim: '#f8edd2', pant: '#6475bd', lips: '#d0506a' },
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
  dev: { skin: '#b97a52', hair: '#241614', style: 'quiff', brow: '#241614', beard: true, wear: 'sherwani', main: '#3f7d4f', trim: '#f0c25a', pant: '#f4ead6', lips: '#8f4a3c' },
  mira: { skin: '#efbd92', hair: '#4a2a22', style: 'bob', brow: '#35211f', glasses: 'square', wear: 'shirt', main: '#ffc648', trim: '#fdf6e4', pant: '#4a6a9a', lips: '#c4475a' },
  imran: { skin: '#e2a578', hair: '#2b1b18', style: 'crop', brow: '#2b1b18', beard: true, wear: 'sherwani', main: '#e8eef0', trim: '#5f8f86', pant: '#f4f4ee', lips: '#a85a4a' },
  lata: { skin: '#cd8f66', hair: '#c9c2c4', size: 3, style: 'bob', brow: '#8a8286', glasses: 'half', bindi: true, wear: 'kurta', main: '#6f5a9a', trim: '#f0c25a', pant: '#4a3a6a', lips: '#b3584a' },
  joseph: { skin: '#b97a52', hair: '#241614', style: 'bald', brow: '#6f686c', beard: '#a39ea6', wear: 'shirt', main: '#c4623a', trim: '#f4ead6', pant: '#5a5048', lips: '#8f4a3c' },
  ayesha: { skin: '#d99a72', hair: '#34201f', style: 'long', brow: '#2b1b18', wear: 'hoodie', main: '#5f9a7a', trim: '#fdf6e4', pant: '#3f4a6a', lips: '#c4525a' },
  chintu: { skin: '#dd9e70', hair: '#2b1b18', size: 17, style: 'messy', brow: '#2b1b18', wear: 'top', main: '#3e8fc0', trim: '#ffd45a', pant: '#6a4530', lips: '#b4604e' },
  guddi: { skin: '#e3a87c', hair: '#2f1d1a', size: 18, style: 'plait', brow: '#2b1b18', wear: 'kurta', main: '#e8517a', trim: '#ffd45a', pant: '#7a3f8a', lips: '#c4525a' },
};
export const AVATARS = ['zoya', 'harpreet', 'tara', 'dev', 'mira', 'imran', 'lata', 'joseph', 'ayesha', 'chintu', 'guddi'];

// ---------------- masks ----------------
// A mask builder. Coordinates are sprite pixels.
function shape(fn) {
  const m = new Uint8Array(W * H);
  const put = (x, y, v = 1) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) m[y * W + x] = v; };
  const s = {
    r(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j); return s; },
    // Ellipse by centre and radii, edges rounded on whole pixels.
    o(cx, cy, rx, ry) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) put(x, y); return s; },
    // Rows of [y, x0, x1], both ends included.
    rows(list) { for (const [y, a, b] of list) for (let x = a; x <= b; x++) put(x, y); return s; },
    // A tapering block: x0..x1 at the top to x2..x3 at the bottom.
    t(y0, y1, x0, x1, x2, x3) { for (let y = y0; y <= y1; y++) { const k = (y - y0) / Math.max(1, y1 - y0); for (let x = Math.round(x0 + (x2 - x0) * k); x <= Math.round(x1 + (x3 - x1) * k); x++) put(x, y); } return s; },
    cut(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, 0); return s; },
    p(x, y) { put(x, y); return s; },
  };
  fn(s);
  return m;
}

function painter(g) {
  const has = (m, x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
  return {
    // One part of the figure: a soft edge onto what is behind it, then light from the top left.
    layer(colour, fn, { flat = false, edge = true } = {}) {
      const m = shape(fn), [hi, base, shade, deep, line] = tones(colour), below = edge ? g.getImageData(0, 0, W, H).data : null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (has(m, x, y)) {
          let c = base;
          if (!flat) {
            if (!has(m, x, y + 1)) c = deep;
            else if (!has(m, x + 1, y) || !has(m, x + 2, y) || !has(m, x, y + 2)) c = shade;
            else if (!has(m, x - 1, y) || !has(m, x, y - 1) || !has(m, x - 1, y - 1)) c = hi;
          }
          g.fillStyle = c; g.fillRect(x, y, 1, 1);
        } else if (edge && below[(y * W + x) * 4 + 3] > 120 && (has(m, x - 1, y) || has(m, x + 1, y) || has(m, x, y - 1) || has(m, x, y + 1))) {
          g.fillStyle = line; g.fillRect(x, y, 1, 1);
        }
      }
    },
    px(x, y, c, w = 1, h = 1) { g.fillStyle = C[c] ?? c; g.fillRect(x, y, w, h); },
  };
}

// ---------------- the figure ----------------
// Down the middle of the figure is x = 17. Heights hang from the top of the skull.
function paint(g, id, dir, frame, pose) {
  const L = LOOK[id], P = painter(g), { layer, px } = P, [mHi, , mSh, mDeep] = ramp(L.main);
  const side = dir === 'left', back = dir === 'up', front = dir === 'down', sit = pose === 'sit';
  const step = frame % 2 === 1 && !sit && !['speak', 'wave', 'scold', 'clap', 'hug', 'fuss', 'tease'].includes(pose);
  const swing = !step ? 0 : frame === 1 ? 1 : -1, size = L.size ?? 0, kid = size > 12;
  const trunk = kid ? 11 : 16, drop = sit ? FLOOR - 7 - (5 + size + 18 + trunk) : 0;
  const top = 5 + size + drop + (step ? 1 : 0), neck = top + 18, hip = neck + trunk;
  const skin = L.skin, saree = L.wear === 'saree', gold = '#f7d470', SHOE = saree || ['kurta', 'sherwani', 'mundu'].includes(L.wear) ? '#8a5430' : '#4a3038';
  const slim = saree || ['pony', 'long', 'plait', 'bob', 'curly', 'scarf'].includes(L.style);
  const a = kid || slim ? 12 : 11, z = kid || slim ? 21 : 22; // shoulders
  const sleeve = L.wear === 'waistcoat' ? L.trim : saree ? L.blouse : L.main;
  const long = !sit && (L.wear === 'kurta' || L.wear === 'sherwani');

  if (!back && L.style === 'long') layer(L.hair, s => side ? s.t(top + 6, neck + 9, 17, 25, 19, 24) : s.t(top + 7, neck + 8, 8, 25, 9, 24));
  if (!back && L.style === 'curly') layer(L.hair, s => side ? s.o(21, top + 11, 6, 9) : s.o(17, top + 10, 11, 10));

  // ---- legs ----
  if (sit) {
    const c = saree ? L.main : L.pant;
    if (side) { layer(c, s => s.t(hip - 2, FLOOR - 2, 13, 21, 8, 22)); layer(skin, s => s.o(9, FLOOR - 1.5, 3, 2)); }
    else {
      layer(c, s => s.r(11, hip - 1, 12, 5).o(9, FLOOR - 3.5, 5, 3.6).o(25, FLOOR - 3.5, 5, 3.6).r(9, FLOOR - 6, 16, 6));
      if (saree) { layer(L.trim, s => s.r(7, FLOOR - 1, 20, 2), { edge: false }); for (let x = 8; x < 27; x += 3) px(x, FLOOR - 1, gold); }
      else { layer(skin, s => s.o(14, FLOOR - .5, 2.8, 1.8)); layer(skin, s => s.o(20, FLOOR - .5, 2.8, 1.8)); }
    }
  } else if (saree) {
    const l1 = step && frame === 1 ? -1 : 0, l2 = step && frame === 3 ? -1 : 0;
    layer(SHOE, s => s.r(12, FLOOR - 1 + l1, 4, 2).r(18, FLOOR - 1 + l2, 4, 2));
    layer(L.main, s => side ? s.t(hip - 2, FLOOR - 2, 13, 21, 11, 22) : s.t(hip - 2, hip + 5, 12, 21, 11, 22).t(hip + 5, FLOOR - 2, 11, 22, 10, 23));
    layer(L.trim, s => s.r(side ? 11 : 10, FLOOR - 4, side ? 12 : 14, 2), { edge: false });
    for (let x = side ? 12 : 11; x < (side ? 23 : 24); x += 3) px(x, FLOOR - 3, gold);
    // Pleats fall straight down the front.
    if (front) for (const x of [15, 17, 19]) { px(x, hip + 3, mSh, 1, FLOOR - 8 - hip); px(x + 1, hip + 5, mHi, 1, FLOOR - 12 - hip); }
    if (side) px(15, hip + 2, mSh, 1, FLOOR - 7 - hip);
  } else if (L.wear === 'mundu') {
    layer(skin, s => s.r(12, FLOOR - 6, 4, 6).r(18, FLOOR - 6, 4, 6)); layer(SHOE, s => s.r(11, FLOOR - 1, 5, 2).r(18, FLOOR - 1, 5, 2));
    layer(L.pant, s => side ? s.t(hip - 1, FLOOR - 4, 13, 21, 12, 21) : s.t(hip - 1, FLOOR - 4, 12, 21, 11, 22));
    layer(L.trim, s => s.r(side ? 12 : 11, FLOOR - 5, side ? 10 : 12, 1), { edge: false, flat: true });
    if (front) { px(19, hip + 2, L.trim, 1, FLOOR - 7 - hip); px(18, hip + 2, ramp(L.pant)[2], 1, FLOOR - 7 - hip); }
  } else if (side) {
    const fwd = step ? 4 : 0, far = frame === 1 ? -1 : 1;
    layer(ramp(L.pant)[2], s => s.t(hip - 1, FLOOR - 2, 16, 20, 16 + fwd * far, 19 + fwd * far)); layer(SHOE, s => s.r(14 + fwd * far, FLOOR - 1, 6, 2));
    layer(L.pant, s => s.t(hip - 1, FLOOR - 2, 14, 19, 14 - fwd * far, 18 - fwd * far)); layer(SHOE, s => s.r(12 - fwd * far, FLOOR - 1, 7, 2));
  } else {
    const l = step && frame === 1 ? 2 : 0, r = step && frame === 3 ? 2 : 0;
    layer(L.pant, s => s.r(12, hip - 2, 10, 4).t(hip, FLOOR - 1 - l, 12, 16, 12, 15).t(hip, FLOOR - 1 - r, 17, 21, 18, 21));
    px(16, hip + 1, ramp(L.pant)[4], 2, 3);
    layer(SHOE, s => s.r(11, FLOOR - 1 - l, 5, 2)); layer(SHOE, s => s.r(18, FLOOR - 1 - r, 5, 2));
  }

  // ---- body ----
  if (side) layer(L.main, s => s.t(neck, hip, 14, 20, 13, 20));
  else layer(L.main, s => slim ? s.t(neck, neck + 8, a, z, 13, 20).t(neck + 8, hip, 13, 20, 12, 21) : s.t(neck, hip, a, z, 12, 21));
  if (long) layer(L.main, s => side ? s.t(hip - 3, hip + (kid ? 4 : 9), 13, 20, 11, 22) : s.t(hip - 3, hip + (kid ? 4 : 9), 12, 21, 10, 23));

  const vee = c => layer(c, s => s.rows([[neck, 14, 19], [neck + 1, 15, 18], [neck + 2, 16, 17]]), { edge: false, flat: true });
  if (front) {
    if (saree) {
      layer(L.blouse, s => s.t(neck, neck + 6, a, z, 13, 20)); vee(skin);
      // The pallu, from the left hip up over the shoulder, its border catching the light.
      const n = hip - neck + 1; layer(L.main, s => { for (let i = 0; i <= n; i++) s.r(19 - Math.round(i * .5), neck + i, 3 + Math.round(i * .35), 1); });
      for (let i = 0; i <= n; i++) { px(18 - Math.round(i * .5), neck + i, L.trim, 2, 1); if (i % 3 === 0) px(19 - Math.round(i * .5), neck + i, gold); }
      px(15, neck + 1, gold); px(18, neck + 1, gold); px(16, neck + 2, gold, 2, 1);
    }
    if (L.wear === 'waistcoat') { layer(L.trim, s => s.t(neck, hip + 2, 14, 19, 14, 19)); layer(L.main, s => s.t(neck, hip, a, 14, 12, 15)); layer(L.main, s => s.t(neck, hip, 19, z, 18, 21)); for (let y = neck + 3; y < hip; y += 3) px(17, y, '#8a5430'); px(20, neck + 4, gold, 2, 1); }
    if (L.wear === 'jacket') { layer(L.trim, s => s.t(neck, hip, 14, 19, 14, 19)); vee(skin); layer(L.main, s => s.t(neck, hip + 1, a, 13, 12, 14)); layer(L.main, s => s.t(neck, hip + 1, 20, z, 19, 21)); px(14, neck + 1, mHi, 1, 5); px(19, neck + 1, mSh, 1, 5); px(12, hip - 4, mDeep, 2, 1); px(20, hip - 4, mDeep, 2, 1); }
    if (L.wear === 'sweater') { vee('#f4e8d0'); layer(L.trim, s => s.r(13, neck + 6, 8, 2), { edge: false, flat: true }); for (let x = 13; x < 21; x += 2) px(x, neck + 9, mSh); px(12, hip, mDeep, 10, 1); }
    if (L.wear === 'kurta') {
      vee(skin); px(17, neck + 3, mDeep, 1, 6); for (let y = neck + 3; y < neck + 9; y += 2) px(16, y, gold);
      for (let x = 11; x < 23; x += 2) px(x, hip + (kid ? 3 : 8), gold);
      // Dupatta: down one side, thrown over the other shoulder.
      layer(L.trim, s => s.t(neck, hip + (kid ? 2 : 6), 11, 13, 10, 12)); layer(L.trim, s => s.t(neck, neck + 6, 20, 22, 21, 23)); px(10, hip + (kid ? 1 : 5), gold, 3, 1);
    }
    if (L.wear === 'sherwani') { px(15, neck, L.trim, 4, 1); px(17, neck + 1, mDeep, 1, 9); for (let y = neck + 2; y < neck + 10; y += 2) px(16, y, L.trim); layer(L.trim, s => s.r(11, hip + (kid ? 3 : 8), 12, 1), { edge: false, flat: true }); px(17, hip + 2, mDeep, 1, kid ? 2 : 7); }
    if (L.wear === 'shirt' || L.wear === 'mundu') { vee(skin); px(14, neck, mHi, 2, 1); px(14, neck + 1, mHi); px(19, neck, mHi, 1, 2); px(17, neck + 3, mDeep, 1, hip - neck - 4); for (let y = neck + 4; y < hip - 1; y += 3) px(16, y, '#fff6e2'); px(19, neck + 5, mSh, 3, 1); px(19, neck + 6, mHi, 3, 2); }
    if (L.wear === 'hoodie') { layer(mSh, s => s.t(neck - 1, neck + 2, 12, 21, 14, 19)); layer(mSh, s => s.t(hip - 6, hip - 2, 14, 19, 13, 20)); px(15, neck + 3, L.trim, 1, 4); px(18, neck + 3, L.trim, 1, 3); px(12, hip, mDeep, 10, 1); }
    if (L.wear === 'top') { vee(skin); px(16, neck + 3, gold, 2, 1); layer(L.trim, s => s.r(12, hip - 1, 10, 2), { edge: false, flat: true }); px(14, neck + 6, L.trim, 6, 1); px(14, neck + 8, L.trim, 6, 1); }
    if (L.wear === 'uniform') { px(14, neck, '#ffffff', 2, 2); px(18, neck, '#ffffff', 2, 2); px(16, neck + 1, L.trim, 2, 6); px(16, neck + 7, mDeep, 2, 1); layer(L.pant, s => s.r(12, hip - 1, 10, 2), { edge: false }); px(12, neck, '#8a5430', 1, 7); px(21, neck, '#8a5430', 1, 7); }
  } else if (back) {
    if (saree) { layer(L.blouse, s => s.t(neck, neck + 5, a, z, 13, 20)); for (let i = 0; i <= hip - neck; i++) { px(12 + Math.round(i * .4), neck + i, L.main, 4, 1); px(12 + Math.round(i * .4), neck + i, L.trim); } layer(L.main, s => s.r(12, neck, 4, hip + 6 - neck)); px(12, neck, L.trim, 1, hip + 6 - neck); }
    if (L.wear === 'kurta') layer(L.trim, s => s.r(11, neck, 12, 3).t(neck + 2, hip + 5, 19, 22, 19, 22));
    if (L.wear === 'hoodie') { layer(mSh, s => s.o(17, neck + 2, 5, 4)); }
    if (L.wear === 'uniform') { layer('#6f7fc4', s => s.r(12, neck + 1, 10, 9)); layer('#34407f', s => s.r(14, neck + 5, 6, 3)); }
    if (['waistcoat', 'jacket', 'shirt'].includes(L.wear)) px(17, neck + 3, mSh, 1, hip - neck - 4);
  } else {
    if (saree) { layer(L.blouse, s => s.t(neck, neck + 5, 14, 20, 14, 20)); layer(L.main, s => s.t(neck, hip + 2, 17, 20, 13, 18)); for (let i = 0; i <= hip - neck; i++) px(17 - Math.round(i * .3), neck + i, L.trim); }
    if (L.wear === 'waistcoat' || L.wear === 'jacket') layer(L.trim, s => s.t(neck, hip, 13, 15, 13, 14));
    if (L.wear === 'kurta') layer(L.trim, s => s.t(neck, hip + 5, 14, 17, 14, 17));
    if (L.wear === 'hoodie') layer(mSh, s => s.o(20.5, neck + 1, 3.5, 3.5));
    if (L.wear === 'uniform') layer('#6f7fc4', s => s.r(19, neck + 1, 5, 9));
  }

  // ---- arms ----
  const hand = (x, y) => layer(skin, s => s.o(x, y, 1.9, 1.9)), ny = neck, A = a - 1, B = z + 1, beat = frame % 2;
  const limb = (x0, y0, x1, y1) => layer(sleeve, s => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) s.r(Math.round(x0 + ((x1 - x0) * i) / n) - 1, Math.round(y0 + ((y1 - y0) * i) / n) - 1, 3, 3); });
  const bend = (x0, y0, x1, y1, x2, y2) => { limb(x0, y0, x1, y1); limb(x1, y1, x2, y2); };
  const hang = (right, lift) => { const len = trunk - (lift > 0 ? 2 : 0), x = right ? z : a - 2; const cut = saree || L.wear === 'top' || L.wear === 'mundu' ? Math.round(len * .45) : len - 2;
    if (cut < len - 2) layer(skin, s => s.t(neck + 1, neck + len - 1, x, x + 2, right ? x + 1 : x - 1, right ? x + 3 : x + 1)); layer(sleeve, s => s.t(neck + 1, neck + cut, x, x + 2, right ? x + (cut < len - 2 ? 0 : 1) : x - (cut < len - 2 ? 0 : 1), right ? x + (cut < len - 2 ? 2 : 3) : x + (cut < len - 2 ? 2 : 1)));
    hand(right ? x + 2.5 : x + .5, neck + len); if (saree) px(right ? x + 1 : x - 1, neck + len - 3, gold, 3, 1); };
  const lap = () => { bend(A, ny + 3, A - 1, ny + 9, 14, hip - 1); bend(B, ny + 3, B + 1, ny + 9, 20, hip - 1); hand(15, hip); hand(19.5, hip); };
  if (side) {
    if (pose === 'scold') { limb(16, ny + 3, 10, ny + 3); hand(8.5, ny + 3); layer(skin, s => s.r(7, ny - 2, 2, 4)); }
    else if (sit) { bend(17, ny + 3, 16, ny + 8, 11, hip); hand(10, hip); }
    else { const ax = 16 + swing * 3; layer(ramp(sleeve)[2], s => s.t(ny + 2, hip - 2, 16, 18, ax - 1, ax + 1)); hand(ax, hip); }
  } else if (front) switch (pose) {
    case 'sit': lap(); break;
    case 'listen': hang(false, 0); bend(B, ny + 3, 28, ny + 4, 27, ny - 5); layer(skin, s => s.o(27, ny - 8, 2.4, 3.6)); break;
    case 'think': bend(A, ny + 4, 11, ny + 9, 21, ny + 8); bend(B, ny + 4, 23, ny + 9, 19, ny + 1); hand(18.5, ny - .5); break;
    case 'speak': hang(false, 0); bend(B, ny + 3, 25, ny + 8, 29, ny + 5 - beat * 2); hand(30, ny + 4 - beat * 2); break;
    case 'wave': hang(false, 0); bend(B, ny + 3, 27, ny + 1, 28, ny - 6); hand(28 + beat * 2, ny - 9); break;
    case 'scold': bend(A, ny + 3, 6, ny + 8, 11, hip - 3); hand(12, hip - 3); bend(B, ny + 3, 27, ny + 5, 27 + beat * 2, ny - 3); hand(27 + beat * 2, ny - 5); layer(skin, s => s.r(26 + beat * 2, ny - 11, 2, 5)); break;
    case 'tease': bend(A, ny + 3, 5, ny + 5, 5, ny - 4); hand(5, ny - 6 + beat); bend(B, ny + 3, 28, ny + 5, 29, ny - 4); hand(29, ny - 6 + (1 - beat)); break;
    case 'proud': bend(A, ny + 3, 5, ny + 8, 11, hip - 3); hand(11.5, hip - 2.5); bend(B, ny + 3, 28, ny + 8, 22, hip - 3); hand(22.5, hip - 2.5); break;
    case 'fuss': bend(A, ny + 4, 7, ny + 5, 9, ny - 3); hand(10, ny - 5 + beat); bend(B, ny + 4, 26, ny + 5, 24, ny - 3); hand(24, ny - 5 + beat); break;
    case 'clap': { const gap = beat ? 0 : 3; bend(A, ny + 3, 10, ny + 8, 15 - gap, ny + 5); bend(B, ny + 3, 23, ny + 8, 19 + gap, ny + 5); hand(15.5 - gap, ny + 4); hand(18.5 + gap, ny + 4); break; }
    case 'whistle': hang(false, 0); bend(B, ny + 3, 26, ny + 6, 20, ny - 1); hand(19.5, ny - 2); break;
    case 'love': hang(false, 0); bend(B, ny + 4, 23, ny + 9, 17, ny + 5); hand(16.5, ny + 5); break;
    case 'hug': limb(A, ny + 3, 3, ny + 2 - beat); hand(2.5, ny + 1 - beat); limb(B, ny + 3, 30, ny + 2 - beat); hand(31, ny + 1 - beat); break;
    case 'laugh': hang(false, 0); bend(B, ny + 4, 23, ny + 9, 18, ny + 9); hand(17, ny + 9); break;
    default: hang(false, swing); hang(true, -swing);
  } else { hang(false, swing); hang(true, -swing); }

  // ---- head ----
  const hx = 17 + (pose === 'listen' ? 1 : pose === 'think' || pose === 'fuss' ? -1 : 0), cy = top + 9;
  layer(tones(skin)[2], s => s.r(hx - 2, neck - 3, 4, 4), { edge: false });
  if (side) layer(skin, s => s.o(hx - 1, cy, 7, 8.5).p(hx - 9, cy + 2).p(hx - 9, cy + 3));
  else { if (front && L.style !== 'scarf' && L.style !== 'turban') { layer(skin, s => s.o(hx - 8, cy + 1.5, 1.7, 2.4)); layer(skin, s => s.o(hx + 8, cy + 1.5, 1.7, 2.4)); } layer(skin, s => s.o(hx, cy, 8, 8.5).r(hx - 7, cy, 14, 4)); }
  if (!back) face(P, L, hx, cy, side, pose, frame);
  hair(P, L, hx, cy, top, neck, hip, dir);
  if (!back) glasses(P, L, hx, cy, side);
  if (front && L.bindi) px(hx - 1, cy - 3, '#c22e2e', 2, 2);
  if (side && L.bindi) px(hx - 7, cy - 2, '#c22e2e', 1, 2);
  if (front && slim && L.style !== 'scarf') { px(hx - 9, cy + 4, gold, 1, 2); px(hx + 8, cy + 4, gold, 1, 2); }
  return { hx, cy };
}

// Drawn after the figure is doubled: the finer things a 34-pixel drawing has no room for.
function finer(L, at, front, pose) {
  return ({ g }) => {
    const { width, height } = g.canvas, x0 = at.hx * 2, y0 = at.cy * 2, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    g.save();
    // Only ever paints on the figure, never round it.
    g.globalCompositeOperation = 'source-atop';
    // Lamp light from the upper left, cool shade to the lower right.
    const light = g.createLinearGradient(width * .2, y0 - 24, width * .85, height);
    light.addColorStop(0, 'rgba(255,226,170,.2)'); light.addColorStop(.45, 'rgba(255,226,170,0)'); light.addColorStop(1, 'rgba(44,24,92,.28)');
    g.fillStyle = light; g.fillRect(0, 0, width, height);
    if (front) {
      const shut = ['blink', 'laugh', 'hug', 'love'].includes(pose);
      for (const [i, x] of [x0 - 10, x0 + 6].entries()) {
        // Soft round cheeks.
        g.fillStyle = 'rgba(232,92,104,.2)'; g.beginPath(); g.ellipse(x + (i ? 5 : -1), y0 + 8, 5, 3, 0, 0, 7); g.fill();
        if (shut || (pose === 'tease' && i === 1)) continue;
        // An eye with a white, a round brown iris, a lash line and two points of light.
        box(x - 1, y0 + 2, 6, 3, '#fdf3ea'); box(x, y0 + 1, 4, 1, '#fdf3ea'); box(x, y0 + 1, 4, 4, '#4a2a1c'); box(x + 1, y0, 2, 6, '#4a2a1c'); box(x + 1, y0 + 2, 2, 2, '#140a0c'); box(x, y0 - 1, 4, 1, '#2b1a18'); box(x - 1, y0, 1, 1, '#2b1a18'); box(x + 4, y0, 1, 1, '#2b1a18');
        box(x + (i ? 2 : 0), y0 + 1, 2, 2, '#ffffff'); box(x + (i ? 0 : 3), y0 + 4, 1, 1, '#d9b8a0');
      }
      box(x0 - 2, y0 + 8, 3, 1, 'rgba(120,48,32,.45)'); box(x0 - 1, y0 + 5, 1, 3, 'rgba(255,240,224,.45)');
      if (!['speak', 'laugh', 'whistle', 'scold', 'fuss', 'think', 'tease'].includes(pose) && !L.moustache) box(x0 - 2, y0 + 12, 3, 1, 'rgba(255,255,255,.4)');
    }
    g.restore();
  };
}

function face(P, L, hx, cy, side, pose, frame) {
  const { px, layer } = P, ink = '#2b1a18', lips = L.lips, [, , shade, deep] = tones(L.skin);
  const shut = pose === 'blink' || pose === 'laugh' || pose === 'hug' || pose === 'love', eyes = side ? [hx - 6] : [hx - 5, hx + 3];
  for (const [i, x] of eyes.entries()) {
    if (pose === 'blink') px(x, cy + 2, ink, 2, 1);
    else if (shut || (pose === 'tease' && i === 1)) { px(x - 1, cy + 2, ink); px(x, cy + 1, ink, 2, 1); px(x + 2, cy + 2, ink); }
    else { px(x, cy, ink, 2, 3); px(x + (i ? 1 : 0), cy, '#ffffff'); }
    const by = cy - 2 - (pose === 'fuss' || pose === 'listen' ? 1 : 0);
    if (pose === 'scold') { px(x - 1, by + (i ? 1 : -1), L.brow); px(x, by, L.brow); px(x + 1, by + (i ? -1 : 1), L.brow); } else px(x - (i ? 0 : 1), by, L.brow, 3, 1);
  }
  if (!side) { px(hx - 1, cy + 3, shade, 2, 1); px(hx - 7, cy + 3, '#e8958a', 2, 1); px(hx + 5, cy + 3, '#e8958a', 2, 1); } else px(hx - 4, cy + 3, '#e8958a', 2, 1);
  const beard = L.beard === true ? L.hair : L.beard;
  if (beard) { if (side) layer(beard, s => s.rows([[cy + 4, hx - 1, hx + 1], [cy + 5, hx - 7, hx], [cy + 6, hx - 7, hx - 1], [cy + 7, hx - 6, hx - 2]]), { edge: false }); else layer(beard, s => s.rows([[cy + 1, hx - 8, hx - 8], [cy + 2, hx - 8, hx - 7], [cy + 3, hx - 8, hx - 7], [cy + 4, hx - 7, hx + 6], [cy + 5, hx - 7, hx + 6], [cy + 6, hx - 6, hx + 5], [cy + 7, hx - 5, hx + 4], [cy + 8, hx - 3, hx + 2], [cy + 1, hx + 7, hx + 7], [cy + 2, hx + 6, hx + 7], [cy + 3, hx + 6, hx + 7]]), { edge: false }); }
  const mx = side ? hx - 7 : hx - 2, my = cy + 5, w = side ? 3 : 4, open = (pose === 'speak' && frame % 2 === 0) || pose === 'laugh' || pose === 'fuss' || (pose === 'scold' && frame % 2 === 0);
  if (pose === 'tease') { px(mx, my, ink, w, 1); px(mx + 1, my + 1, '#e8667a', 2, 2); }
  else if (pose === 'whistle') px(mx + 1, my, ink, 2, 2);
  else if (open) { px(mx, my, ink, w, 2); px(mx + 1, my + 2, ink, w - 2, 1); px(mx + 1, my + 1, '#d96a72', w - 2, 1); if (pose === 'laugh') px(mx, my, '#fff6ee', w, 1); }
  else if (pose === 'think' || pose === 'scold') px(mx + 1, my + 1, deep, 2, 1);
  else { px(mx, my, lips); px(mx + 1, my + 1, lips, w - 2, 1); px(mx + w - 1, my, lips); }
  if (L.moustache) layer(L.moustache, s => side ? s.r(hx - 8, cy + 4, 4, 1).p(hx - 5, cy + 5) : s.rows([[cy + 4, hx - 4, hx + 3], [cy + 5, hx - 5, hx - 4], [cy + 5, hx + 3, hx + 4]]), { edge: false });
}

function hair(P, L, hx, cy, top, neck, hip, dir) {
  const { layer, px } = P, side = dir === 'left', back = dir === 'up', front = !side && !back, H0 = L.hair, [hi, , sh, deep] = ramp(H0);
  const shine = (x, y, w) => { px(x, y, hi, w, 1); px(x - 1, y + 1, hi, 2, 1); };
  // The cap of hair every style starts from; `fringe` moves the hairline.
  const cap = (s, fringe = 0) => { if (back) s.o(hx, cy - 1, 9, 9.5).r(hx - 8, cy, 16, 4); else if (side) s.o(hx, cy - 1.5, 8.5, 9).cut(hx - 10, cy - 3 + fringe, 11, 16).o(hx + 3.5, cy + 1, 4.8, 6); else s.o(hx, cy - 1.5, 9, 9).cut(hx - 7, cy - 4 + fringe, 14, 14).r(hx - 9, cy - 2, 2, 4).r(hx + 7, cy - 2, 2, 4); };
  const parted = s => { cap(s); if (front) s.cut(hx - 1, cy - 7, 2, 4).cut(hx - 3, cy - 5, 6, 2); };
  const braid = (x0, y0, len, drift) => { for (let i = 0; i < len; i += 4) { const x = x0 + Math.round((i * drift) / len); layer(H0, s => s.o(x, y0 + i + 2, 2.4, 2.6)); px(x - 1, y0 + i + 1, hi, 1, 1); } layer('#f0961e', s => s.r(x0 + drift - 1, y0 + len + 1, 3, 2)); layer(H0, s => s.r(x0 + drift - 1, y0 + len + 3, 2, 3)); };
  switch (L.style) {
    case 'bun': layer(H0, parted); if (back) { layer(H0, s => s.o(hx, cy - 1, 5, 4.5)); px(hx - 2, cy - 3, hi, 3, 1); } else if (side) { layer(H0, s => s.o(hx + 8.5, cy, 3.6, 3.8)); px(hx + 7, cy - 2, hi, 2, 1); } else { layer(H0, s => s.o(hx, top - 1, 4.2, 3.2)); px(hx - 2, top - 3, hi, 3, 1); px(hx - 1, cy - 8, tones(L.skin)[2], 2, 2); shine(hx - 6, cy - 6, 3); } break;
    case 'thin': layer(H0, s => { if (back) s.o(hx, cy, 9, 8.5).r(hx - 8, cy, 16, 4); else if (side) s.o(hx + 2.5, cy, 6, 7).cut(hx - 10, cy - 4, 11, 16); else s.r(hx - 9, cy - 5, 2, 8).r(hx + 7, cy - 5, 2, 8).o(hx - 6, cy - 6, 3, 2.4).o(hx + 6, cy - 6, 3, 2.4); }); if (!back) layer(L.skin, s => s.o(hx - (side ? 2 : 0), cy - 6.5, 5, 3), { edge: false }); px(hx - 3, cy - 8, tones(L.skin)[0], 3, 1); break;
    case 'plait': { layer(H0, parted); if (!back) shine(hx - 5, cy - 8, 3); if (L.sindoor && front) px(hx - 1, cy - 10, '#d9262c', 2, 4); const bloom = (x, y) => { layer('#f7a01e', s => s.o(x, y, 2, 1.9)); px(x, y - 1, '#ffd45a'); };
      if (back) { braid(hx, cy + 5, 20, 0); for (const x of [-4, 0, 4]) bloom(hx + x, cy + 3); } else if (side) { braid(hx + 6, cy + 5, 16, 1); bloom(hx + 6, cy + 1); bloom(hx + 7, cy + 4); } else { braid(hx - 8, cy + 7, L.size > 12 ? 8 : 16, 0); if (L.size > 12) braid(hx + 8, cy + 7, 8, 0); bloom(hx - 8, cy - 4); bloom(hx - 7, cy - 7); } break; }
    case 'crop': layer(H0, s => { cap(s, -1); if (front) s.rows([[cy - 5, hx - 7, hx - 2], [cy - 4, hx - 7, hx - 5]]); if (!back) s.o(hx - 2, cy - 9, 5, 2.4); }); shine(hx - 4, cy - 9, 4); break;
    case 'quiff': layer(sh, s => cap(s, -1)); layer(H0, s => back ? s.o(hx, cy - 6, 8, 5) : side ? s.o(hx - 2, cy - 8, 7, 4) : s.t(cy - 13, cy - 6, hx - 4, hx + 6, hx - 7, hx + 7)); shine(hx - 2, cy - 11, 5); break;
    case 'pony': { const tie = L.trim; layer(H0, s => { cap(s, back ? 0 : -1); if (front) s.rows([[cy - 5, hx - 7, hx + 1], [cy - 4, hx - 7, hx - 2], [cy - 3, hx - 7, hx - 6]]); }); if (back) { layer(H0, s => s.t(cy - 1, neck + 10, hx - 3, hx + 3, hx - 2, hx + 1)); layer(tie, s => s.r(hx - 2, cy - 3, 5, 2)); } else if (side) { layer(H0, s => s.o(hx + 9, cy + 1, 3, 5).t(cy + 4, neck + 6, hx + 7, hx + 11, hx + 9, hx + 10)); layer(tie, s => s.r(hx + 6, cy - 3, 2, 4)); } else { layer(H0, s => s.o(hx + 9.5, cy + 2, 2.6, 6).t(cy + 6, neck + 5, hx + 8, hx + 11, hx + 9, hx + 10)); layer(tie, s => s.o(hx + 8.5, cy - 4, 2, 2)); } shine(hx - 5, cy - 8, 4); break; }
    case 'messy': layer(H0, s => { cap(s, -1); s.rows([[top - 3, hx - 5, hx - 4], [top - 2, hx - 6, hx - 2], [top - 3, hx + 2, hx + 3], [top - 2, hx, hx + 4], [top - 1, hx - 7, hx + 6]]); if (front) s.rows([[cy - 5, hx - 6, hx - 3], [cy - 4, hx - 5, hx - 4], [cy - 5, hx, hx + 4], [cy - 4, hx + 1, hx + 3], [cy - 3, hx + 2, hx + 2]]).r(hx - 10, cy - 5, 2, 2).r(hx + 8, cy - 7, 2, 2); }); shine(hx - 4, cy - 9, 3); shine(hx + 2, cy - 8, 2); break;
    case 'long': if (back) { layer(H0, s => { cap(s); s.t(cy + 2, neck + 10, hx - 9, hx + 8, hx - 9, hx + 8); }); for (const x of [-5, 1, 5]) px(hx + x, cy + 2, sh, 1, 14); shine(hx - 5, cy - 6, 4); } else if (side) { layer(H0, s => { cap(s, -1); s.t(cy, neck + 6, hx + 1, hx + 8, hx + 2, hx + 7); }); shine(hx - 3, cy - 8, 4); } else { layer(H0, s => { cap(s, -1); s.rows([[cy - 5, hx - 2, hx + 7], [cy - 4, hx + 2, hx + 7], [cy - 3, hx + 5, hx + 7]]).t(cy, neck + 7, hx - 10, hx - 8, hx - 9, hx - 7).t(cy, neck + 7, hx + 7, hx + 9, hx + 6, hx + 8); }); shine(hx - 5, cy - 8, 5); px(hx - 9, cy + 2, hi, 1, 7); } break;
    case 'curly': layer(H0, s => { cap(s, 0); for (const [x, y] of [[-8, -4], [-6, -8], [-1, -10], [4, -9], [8, -5], [-9, 1], [9, 1]]) s.o(hx + x, cy + y, 3, 3); if (back) s.o(hx, cy + 3, 10, 8); }); for (const [x, y] of [[-7, -5], [-2, -10], [4, -8], [-9, 1], [8, -3]]) px(hx + x, cy + y, hi, 2, 1); for (const [x, y] of [[-4, -7], [1, -8], [6, -5]]) px(hx + x, cy + y, deep, 2, 1); break;
    case 'bob': layer(H0, s => { cap(s, -1); if (front) s.rows([[cy - 5, hx - 7, hx + 6], [cy - 4, hx - 7, hx + 3]]).t(cy - 2, cy + 6, hx - 10, hx - 8, hx - 9, hx - 7).t(cy - 2, cy + 6, hx + 7, hx + 9, hx + 6, hx + 8); else if (side) s.t(cy - 2, cy + 6, hx, hx + 8, hx, hx + 7); else s.r(hx - 9, cy, 18, 7); }); shine(hx - 5, cy - 8, 5); break;
    case 'scarf': layer(H0, s => { if (back) s.o(hx, cy, 10, 10.5).t(cy + 6, neck + 6, hx - 8, hx + 7, hx - 7, hx + 6); else if (side) s.o(hx + 1, cy - .5, 9, 10).cut(hx - 10, cy - 5, 9, 12).t(cy + 7, neck + 5, hx - 5, hx + 6, hx - 4, hx + 5); else { s.o(hx, cy - .5, 10, 10.5).t(cy + 6, neck + 6, hx - 8, hx + 7, hx - 6, hx + 5); for (let y = -6; y <= 7; y++) { const w = Math.round(6.4 * Math.sqrt(Math.max(0, 1 - (y / 7.6) ** 2))); s.cut(hx - w, cy + y, w * 2, 1); } } }); if (front) { px(hx - 4, neck + 1, sh, 8, 1); px(hx - 2, neck + 3, sh, 6, 1); px(hx - 6, cy - 8, hi, 4, 1); } break;
    case 'turban': layer(H0, s => { if (side) s.o(hx, cy - 6, 9.5, 6.5).r(hx - 7, cy - 5, 16, 4); else s.o(hx, cy - 6, 10, 6.5).r(hx - 9, cy - 5, 18, back ? 7 : 3); if (front) s.cut(hx - 6, cy - 3, 12, 2).cut(hx - 1, cy - 4, 2, 2); }); for (let i = 0; i < 4; i++) { px(hx - 8 + i * 2, cy - 6 - i, deep, 5, 1); px(hx + 2 - i, cy - 9 + i, sh, 5, 1); } px(hx - 4, cy - 11, hi, 5, 1); break;
    case 'bald': px(hx - 3, cy - 7, tones(L.skin)[0], 4, 1); px(hx - 4, cy - 6, tones(L.skin)[0], 2, 1); break;
    case 'bowl': layer(H0, s => { if (back) s.o(hx, cy - 1, 9, 9.5).r(hx - 8, cy, 16, 3); else if (side) s.o(hx, cy - 1.5, 9, 9).cut(hx - 11, cy - 2, 11, 14).r(hx + 1, cy - 2, 7, 6); else s.o(hx, cy - 2, 9.5, 9).cut(hx - 7, cy - 3, 14, 14).cut(hx - 10, cy + 2, 20, 10); }); shine(hx - 5, cy - 8, 5); break;
  }
}

function glasses(P, L, hx, cy, side) {
  const { px } = P;
  if (L.glasses) { const rim = L.glasses === 'half' ? '#a8741c' : '#4a3a4c', ring = x => { if (L.glasses === 'square') { px(x - 1, cy - 1, rim, 4, 1); px(x - 1, cy + 3, rim, 4, 1); px(x - 2, cy, rim, 1, 3); px(x + 3, cy, rim, 1, 3); } else { px(x - 2, cy + 1, rim, 1, 2); px(x + 3, cy + 1, rim, 1, 2); px(x - 1, cy + 3, rim, 4, 1); } }; if (side) { ring(hx - 6); px(hx - 2, cy + 1, rim, 5, 1); } else { ring(hx - 5); ring(hx + 3); px(hx - 1, cy + 1, rim, 2, 1); } }
  if (L.shades) { const y = cy - 8; for (const x of side ? [hx - 6] : [hx - 6, hx + 1]) { px(x, y, '#2b2030', 5, 3); px(x + 1, y, '#8d86b4', 2, 1); } if (!side) px(hx - 1, y, '#d9a02e', 2, 1); }
}

const cache = new Map();
export const DIRS = ['down', 'up', 'left', 'right'];
// pose: stand | blink | sit | listen | think | speak | wave | scold | tease | proud | fuss | laugh | love | clap | whistle | hug
export function person(id, dir = 'down', frame = 0, pose = 'stand') {
  const key = `${id}|${dir}|${frame}|${pose}`;
  let hit = cache.get(key);
  if (hit) return hit;
  if (dir === 'right') hit = flip(person(id, 'left', frame, pose));
  else { hit = canvas(W, H); const at = paint(hit.getContext('2d', { willReadFrequently: true }), id, dir, frame, pose); outline(hit); hit.detail = finer(LOOK[id], at, dir === 'down', pose); }
  cache.set(key, hit);
  return hit;
}
// The same person at twice the size with the finer details, for wherever they are seen close.
export function closeUp(id, frame = 0, pose = 'stand') {
  const key = `close|${id}|${frame}|${pose}`;
  if (!cache.has(key)) cache.set(key, remaster(person(id, 'down', frame, pose), false));
  return cache.get(key);
}
// How tall someone is on screen, in sprite pixels, for tags and arrows.
export const tallness = (id, pose = 'stand') => { const size = LOOK[id]?.size ?? 0, trunk = size > 12 ? 11 : 16; return pose === 'sit' ? 32 + trunk : H - 2 - size; };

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
  g.drawImage(closeUp(id), 8, size * 2 + 3, 52, 52, 3, 3, 74, 74);
  box(0, 77, 80, 3, '#5e3720');
  cache.set(key, out);
  return out;
}
