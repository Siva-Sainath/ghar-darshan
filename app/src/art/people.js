// The family, 34x50 (a 32x48 figure and its ink edge). Built from layers; each gets its own light,
// shade and soft coloured edge, and only the outside of the whole figure is inked.
import { canvas, outline, flip } from './draw.js';
import { ramp, skinRamp } from './ramp.js';
import { C } from './palette.js';

const W = 34, H = 50;

const SKINS = ['#d99a72', '#e3a87c', '#efbd92', '#dd9e70', '#eab488', '#cd8f66', '#f1c29c', '#e2a578', '#b97a52', '#c48a60'];
const tones = colour => (SKINS.includes(colour) ? skinRamp(colour) : ramp(colour));

export const LOOK = {
  dadi: { skin: '#d99a72', hair: '#e9e5e2', short: true, style: 'bun', brow: '#a59e9a', glasses: 'half', wear: 'saree', main: '#f3e3c2', trim: '#c4623a', blouse: '#97432a', lips: '#b3584a' },
  yash: { skin: '#e3a87c', hair: '#a39ea6', style: 'thin', brow: '#77717c', glasses: 'square', moustache: '#c4bfc4', wear: 'waistcoat', main: '#34407f', trim: '#f0e0bc', pant: '#e6d3a8', lips: '#a85f4c' },
  nandini: { skin: '#efbd92', hair: '#34201f', style: 'plait', brow: '#3a2422', bindi: true, sindoor: true, wear: 'saree', main: '#b8315f', trim: '#e0aa35', blouse: '#862145', lips: '#c4475a' },
  rahul: { skin: '#dd9e70', hair: '#3a2723', style: 'crop', brow: '#2b1b18', beard: true, wear: 'sweater', main: '#37467f', trim: '#7d8cc9', pant: '#6a4530', lips: '#a85a4a' },
  anjali: { skin: '#eab488', hair: '#2f1c22', style: 'pony', brow: '#35211f', bindi: true, wear: 'kurta', main: '#f09a22', trim: '#4f7d3a', pant: '#33592b', lips: '#c4525a' },
  rohan: { skin: '#cd8f66', hair: '#33221f', style: 'messy', brow: '#2b1b18', wear: 'hoodie', main: '#cc3d34', trim: '#f4e8d0', pant: '#6f7d88', lips: '#9c5244' },
  poo: { skin: '#f1c29c', hair: '#6a3320', style: 'long', brow: '#5a2c1c', shades: true, wear: 'top', main: '#ee7aa6', trim: '#f8edd2', pant: '#6475bd', lips: '#d0506a' },
  krish: { skin: '#e2a578', hair: '#33221f', short: true, style: 'bowl', brow: '#2b1b18', wear: 'uniform', main: '#e9eef0', trim: '#cc3d34', pant: '#2c3566', lips: '#b4604e' },
  // The Sarafs of Mumbai
  ila: { skin: '#f1c29c', hair: '#6b5f66', style: 'bun', brow: '#4a3d44', bindi: true, wear: 'saree', main: '#8fb8b4', trim: '#e9e2d2', blouse: '#3f6f78', lips: '#b8465a' },
  harish: { skin: '#e3a87c', hair: '#b9b3b6', style: 'thin', brow: '#7d767c', glasses: 'half', wear: 'sweater', main: '#8a3f3a', trim: '#e8c98f', pant: '#5a5560', lips: '#a85f4c' },
  kabir: { skin: '#dd9e70', hair: '#2b1b18', style: 'crop', brow: '#2b1b18', glasses: 'square', wear: 'waistcoat', main: '#4a5568', trim: '#dfe8ee', pant: '#3a3f4e', lips: '#a85a4a' },
  pinky: { skin: '#eab488', hair: '#3a2020', style: 'long', brow: '#35211f', bindi: true, wear: 'kurta', main: '#e8517a', trim: '#f0c25a', pant: '#7a3f8a', lips: '#d0506a' },
  ronak: { skin: '#e2a578', hair: '#33221f', style: 'messy', brow: '#2b1b18', wear: 'top', main: '#6f5a9a', trim: '#f4e8d0', pant: '#3b3444', lips: '#a85a4a' },
  // The Menons of Kochi
  ammamma: { skin: '#b97a52', hair: '#e9e5e2', short: true, style: 'bun', brow: '#a59e9a', wear: 'saree', main: '#fbf4e2', trim: '#d9a02e', blouse: '#fbf4e2', lips: '#9a4a40' },
  raghavan: { skin: '#b97a52', hair: '#8f8a90', style: 'thin', brow: '#5f5a60', moustache: '#8f8a90', glasses: 'square', wear: 'hoodie', main: '#5f8fb0', trim: '#f4e8d0', pant: '#fbf4e2', lips: '#8f4a3c' },
  leela: { skin: '#c48a60', hair: '#2f1d1a', style: 'plait', brow: '#2b1b18', bindi: true, wear: 'saree', main: '#2e7a54', trim: '#e8b23a', blouse: '#a72f3c', lips: '#a8463c' },
  arjun: { skin: '#b97a52', hair: '#241614', style: 'crop', brow: '#241614', beard: true, wear: 'waistcoat', main: '#2f6f78', trim: '#f4ead6', pant: '#4a4038', lips: '#8f4a3c' },
  unni: { skin: '#b97a52', hair: '#241614', style: 'messy', brow: '#241614', wear: 'hoodie', main: '#f0a02e', trim: '#3b2418', pant: '#4a5a7a', lips: '#8f4a3c' },
  // The Agarwals of Jaipur
  babuji: { skin: '#dd9e70', hair: '#efeae6', style: 'thin', brow: '#cfc9c4', moustache: '#f4f0ec', wear: 'waistcoat', main: '#7a4a2c', trim: '#fbf4e2', pant: '#f0e6d0', lips: '#a85f4c' },
  maaji: { skin: '#e3a87c', hair: '#d8d2d0', short: true, style: 'bun', brow: '#9a9390', bindi: true, glasses: 'half', wear: 'saree', main: '#e8743b', trim: '#ffd45a', blouse: '#a32c26', lips: '#b3584a' },
  vinod: { skin: '#dd9e70', hair: '#2f1d1a', style: 'crop', brow: '#2b1b18', moustache: '#2f1d1a', wear: 'sweater', main: '#4f7d3a', trim: '#e8c98f', pant: '#6a4530', lips: '#a85a4a' },
  sunita: { skin: '#efbd92', hair: '#34201f', style: 'plait', brow: '#3a2422', bindi: true, sindoor: true, wear: 'saree', main: '#3e62a8', trim: '#f0c25a', blouse: '#26407a', lips: '#c4475a' },
  meenu: { skin: '#eab488', hair: '#2f1c22', style: 'pony', brow: '#35211f', wear: 'top', main: '#58b08a', trim: '#fdf6e4', pant: '#3f4a7a', lips: '#c4525a' },
  golu: { skin: '#e3a87c', hair: '#2b1b18', short: true, style: 'bowl', brow: '#2b1b18', wear: 'hoodie', main: '#ffc22e', trim: '#c4382e', pant: '#3e62a8', lips: '#b4604e' },
};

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
function paint(g, id, dir, frame, pose) {
  const L = LOOK[id], P = painter(g), { layer, px } = P;
  const side = dir === 'left', back = dir === 'up', front = dir === 'down';
  const sit = pose === 'sit';
  const step = frame % 2 === 1 && !sit && !['speak', 'wave', 'scold', 'clap', 'hug', 'fuss', 'tease'].includes(pose);
  const swing = !step ? 0 : frame === 1 ? 1 : -1;
  const dy = (L.short ? 5 : 0) + (step ? 1 : 0) + (sit ? 5 : 0);
  const tilt = pose === 'listen' ? 1 : pose === 'think' || pose === 'fuss' ? -1 : 0;
  const top = 3 + dy;                       // top of the skull
  const neck = top + 20, hip = neck + (L.short ? 10 : 12);
  const floorY = 47;
  const skin = L.skin, saree = L.wear === 'saree';
  const sleeve = L.wear === 'waistcoat' ? L.trim : saree ? L.blouse : L.main;
  const SHOE = '#5a3526';

  // Hair that falls behind the body.
  if (L.style === 'long' && !back) {
    if (side) layer(L.hair, s => s.t(top + 8, neck + 11, 16, 27, 19, 26));
    else layer(L.hair, s => s.t(top + 8, neck + 10, 5, 28, 6, 27));
  }

  // Legs and feet.
  if (saree) {
    const lift = step && frame === 1 ? -1 : 0, lift2 = step && frame === 3 ? -1 : 0;
    layer(SHOE, s => s.r(11, floorY - 2 + lift, 5, 3).r(18, floorY - 2 + lift2, 5, 3));
    if (side) layer(L.main, s => s.t(hip - 2, floorY - 2, 11, 22, 9, 23));
    else layer(L.main, s => s.t(hip - 2, floorY - 2, 10, 23, 8, 25));
    layer(L.trim, s => s.r(side ? 9 : 8, floorY - 4, side ? 15 : 18, 2), { edge: false });
    for (let x = 11; x < (side ? 23 : 25); x += 3) px(x, floorY - 3, '#f7d470');
    // Pleats.
    for (const x of front ? [14, 17, 20] : side ? [14] : []) px(x, hip + 2, ramp(L.main)[2], 1, floorY - 6 - hip);
  } else if (sit) {
    // Cross-legged: knees out to the sides, feet tucked in front.
    if (side) { layer(L.pant, s => s.t(hip - 2, floorY - 3, 12, 22, 7, 23)); layer(SHOE, s => s.o(8, floorY - 2, 4, 2.6)); }
    else {
      layer(L.pant, s => s.r(10, hip - 2, 14, 6).o(8, floorY - 5, 5.5, 4).o(26, floorY - 5, 5.5, 4).r(8, floorY - 7, 18, 6));
      layer(skin, s => s.o(13.5, floorY - 2, 3.5, 2.2));
      layer(skin, s => s.o(20.5, floorY - 2, 3.5, 2.2));
    }
  } else if (side) {
    const fwd = step ? 4 : 0, far = frame === 1 ? -1 : 1;
    layer(ramp(L.pant)[2], s => s.t(hip - 2, floorY - 2, 15, 20, 15 + fwd * far, 19 + fwd * far));
    layer(SHOE, s => s.r(13 + fwd * far, floorY - 2, 7, 3));
    layer(L.pant, s => s.t(hip - 2, floorY - 2, 13, 19, 13 - fwd * far, 18 - fwd * far));
    layer(SHOE, s => s.r(11 - fwd * far, floorY - 2, 7, 3).p(10 - fwd * far, floorY));
  } else {
    const l = step && frame === 1 ? 2 : 0, r = step && frame === 3 ? 2 : 0;
    layer(L.pant, s => s.r(10, hip - 2, 14, 4).t(hip, floorY - 2 - l, 10, 16, 11, 15).t(hip, floorY - 2 - r, 17, 23, 18, 22));
    px(16, hip + 1, ramp(L.pant)[4], 2, 4);
    layer(SHOE, s => s.o(12.5, floorY - 1 - l, 4, 2.2));
    layer(SHOE, s => s.o(21.5, floorY - 1 - r, 4, 2.2));
  }

  // Torso.
  if (side) layer(L.main, s => s.t(neck, hip, 13, 21, 12, 22));
  else layer(L.main, s => s.t(neck, hip, 10, 23, 11, 22).p(9, neck + 2).p(24, neck + 2));

  // Clothes.
  if (front) {
    if (saree) {
      // Blouse above, the pallu drawn across with its border.
      layer(L.blouse, s => s.t(neck, neck + 5, 10, 23, 11, 22));
      layer(L.main, s => { for (let i = 0; i <= hip - neck; i++) s.r(20 - Math.round(i * .75), neck + i, 4 + Math.round(i * .5), 1); });
      for (let i = 0; i <= hip - neck; i++) { px(20 - Math.round(i * .75), neck + i, L.trim, 2, 1); if (i % 3 === 0) px(21 - Math.round(i * .75), neck + i, '#f7d470'); }
    }
    if (L.wear === 'waistcoat') {
      layer(L.trim, s => s.t(neck, hip + 4, 13, 20, 14, 19));
      layer(L.main, s => s.t(neck, hip, 10, 13, 11, 15));
      layer(L.main, s => s.t(neck, hip, 20, 23, 18, 22));
      for (let y = neck + 3; y < hip; y += 3) px(16, y, '#d9a02e', 2, 1);
      px(20, neck + 4, '#f7d470', 2, 2);
    }
    if (L.wear === 'sweater') {
      layer(L.trim, s => s.r(12, neck + 6, 10, 2), { edge: false, flat: true });
      layer('#f4e8d0', s => s.rows([[neck, 13, 20], [neck + 1, 14, 19], [neck + 2, 15, 18]]));
      px(14, neck + 9, ramp(L.main)[2], 1, 2); px(19, neck + 9, ramp(L.main)[2], 1, 2); px(12, hip - 1, ramp(L.main)[3], 10, 1);
    }
    if (L.wear === 'kurta') {
      layer(L.main, s => s.t(hip - 2, hip + 5, 10, 23, 8, 25));
      px(16, neck + 1, ramp(L.main)[3], 1, 7); px(17, neck + 1, ramp(L.main)[0], 1, 7);
      for (let y = neck + 2; y < neck + 8; y += 2) px(16, y, '#f7d470', 2, 1);
      for (let x = 10; x < 25; x += 3) px(x, hip + 3, '#f7d470');
      // Dupatta over both shoulders.
      layer(L.trim, s => s.t(neck, hip + 3, 8, 12, 9, 12));
      layer(L.trim, s => s.t(neck, hip - 2, 21, 25, 21, 24));
      layer(L.trim, s => s.r(12, neck, 9, 2), { edge: false });
      px(10, hip + 2, '#f7d470', 2, 1); px(22, hip - 3, '#f7d470', 2, 1);
    }
    if (L.wear === 'hoodie') {
      layer(ramp(L.main)[2], s => s.t(neck - 1, neck + 2, 10, 23, 13, 20));
      layer(ramp(L.main)[2], s => s.t(neck + 6, hip - 2, 13, 20, 11, 22));
      px(14, neck + 3, L.trim, 1, 5); px(19, neck + 3, L.trim, 1, 4); px(14, neck + 8, '#d9a02e'); px(19, neck + 7, '#d9a02e');
      px(12, hip - 1, ramp(L.main)[3], 10, 1);
    }
    if (L.wear === 'top') {
      layer(skin, s => s.rows([[neck, 13, 20], [neck + 1, 14, 19], [neck + 2, 15, 18]]));
      px(16, neck + 3, '#f7d470', 2, 2);
      layer(L.trim, s => s.r(11, hip - 2, 12, 2), { edge: false });
      for (let x = 12; x < 22; x += 4) px(x, neck + 6, ramp(L.main)[0], 2, 2);
    }
    if (L.wear === 'uniform') {
      layer('#fdfdfb', s => s.rows([[neck, 13, 15], [neck + 1, 14, 16], [neck, 18, 20], [neck + 1, 17, 19]]));
      layer(L.trim, s => s.r(16, neck + 1, 2, 2).t(neck + 3, neck + 7, 16, 17, 15, 18).p(16, neck + 8));
      layer(L.pant, s => s.r(11, hip - 1, 12, 3));
      px(15, hip - 1, '#d9a02e', 3, 1);
      for (const x of [11, 21]) layer('#8a5430', s => s.r(x, neck, 2, 8), { edge: false });
    }
  } else if (back) {
    if (saree) { layer(L.blouse, s => s.t(neck, neck + 4, 10, 23, 11, 22)); layer(L.main, s => { for (let i = 0; i <= hip - neck; i++) s.r(10 + Math.round(i * .7), neck + i, 6, 1); }); for (let i = 0; i <= hip - neck; i++) px(10 + Math.round(i * .7), neck + i, L.trim, 2, 1); }
    if (L.wear === 'kurta') { layer(L.main, s => s.t(hip - 2, hip + 5, 10, 23, 8, 25)); layer(L.trim, s => s.r(9, neck, 16, 4).t(neck + 3, hip + 4, 19, 23, 19, 23)); }
    if (L.wear === 'hoodie') { layer(ramp(L.main)[2], s => s.o(17, neck + 3, 7, 6)); layer(L.main, s => s.o(17, neck + 1, 5, 3)); }
    if (L.wear === 'uniform') { layer('#6f7fc4', s => s.r(11, neck + 1, 12, 10).p(10, neck + 3).p(23, neck + 3)); layer('#34407f', s => s.r(13, neck + 6, 8, 4)); px(16, neck + 4, '#f7d470', 2, 2); }
    if (L.wear === 'waistcoat') px(16, neck + 3, ramp(L.main)[3], 1, 7);
    if (L.wear === 'sweater') { px(12, hip - 1, ramp(L.main)[3], 10, 1); layer(L.trim, s => s.r(12, neck + 6, 10, 2), { edge: false, flat: true }); }
  } else {
    if (saree) { layer(L.blouse, s => s.t(neck, neck + 5, 13, 21, 13, 21)); layer(L.main, s => s.t(neck, hip, 18, 21, 12, 18)); for (let i = 0; i <= hip - neck; i++) px(18 - Math.round(i * .5), neck + i, L.trim, 2, 1); }
    if (L.wear === 'waistcoat') layer(L.trim, s => s.t(neck, hip + 4, 12, 15, 11, 15));
    if (L.wear === 'kurta') { layer(L.main, s => s.t(hip - 2, hip + 5, 12, 22, 10, 24)); layer(L.trim, s => s.t(neck, hip + 3, 13, 17, 14, 18)); }
    if (L.wear === 'hoodie') layer(ramp(L.main)[2], s => s.o(21, neck + 1, 4.5, 4.5));
    if (L.wear === 'uniform') { layer('#6f7fc4', s => s.r(20, neck + 1, 6, 10)); layer(L.trim, s => s.r(13, neck + 1, 2, 7), { edge: false }); layer(L.pant, s => s.r(12, hip - 1, 11, 3)); }
  }

  // Arms. A gesture replaces the hanging arm.
  const hand = (x, y) => layer(skin, s => s.o(x, y, 2.4, 2.4));
  const hang = (right, lift) => {
    const len = hip - neck - 4 - (lift > 0 ? 2 : 0);
    layer(sleeve, s => s.t(neck + 1, neck + len, right ? 22 : 8, right ? 25 : 11, right ? 23 : 7, right ? 26 : 10).p(right ? 22 : 11, neck));
    hand(right ? 25 : 9, neck + len + 2);
  };
  const ny = neck;
  const limb = (x0, y0, x1, y1) => layer(sleeve, s => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) s.r(Math.round(x0 + ((x1 - x0) * i) / n) - 1, Math.round(y0 + ((y1 - y0) * i) / n) - 1, 4, 4); });
  const bend = (x0, y0, x1, y1, x2, y2) => { limb(x0, y0, x1, y1); limb(x1, y1, x2, y2); };
  const beat = frame % 2;
  if (side) {
    if (pose === 'scold') { limb(16, ny + 3, 9, ny + 2); hand(8, ny + 2); layer(skin, s => s.r(6, ny - 4, 3, 5)); }
    else {
      const ax = 15 + swing * 3;
      layer(ramp(sleeve)[2], s => s.t(ny + 2, hip - 3, 15, 19, ax - 1, ax + 3));
      hand(ax + 1.5, hip - 1);
    }
  } else if (front) {
    switch (pose) {
      // Listening: elbow right out, a big open hand behind the ear.
      case 'listen': hang(false, 0); bend(24, ny + 3, 29, ny + 4, 29, ny - 6); layer(skin, s => s.o(29.5, ny - 9, 3.2, 4.8)); px(29, ny - 11, tones(skin)[2], 1, 4); break;
      // Thinking: fist under the chin, the other arm folded across.
      case 'think': bend(9, ny + 4, 10, ny + 9, 21, ny + 8); bend(24, ny + 4, 23, ny + 9, 19, ny + 2); hand(18.5, ny); break;
      case 'speak': hang(false, 0); bend(24, ny + 3, 26, ny + 8, 30, ny + 5 - beat * 2); hand(30.5, ny + 4 - beat * 2); break;
      case 'wave': hang(false, 0); bend(24, ny + 3, 28, ny + 1, 28, ny - 6); hand(28 + beat * 2, ny - 9); break;
      // Scolding: one hand on the hip, a finger wagging high.
      case 'scold': bend(9, ny + 3, 5, ny + 8, 10, ny + 11); hand(11, ny + 11); bend(24, ny + 3, 28, ny + 5, 27 + beat * 2, ny - 3); hand(27 + beat * 3, ny - 5); layer(skin, s => s.r(26 + beat * 3, ny - 12, 3, 6)); break;
      // Teasing: a hand by the ear, waggling.
      case 'tease': bend(9, ny + 3, 4, ny + 5, 3, ny - 3); hand(3, ny - 5 + beat); bend(24, ny + 3, 29, ny + 5, 30, ny - 3); hand(30, ny - 5 + (1 - beat)); break;
      case 'proud': bend(9, ny + 3, 4, ny + 8, 10, ny + 11); hand(10.5, ny + 11.5); bend(23, ny + 3, 28, ny + 8, 22, ny + 11); hand(22.5, ny + 11.5); break;
      // Fussing: both hands to the cheeks.
      case 'fuss': bend(9, ny + 4, 6, ny + 6, 8, ny - 4); hand(8.5, ny - 6 + beat); bend(23, ny + 4, 26, ny + 6, 25, ny - 4); hand(25.5, ny - 6 + beat); break;
      case 'clap': { const gap = beat ? 0 : 3; bend(9, ny + 3, 10, ny + 8, 15 - gap, ny + 5); bend(23, ny + 3, 22, ny + 8, 18 + gap, ny + 5); hand(15 - gap, ny + 4); hand(19 + gap, ny + 4); break; }
      case 'whistle': hang(false, 0); bend(24, ny + 3, 26, ny + 7, 20, ny - 1); hand(19.5, ny - 3); break;
      case 'love': hang(false, 0); bend(24, ny + 4, 23, ny + 9, 17, ny + 5); hand(16.5, ny + 4.5); break;
      case 'hug': limb(9, ny + 3, 2, ny + 1 - beat); hand(2.5, ny + 1 - beat); limb(23, ny + 3, 30, ny + 1 - beat); hand(31, ny + 1 - beat); break;
      case 'laugh': hang(false, 0); bend(24, ny + 4, 22, ny + 9, 18, ny + 9); hand(17, ny + 9); break;
      default: hang(false, swing); hang(true, -swing);
    }
  } else { hang(false, swing); hang(true, -swing); }

  // ---------------- head ----------------
  const hx = 17 + tilt;            // middle of the face
  const cy = top + 11;
  layer(tones(skin)[2], s => s.r(hx - 3, neck - 3, 6, 4), { edge: false });
  if (side) layer(skin, s => s.o(hx - 1, cy, 9.5, 10).p(hx - 11, cy + 2).p(hx - 11, cy + 3).p(hx - 10, cy + 1));
  else {
    if (front) { layer(skin, s => s.o(hx - 10.5, cy + 2, 2.2, 3)); layer(skin, s => s.o(hx + 10.5, cy + 2, 2.2, 3)); }
    layer(skin, s => s.o(hx, cy, 10.5, 10).r(hx - 9, cy, 18, 5));
  }

  // Face.
  if (!back) face(P, L, hx, cy, side, pose, frame);
  hair(P, L, hx, cy, top, neck, hip, dir);
  if (!back) glasses(P, L, hx, cy, side);
  if (front && L.bindi) px(hx - 1, cy - 2, '#c22e2e', 2, 2);
  if (side && L.bindi) px(hx - 10, cy - 2, '#c22e2e', 1, 2);
}

