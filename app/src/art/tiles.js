// Floors and walls, 16x16 each. A little variation by position so no floor looks stamped.
import { make } from './draw.js';

const hash = (x, y, n) => Math.abs((x * 73856093) ^ (y * 19349663)) % n;
const cache = new Map();
const keep = (key, fn) => cache.get(key) ?? cache.set(key, make(16, 16, fn)).get(key);

export const DADO = { kitchen: ['neem', 'neemDark', 'neemLight'], living: ['terracotta', 'terracottaDark', 'terracottaLight'], study: ['indigo', 'indigoDark', 'indigoLight'], court: ['terracotta', 'terracottaDark', 'terracottaLight'] };

const FLOOR = {
  // Cream and neem cement tiles, the four-petal kind.
  floorK: (b, v) => {
    b.r(0, 0, 16, 16, 'lime');
    b.r(0, 15, 16, 1, 'lime3').r(15, 0, 1, 16, 'lime3');
    const g = v % 2 ? 'neemLight' : 'lime2';
    b.r(6, 1, 3, 4, g).r(6, 10, 3, 4, g).r(1, 6, 4, 3, g).r(10, 6, 4, 3, g);
    b.p(7, 5, g).p(7, 9, g).p(5, 7, g).p(9, 7, g);
    b.r(6, 6, 3, 3, 'neem').p(7, 7, 'marigoldLight');
    b.p(0, 0, 'neem').p(14, 0, 'neem').p(0, 14, 'neem').p(14, 14, 'neem');
  },
  floorL: (b, v) => {
    b.r(0, 0, 16, 16, 'oxide');
    for (let i = 0; i < 7; i++) b.p((i * 7 + v * 5) % 16, (i * 11 + v * 3) % 16, i % 2 ? 'oxide2' : '#ad4f39');
    b.r(0, 15, 16, 1, 'oxide2');
    if (v % 3 === 0) b.r(15, 0, 1, 16, 'oxide2');
  },
  floorS: (b, v) => {
    b.r(0, 0, 16, 16, 'teakLight');
    for (let y = 0; y < 16; y += 4) {
      b.r(0, y + 3, 16, 1, 'teak');
      b.r((v * 5 + y * 3) % 15, y, 1, 3, 'teak');
      b.r((v * 7 + y) % 11, y + 1, 4, 1, '#bf8a53');
    }
  },
  // Courtyard: big warm stones with a terracotta inset here and there.
  court: (b, v) => {
    b.r(0, 0, 16, 16, v % 5 === 0 ? 'stone3' : 'stone');
    b.r(0, 15, 16, 1, 'stone2').r(v % 2 ? 7 : 15, 0, 1, 16, 'stone2');
    b.r(0, 0, 16, 1, 'stone3');
    b.p(3 + v % 7, 5, 'stone2').p(10, 11 - v % 5, 'stone2').p(5, 12, 'stone3');
    if (v % 7 === 3) b.r(5, 5, 5, 5, 'terracottaLight').r(6, 6, 3, 3, 'terracotta').p(7, 7, 'marigoldLight');
  },
  step: b => b.r(0, 0, 16, 16, 'stone3').r(0, 7, 16, 2, 'stone2').r(0, 15, 16, 1, 'stone2').r(0, 8, 16, 1, 'stone'),
  grass: (b, v) => {
    b.r(0, 0, 16, 16, 'grass');
    for (let i = 0; i < 5; i++) {
      const x = (i * 5 + v * 7) % 14, y = (i * 9 + v * 4) % 13;
      b.r(x, y + 1, 1, 2, 'grass2').p(x + 1, y + 2, 'grass2').p(x + 2, y + 1, 'grass2');
    }
    b.p((v * 3) % 16, (v * 11) % 16, 'grass3').p((v * 7 + 5) % 16, (v * 5 + 9) % 16, 'grass3');
    if (v % 11 === 1) { const c = ['#fff3f0', 'marigoldLight', '#f2a0c0'][v % 3]; b.p(7, 6, c).p(9, 6, c).p(8, 5, c).p(8, 7, c).p(8, 6, 'brass'); }
  },
  path: (b, v) => {
    b.r(0, 0, 16, 16, 'soil');
    for (let i = 0; i < 6; i++) b.r((i * 7 + v * 3) % 15, (i * 5 + v * 9) % 15, i % 3 ? 1 : 2, 1, i % 2 ? 'soil2' : '#d9ad77');
  },
};

export function floor(kind, x, y) {
  const v = hash(x, y, 33);
  return keep(`${kind}${v}`, b => FLOOR[kind](b, v));
}

// The wall seen from above.
export const cap = (x, y) => keep('cap', b => {
  b.r(0, 0, 16, 16, 'terracottaDark').r(0, 0, 16, 5, 'terracotta').r(0, 0, 16, 2, 'terracottaLight');
  b.r(0, 8, 16, 1, '#7d3624').r(7, 5, 1, 3, '#7d3624').r(13, 9, 1, 7, '#7d3624').r(0, 15, 16, 1, '#7d3624');
});
// Side walls: the same brick, running up and down.
export const capV = () => keep('capV', b => {
  b.r(0, 0, 16, 16, 'terracottaDark').r(4, 0, 8, 16, 'terracotta').r(5, 0, 3, 16, 'terracottaLight');
  b.r(4, 3, 8, 1, '#7d3624').r(4, 11, 8, 1, '#7d3624').r(0, 0, 1, 16, '#7d3624').r(15, 0, 1, 16, '#7d3624');
});

// The wall seen from the front: limewash above, a painted dado below. `upper` is the top half.
export const face = (room, upper) => keep(`face-${room}-${upper}`, b => {
  const [main, dark, light] = DADO[room];
  b.r(0, 0, 16, 16, 'lime');
  if (upper) {
    b.r(0, 0, 16, 2, 'lime3').r(0, 2, 16, 1, 'lime2');
    b.p(4, 8, 'lime2').p(5, 8, 'lime2').p(12, 13, 'lime2').p(11, 4, '#fff8e6');
  } else {
    b.r(0, 0, 16, 16, 'lime').p(3, 2, 'lime2').p(10, 1, '#fff8e6');
    b.r(0, 5, 16, 1, light).r(0, 6, 16, 9, main).r(0, 6, 16, 1, dark);
    b.r(0, 13, 16, 2, dark).r(0, 15, 16, 1, 'teakDark');
    b.p(3, 9, light).p(4, 9, light).p(11, 10, light);
  }
});

// The low front wall of the courtyard.
export const lowWall = () => keep('low', b => {
  b.r(0, 0, 16, 16, 'grass').r(0, 1, 16, 6, 'terracotta').r(0, 1, 16, 2, 'terracottaLight').r(0, 7, 16, 8, 'lime').r(0, 11, 16, 1, 'lime3').r(0, 14, 16, 1, 'lime3').r(7, 7, 1, 4, 'lime3').r(13, 12, 1, 2, 'lime3').r(0, 15, 16, 1, 'teakDark');
});
