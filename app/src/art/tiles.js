// Floors and walls, 32x32, drawn at full size. Quiet patterns, so people stand out against them.
import { make } from './draw.js';

const hash = (x, y, n) => Math.abs((x * 73856093) ^ (y * 19349663)) % n;
const rnd = (a, b) => hash(a * 7 + 3, b * 13 + 5, 1000) / 1000;
const cache = new Map();
const keep = (key, fn) => cache.get(key) ?? cache.set(key, make(32, 32, fn)).get(key);

export const DADO = { kitchen: ['#5c8a48', '#41692f', '#8fb574'], living: ['#bd6441', '#944530', '#da8a63'], study: ['#45538f', '#2f3a6a', '#7483bc'], court: ['#bd6441', '#944530', '#da8a63'] };
const speckle = (b, v, n, colours, size = 1) => { for (let i = 0; i < n; i++) b.r((rnd(v, i) * 31) | 0, (rnd(i, v + 9) * 31) | 0, size + (i % 3 === 0), 1, colours[i % colours.length]); };

const FLOOR = {
  // Old cement tiles: cream, with a soft neem flower where four meet.
  floorK: (b, v) => {
    b.r(0, 0, 32, 32, '#f1e6c8');
    speckle(b, v, 16, ['#e8dab6', '#f8efd6']);
    b.r(0, 31, 32, 1, '#d6c59c').r(31, 0, 1, 32, '#d6c59c').r(0, 0, 31, 1, '#fbf3dd').r(0, 0, 1, 31, '#fbf3dd');
    const petal = '#b9cd98', deep = '#9bb57c';
    for (const [x, y, sx, sy] of [[0, 0, 1, 1], [31, 0, -1, 1], [0, 31, 1, -1], [31, 31, -1, -1]]) for (let i = 0; i < 9; i++) b.r(sx > 0 ? x : x - 8 + i, y + sy * i, 9 - i, 1, i < 4 ? deep : petal);
    b.o(16, 16, 5, 2, '#e3d3ac').o(16, 16, 2, 5, '#e3d3ac').o(16, 16, 2, 2, '#d9a96a');
  },
  // Red oxide, polished.
  floorL: (b, v) => {
    b.r(0, 0, 32, 32, '#a9523b');
    speckle(b, v, 30, ['#a04b36', '#b15b42', '#a24d38']);
    b.r(0, 31, 32, 1, '#99462f');
    if (v % 3 === 0) b.r(31, 0, 1, 32, '#99462f');
    if (v % 5 === 0) b.r(4, 6, 12, 1, '#b86249').r(6, 7, 7, 1, '#b36046');
  },
  floorS: (b, v) => {
    for (let k = 0; k < 4; k++) {
      const y = k * 8, tone = ['#b98150', '#b07a4a', '#bd8756', '#ab7446'][(v + k) % 4];
      b.r(0, y, 32, 8, tone).r(0, y, 32, 1, '#c9955f').r(0, y + 7, 32, 1, '#8a5a35');
      const cut = (v * 7 + k * 13) % 29 + 1;
      b.r(cut, y, 1, 7, '#8a5a35').r(cut + 1, y + 1, 1, 6, '#c9955f').p(cut - 1, y + 3, '#6e4527').p(cut + 3, y + 3, '#6e4527');
      b.r((v + k * 11) % 18 + 4, y + 3, 9, 1, '#a06c40').r((v * 3 + k * 5) % 20 + 2, y + 5, 7, 1, '#a46f43');
    }
  },
  // Courtyard stone: large warm slabs, a painted tile here and there.
  court: (b, v) => {
    const tone = v % 5 === 0 ? '#dcc9a6' : v % 7 === 0 ? '#cbb391' : '#d4bf9b';
    b.r(0, 0, 32, 32, tone);
    speckle(b, v, 20, ['#c9b290', '#dfcdac'], 1);
    b.r(0, 0, 32, 1, '#e6d6b8').r(0, 31, 32, 1, '#b7a07e');
    const x = v % 2 ? 14 : 30;
    b.r(x, 1, 1, 30, '#b7a07e').r(x + 1, 1, 1, 30, '#e6d6b8');
    if (v % 11 === 3) b.r(9, 9, 13, 13, '#c9825c').r(10, 10, 11, 11, '#d99a72').o(15, 15, 3, 3, '#f0dcb8').r(14, 14, 3, 3, '#c9825c');
  },
  step: b => { b.r(0, 0, 32, 32, '#dccaa8'); for (const y of [0, 16]) b.r(0, y, 32, 3, '#ecdcbc').r(0, y + 13, 32, 2, '#b9a07e').r(0, y + 15, 32, 1, '#a08a6a'); },
  grass: (b, v) => {
    b.r(0, 0, 32, 32, '#8db255');
    speckle(b, v, 26, ['#84a94d', '#97bc5e'], 2);
    for (let i = 0; i < 5; i++) {
      const x = (rnd(v, i + 40) * 26) | 0, y = (rnd(i + 40, v) * 24) | 0;
      b.r(x + 2, y, 1, 4, '#6f963e').r(x, y + 2, 1, 3, '#6f963e').r(x + 4, y + 1, 1, 4, '#6f963e').p(x + 2, y, '#a7c96b').p(x, y + 2, '#a7c96b').r(x + 1, y + 5, 3, 1, '#6f963e');
    }
    if (v % 9 === 1) { const c = ['#fff6ee', '#ffd45a', '#f4a3c2'][v % 3], x = 8 + v % 14, y = 8 + (v * 3) % 14; for (const [dx, dy] of [[0, -3], [0, 3], [-3, 0], [3, 0]]) b.r(x + dx - 1, y + dy - 1, 3, 3, c); b.r(x - 1, y - 1, 3, 3, '#e0a42c'); }
  },
  path: (b, v) => {
    b.r(0, 0, 32, 32, '#c99a63');
    speckle(b, v, 24, ['#b98a55', '#d9ad77'], 2);
    for (let i = 0; i < 3; i++) { const x = (rnd(v, i + 7) * 26) | 0, y = (rnd(i + 7, v) * 27) | 0; b.r(x, y, 5, 3, '#a97c4c').r(x, y, 4, 1, '#ddb886'); }
  },
};