function face(P, L, hx, cy, side, pose, frame) {
  const { px, layer } = P, ink = '#2b1a18', lips = L.lips, [, , shade, deep] = tones(L.skin);
  const shut = pose === 'blink' || pose === 'laugh' || pose === 'hug' || pose === 'love';
  const eyes = side ? [hx - 7] : [hx - 6, hx + 3];
  for (const [i, x] of eyes.entries()) {
    const wink = pose === 'tease' && i === 1;
    if (shut || wink) {
      // Happy shut eyes curve upwards; a blink is a flat lid.
      if (pose === 'blink') px(x, cy + 2, ink, 3, 1);
      else { px(x, cy + 2, ink); px(x + 1, cy + 1, ink); px(x + 2, cy + 2, ink); }
    } else {
      px(x, cy, ink, 3, 4); px(x, cy, '#ffffff'); px(x + 2, cy + 3, '#7a4a40');
    }
    // Eyebrows: down for a scolding, lifted for surprise.
    const by = cy - 3 - (pose === 'fuss' || pose === 'listen' ? 1 : 0);
    if (pose === 'scold') { px(x + (i ? 0 : 0), by + (i ? 1 : -1), L.brow); px(x + 1, by, L.brow); px(x + 2, by + (i ? -1 : 1), L.brow); }
    else px(x, by, L.brow, 3, 1);
  }
  if (!side) { px(hx - 1, cy + 4, shade, 2, 1); px(hx - 8, cy + 4, '#e8857a', 3, 2); px(hx + 6, cy + 4, '#e8857a', 3, 2); }
  else px(hx - 5, cy + 4, '#e8857a', 3, 2);
  if (L.beard) {
    if (side) { layer(L.hair, s => s.rows([[cy + 6, hx - 9, hx + 1], [cy + 7, hx - 9, hx + 1], [cy + 8, hx - 8, hx], [cy + 9, hx - 6, hx - 1]]).r(hx + 1, cy + 2, 2, 5), { edge: false }); }
    else layer(L.hair, s => s.rows([[cy + 2, hx - 10, hx - 10], [cy + 3, hx - 10, hx - 9], [cy + 4, hx - 10, hx - 9], [cy + 5, hx - 10, hx - 8], [cy + 6, hx - 9, hx + 8], [cy + 7, hx - 8, hx + 7], [cy + 8, hx - 7, hx + 6], [cy + 9, hx - 5, hx + 4], [cy + 10, hx - 3, hx + 2], [cy + 2, hx + 9, hx + 9], [cy + 3, hx + 8, hx + 9], [cy + 4, hx + 8, hx + 9], [cy + 5, hx + 7, hx + 9]]), { edge: false });
  }
  // Mouth.
  const mx = side ? hx - 9 : hx - 2, my = cy + 6, w = side ? 3 : 4;
  const open = (pose === 'speak' && frame % 2 === 0) || pose === 'laugh' || pose === 'fuss' || (pose === 'scold' && frame % 2 === 0);
  if (pose === 'tease') { px(mx, my, ink, w, 1); px(mx + 1, my + 1, '#e8667a', 2, 3); px(mx + 1, my + 3, '#c4425a', 2, 1); }
  else if (pose === 'whistle') px(mx + 1, my, ink, 2, 3);
  else if (open) { px(mx, my, ink, w, 3); px(mx + 1, my + 3, ink, w - 2, 1); px(mx + 1, my + 2, '#d96a72', w - 2, 1); if (pose === 'laugh') px(mx, my, '#fff6ee', w, 1); }
  else if (pose === 'think') px(mx + 1, my + 1, deep, 3, 1);
  else if (pose === 'scold') px(mx, my + 1, deep, w, 1);
  else { px(mx, my, lips); px(mx + 1, my + 1, lips, w - 2, 1); px(mx + w - 1, my, lips); }
  if (L.moustache) layer(L.moustache, s => side ? s.r(hx - 10, cy + 5, 5, 2) : s.rows([[cy + 4, hx - 3, hx + 2], [cy + 5, hx - 5, hx + 4], [cy + 6, hx - 5, hx - 3], [cy + 6, hx + 2, hx + 4]]), { edge: false });
}

