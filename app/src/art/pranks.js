// The things a prank needs, in the same pixels as the house.
import { sprite } from './draw.js';
export const lizard = f => sprite(46, 24, b => {
  const g = '#7fae55', d = '#5b8a40', y = 12;
  b.o(9, y, 6, 4, g).o(21, y, 8, 4, g).r(28, y - 2, 6, 4, g).r(34, y - 1 + f, 5, 3, g).r(39, y + f * 2, 4, 2, g);
  for (const [x, s] of [[14, 1], [27, -1]]) { const k = f ? s : -s; b.r(x + k * 2, y - 8, 2, 5, d).r(x + k * 3, y - 9, 4, 2, d).r(x - k * 2, y + 4, 2, 5, d).r(x - k * 3, y + 8, 4, 2, d); }
  for (let i = 0; i < 6; i++) b.r(15 + i * 3, y - 2 + (i % 2) * 3, 1, 1, d); b.r(5, y - 3, 2, 2, '#fff6e2').r(5, y - 3, 1, 1, '#251513').r(5, y + 2, 2, 2, '#fff6e2').r(5, y + 3, 1, 1, '#251513');
});
export const parcel = n => sprite(44, 40, b => {
  const [c, r] = [['#b8315f', '#ffc648'], ['#2f7d86', '#fff0c4'], ['#e8743b', '#7d2418']][n % 3];
  b.r(4, 16, 36, 22, c).r(2, 11, 40, 7, c).r(2, 17, 40, 1, 'rgba(59,36,24,.35)').r(19, 11, 6, 27, r).r(4, 25, 36, 4, r).o(15, 7, 6, 4, r).o(29, 7, 6, 4, r).o(15, 7, 3, 1, c).o(29, 7, 3, 1, c).r(20, 5, 4, 6, r).r(5, 18, 2, 18, 'rgba(255,255,255,.25)');
});