export function floor(kind, x, y) {
  const v = hash(x, y, 37);
  return keep(`${kind}${v}`, b => FLOOR[kind](b, v));
}

const brickRow = (b, y, h, off, face, lit, gap) => {
  b.r(0, y, 32, h, face).r(0, y, 32, 1, lit).r(0, y + h - 1, 32, 1, gap);
  for (let x = off; x < 32; x += 16) b.r(x, y, 1, h, gap).r(x + 1, y + 1, 1, h - 2, lit);
};
// The wall seen from above: a terracotta coping.
export const cap = () => keep('cap', b => {
  b.r(0, 0, 32, 10, '#c96f47').r(0, 0, 32, 3, '#e39269').r(0, 9, 32, 1, '#8f442c').r(15, 1, 1, 8, '#a85535').r(16, 3, 1, 6, '#da865f');
  brickRow(b, 10, 11, 8, '#a4503a', '#bb6247', '#7b3525');
  brickRow(b, 21, 11, 0, '#9c4a36', '#b25c42', '#73301f');
});
// Side walls: the same coping running up and down.
export const capV = () => keep('capV', b => {
  b.r(0, 0, 32, 32, '#8f432f').r(5, 0, 22, 32, '#bd6a45').r(7, 0, 7, 32, '#d8855c').r(24, 0, 3, 32, '#a3543a');
  for (const y of [7, 23]) b.r(5, y, 22, 1, '#8f442c').r(5, y + 1, 22, 1, '#e39269');
  b.r(0, 0, 2, 32, '#6e2e1f').r(30, 0, 2, 32, '#6e2e1f').r(4, 0, 1, 32, '#6e2e1f').r(27, 0, 1, 32, '#6e2e1f');
});

// The wall seen from the front: limewash above, a painted dado below.
export const face = (room, upper, x = 0) => {
  const v = hash(x, upper ? 1 : 2, 5);
  return keep(`face-${room}-${upper}-${v}`, b => {
    const [main, dark, light] = DADO[room];
    b.r(0, 0, 32, 32, '#f6ead0');
    speckle(b, v + (upper ? 0 : 20), 18, ['#efe1c2', '#fdf4df']);
    if (upper) {
      b.r(0, 0, 32, 3, '#c9ac7c').r(0, 3, 32, 2, '#dfcba2').r(0, 5, 32, 1, '#eee0c0');
      if (v === 0) b.r(20, 18, 5, 1, '#e3d0a8').r(24, 19, 3, 1, '#e3d0a8');
    } else {
      b.r(0, 8, 32, 3, light).r(0, 10, 32, 1, '#f7d470').r(0, 11, 32, 19, main).r(0, 11, 32, 2, dark);
      for (let x0 = 4; x0 < 32; x0 += 16) b.r(x0, 17, 2, 2, light).r(x0 - 2, 19, 2, 2, light).r(x0 + 2, 19, 2, 2, light).r(x0, 21, 2, 2, light);
      b.r(0, 27, 32, 3, dark).r(0, 30, 32, 2, '#5e3720');
    }
  });
};

// The low front wall of the courtyard.
export const lowWall = () => keep('low', b => {
  b.r(0, 0, 32, 32, '#8db255').r(0, 2, 32, 11, '#c96f47').r(0, 2, 32, 3, '#e39269').r(0, 12, 32, 2, '#8f442c').r(15, 3, 1, 9, '#a85535');
  b.r(0, 14, 32, 16, '#f1e2c2').r(0, 14, 32, 1, '#c9ac7c').r(0, 22, 32, 1, '#d8c298').r(15, 15, 1, 7, '#d8c298').r(27, 23, 1, 7, '#d8c298').r(0, 28, 32, 2, '#d0b88c').r(0, 30, 32, 2, '#6e4a2c');
});