function hair(P, L, hx, cy, top, neck, hip, dir) {
  const { layer, px } = P, side = dir === 'left', back = dir === 'up', front = !side && !back;
  const H0 = L.hair, [hi] = ramp(H0);
  const shine = (x, y, w) => { px(x, y, hi, w, 1); px(x - 1, y + 1, hi, 2, 1); px(x + w, y - 1, hi, 2, 1); };
  // The cap of hair every style starts from; `fringe` moves the hairline.
  const cap = (s, fringe) => {
    if (back) s.o(hx, cy - 1, 11.5, 11.5).r(hx - 10, cy, 20, 5);
    else if (side) s.o(hx, cy - 2, 11, 10.5).cut(hx - 12, cy - 3 + fringe, 14, 20).o(hx + 4, cy + 2, 6.5, 7).r(hx + 3, cy - 2, 8, 9);
    else s.o(hx, cy - 2, 11.5, 10.5).cut(hx - 9, cy - 4 + fringe, 18, 16).r(hx - 11, cy - 2, 2, 5).r(hx + 9, cy - 2, 2, 5);
  };
  switch (L.style) {
    case 'bun': {
      // Parted in the middle and drawn back, ears showing, the bun a ball of its own.
      layer(H0, s => { cap(s, 0); if (front) s.cut(hx - 1, cy - 8, 2, 5).cut(hx - 3, cy - 5, 6, 2).cut(hx - 11, cy - 1, 2, 6).cut(hx + 9, cy - 1, 2, 6); });
      if (front) px(hx - 1, cy - 11, tones(L.skin)[2], 2, 4);
      if (back) { layer(H0, s => s.o(hx, cy - 2, 6.5, 5.5)); px(hx - 3, cy - 5, '#ffffff', 4, 1); }
      else if (side) { layer(H0, s => s.o(hx + 11, cy - 4, 4.8, 4.8)); px(hx + 9, cy - 7, '#ffffff', 3, 1); }
      else { layer(H0, s => s.o(hx, top - 2, 6, 4.5)); px(hx - 3, top - 4, '#ffffff', 4, 1); px(hx - 3, top + 1, '#bdb5b4', 6, 1); }
      break;
    }
    case 'thin':
      // Thinning on top: a band round the sides and back, and a shine on the crown.
      layer(H0, s => {
        if (back) s.o(hx, cy - 1, 11.5, 11.5).r(hx - 10, cy, 20, 4);
        else if (side) s.o(hx + 3, cy - 1, 8, 9).cut(hx - 12, cy - 4, 14, 20);
        else s.r(hx - 11, cy - 6, 3, 10).r(hx + 8, cy - 6, 3, 10).o(hx - 7, cy - 7, 4, 3).o(hx + 7, cy - 7, 4, 3);
      });
      layer(L.skin, s => (side ? s.o(hx - 2, cy - 7, 7, 4) : s.o(hx, cy - 8, 6.5, 4)), { edge: false });
      px(hx - 3, cy - 10, '#ffe2c4', 3, 1); px(hx - 4, cy - 9, '#ffe2c4', 2, 1);
      break;
    case 'plait': {
      layer(H0, s => { cap(s, -1); if (front) s.cut(hx - 2, cy - 7, 4, 3).cut(hx - 5, cy - 5, 10, 2); });
      shine(hx - 6, cy - 9, 4);
      if (L.sindoor && front) px(hx - 1, cy - 11, '#d9262c', 2, 5);
      const braid = (x0, y0, len, drift) => {
        for (let i = 0; i < len; i += 4) { const x = x0 + Math.round((i * drift) / len); layer(H0, s => s.o(x, y0 + i + 2, 3.4, 2.8)); px(x - 1, y0 + i + 1, hi, 2, 1); }
        layer('#f0961e', s => s.o(x0 + drift, y0 + len + 2, 2.6, 2));
        layer(H0, s => s.r(x0 + drift - 1, y0 + len + 4, 3, 2));
      };
      if (back) braid(hx, cy + 5, 20, 0);
      else if (side) braid(hx + 7, cy + 4, 16, 2);
      else braid(hx - 9, cy + 6, 16, 1);
      // Marigolds tucked in.
      const bloom = (x, y) => { layer('#f7a01e', s => s.o(x, y, 2.6, 2.4)); px(x, y - 1, '#ffd45a'); };
      if (back) for (const x of [-6, -2, 2, 6]) bloom(hx + x, cy + 3);
      else if (side) { bloom(hx + 8, cy); bloom(hx + 9, cy + 4); }
      else { bloom(hx - 10, cy - 5); bloom(hx - 8, cy - 8); }
      break;
    }
    case 'crop':
      layer(H0, s => { cap(s, -1); if (front) s.rows([[cy - 5, hx - 9, hx - 2], [cy - 4, hx - 9, hx - 5]]); if (!back) s.o(hx - 3, cy - 10, 6, 3); });
      shine(hx - 5, cy - 10, 5);
      break;
    case 'pony':
      if (back) { layer(H0, s => cap(s, 0)); layer('#4f7d3a', s => s.r(hx - 3, cy - 4, 6, 3)); layer(H0, s => s.t(cy - 1, hip - 4, hx - 4, hx + 4, hx - 6, hx + 3).o(hx - 2, hip - 4, 4, 3)); px(hx - 2, cy + 2, hi, 1, 9); shine(hx - 6, cy - 9, 4); }
      else if (side) { layer(H0, s => cap(s, -1)); layer(H0, s => s.o(hx + 11, cy + 1, 4, 6).t(cy + 4, neck + 7, hx + 9, hx + 14, hx + 11, hx + 12)); layer('#4f7d3a', s => s.r(hx + 8, cy - 4, 3, 5)); shine(hx - 4, cy - 10, 4); }
      else { layer(H0, s => s.o(hx + 12, cy + 2, 3.6, 7).t(cy + 6, neck + 6, hx + 10, hx + 14, hx + 11, hx + 12)); layer(H0, s => { cap(s, -1); s.rows([[cy - 5, hx - 9, hx + 2], [cy - 4, hx - 9, hx - 2], [cy - 3, hx - 9, hx - 6]]); }); layer('#4f7d3a', s => s.o(hx + 11, cy - 4, 2.6, 2.6)); shine(hx - 6, cy - 9, 5); }
      break;
    case 'messy':
      layer(H0, s => { cap(s, -1); s.rows([[top - 3, hx - 7, hx - 6], [top - 2, hx - 8, hx - 4], [top - 3, hx + 1, hx + 2], [top - 2, hx, hx + 4], [top - 1, hx - 9, hx + 7], [top, hx - 10, hx + 9]]); if (front) s.rows([[cy - 5, hx - 8, hx - 5], [cy - 4, hx - 7, hx - 6], [cy - 5, hx - 2, hx + 3], [cy - 4, hx, hx + 2], [cy - 3, hx + 1, hx + 1], [cy - 5, hx + 7, hx + 8]]).r(hx - 13, cy - 6, 3, 2).r(hx + 11, cy - 8, 3, 2); });
      shine(hx - 6, cy - 10, 4); shine(hx + 2, cy - 9, 3);
      break;
    case 'long':
      if (back) { layer(H0, s => { cap(s, 0); s.t(cy + 2, neck + 12, hx - 11, hx + 11, hx - 12, hx + 12); }); for (const x of [-7, 1, 7]) px(hx + x, cy + 1, ramp(H0)[2], 1, 16); shine(hx - 6, cy - 8, 6); px(hx - 4, cy - 2, hi, 1, 12); }
      else if (side) { layer(H0, s => { cap(s, -1); s.t(cy, neck + 6, hx + 2, hx + 10, hx + 3, hx + 9); }); shine(hx - 4, cy - 10, 5); }
      else { layer(H0, s => { cap(s, -1); s.rows([[cy - 5, hx - 2, hx + 9], [cy - 4, hx + 3, hx + 9], [cy - 3, hx + 6, hx + 9]]); }); layer(H0, s => s.t(cy, neck + 8, hx - 12, hx - 9, hx - 11, hx - 8)); layer(H0, s => s.t(cy, neck + 8, hx + 9, hx + 12, hx + 8, hx + 11)); shine(hx - 7, cy - 9, 6); }
      break;
    case 'bowl':
      layer(H0, s => { if (back) s.o(hx, cy - 1, 11.5, 11.5).r(hx - 11, cy, 22, 3); else if (side) s.o(hx, cy - 2, 11.5, 10.5).cut(hx - 13, cy - 1, 13, 20).r(hx + 2, cy - 2, 9, 7); else s.o(hx, cy - 2, 12, 11).cut(hx - 9, cy - 2, 18, 16).cut(hx - 12, cy + 2, 24, 14); });
      shine(hx - 6, cy - 9, 6);
      break;
  }
}

function glasses(P, L, hx, cy, side) {
  const { px } = P;
  if (L.glasses) {
    const rim = L.glasses === 'half' ? '#a8741c' : '#4a3a4c';
    const ring = x => {
      if (L.glasses === 'square') { px(x - 1, cy - 1, rim, 5, 1); px(x - 1, cy + 4, rim, 5, 1); px(x - 2, cy, rim, 1, 4); px(x + 4, cy, rim, 1, 4); }
      else { px(x - 2, cy + 2, rim, 1, 2); px(x + 4, cy + 2, rim, 1, 2); px(x - 1, cy + 4, rim, 5, 1); px(x + 3, cy + 3, '#eaf6ff'); }
    };
    if (side) { ring(hx - 7); px(hx - 2, cy + 1, rim, 7, 1); }
    else { ring(hx - 6); ring(hx + 3); px(hx - 1, cy + (L.glasses === 'square' ? 0 : 2), rim, 2, 1); }
  }
  if (L.shades) {
    const y = cy - 9;
    for (const x of side ? [hx - 8] : [hx - 8, hx + 2]) { px(x, y, '#2b2030', 6, 3); px(x + 1, y + 3, '#2b2030', 4, 1); px(x + 1, y, '#8d86b4', 2, 1); }
    if (!side) px(hx - 2, y, '#d9a02e', 4, 1); else px(hx - 2, y + 1, '#d9a02e', 7, 1);
  }
}

const cache = new Map();
export const DIRS = ['down', 'up', 'left', 'right'];
// pose: stand | blink | sit | listen | think | speak | wave | scold | tease | proud | fuss | laugh | love | clap | whistle | hug
export function person(id, dir = 'down', frame = 0, pose = 'stand') {
  const key = `${id}|${dir}|${frame}|${pose}`;
  let hit = cache.get(key);
  if (hit) return hit;
  if (dir === 'right') hit = flip(person(id, 'left', frame, pose));
  else {
    hit = canvas(W, H);
    paint(hit.getContext('2d', { willReadFrequently: true }), id, dir, frame, pose);
    outline(hit);
  }
  cache.set(key, hit);
  return hit;
}

// Head and shoulders for cards, 40x40.
export function portrait(id) {
  const key = `portrait|${id}`;
  if (cache.has(key)) return cache.get(key);
  const full = person(id), out = canvas(40, 40), g = out.getContext('2d');
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  box('#5e3720', 0, 0, 40, 40); box(C.lime2, 2, 2, 36, 36); box(C.lime3, 2, 30, 36, 8);
  const from = LOOK[id].short ? 2 : 0;
  g.drawImage(full, 0, from, W, 38 - Math.max(from, 2), 3, Math.max(2, 2 - from), W, 38 - Math.max(from, 2));
  box('#5e3720', 0, 38, 40, 2);
  cache.set(key, out);
  return out;
}
