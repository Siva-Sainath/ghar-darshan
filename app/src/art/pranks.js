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
export const monkey = f => sprite(44, 42, b => {
  const fur = '#8a5a38', face = '#e8c39a', dark = '#251513';
  // Tail first, curling up behind.
  b.line(28, 29, 36, 26 - f, fur).line(28, 30, 37, 27 - f, fur).line(36, 26 - f, 38, 18, fur).line(37, 27 - f, 39, 18, fur).o(36, 16, 3, 3, fur).o(36, 16, 1, 1, '#c99a6e');
  b.o(20, 28, 9, 8, fur).o(20, 30, 5, 5, face);
  b.o(10, 11, 4, 4, fur).o(10, 11, 2, 2, face).o(30, 11, 4, 4, fur).o(30, 11, 2, 2, face);
  b.o(20, 12, 10, 9, fur).o(17, 12, 4, 4, face).o(23, 12, 4, 4, face).o(20, 16, 6, 4, face);
  b.r(16, 11, 2, 3, dark).r(23, 11, 2, 3, dark).r(19, 15, 3, 1, '#7a3b2e').r(17, 17, 7, 1, '#7a3b2e').r(16, 16, 1, 1, '#7a3b2e').r(24, 16, 1, 1, '#7a3b2e');
  b.r(12 + f * 3, 35, 5, 5, fur).r(24 - f * 3, 35, 5, 5, fur).r(8, 25 - f, 5, 3, fur);
  // Your glasses.
  b.r(1, 24 - f, 7, 5, dark).r(3, 25 - f, 3, 3, '#cfe6f0').r(10, 24 - f, 7, 5, dark).r(12, 25 - f, 3, 3, '#cfe6f0').r(8, 25 - f, 2, 1, dark);
});
export const chappal = () => sprite(22, 40, b => {
  b.o(11, 11, 9, 10, '#3f7fb8').o(11, 27, 7, 11, '#3f7fb8').r(5, 14, 13, 10, '#3f7fb8').o(11, 11, 6, 7, '#5b9bd0');
  b.r(10, 6, 2, 3, '#b3202c');
  for (let i = 0; i < 8; i++) b.r(10 - i, 8 + i, 2, 2, '#b3202c').r(10 + i, 8 + i, 2, 2, '#b3202c');
});
export const candle = f => sprite(20, 40, b => {
  b.r(6, 18, 8, 18, '#f6e6c4').r(6, 18, 2, 18, '#fffaf0').o(10, 37, 8, 2, '#b98a3a').r(9, 15, 2, 4, '#251513');
  b.o(10 + f, 9, 3, 6, '#ffb12e').o(10 + f, 11, 1, 3, '#ffe27a');
});
export const laddoo = () => sprite(18, 18, b => {
  b.o(9, 9, 7, 7, '#f0a32a').o(7, 7, 3, 3, '#ffc648');
  for (const [x, y] of [[5, 11], [10, 5], [12, 11], [7, 9], [9, 13]]) b.r(x, y, 1, 1, '#c97712');
});
export const diya = () => sprite(22, 20, b => {
  b.o(11, 13, 9, 5, '#b5532c').r(2, 10, 19, 4, '#e8743b').o(11, 6, 3, 4, '#ffb12e').o(11, 7, 1, 2, '#ffe27a');
});
// A bhoot, mouth open, straight at you.
export const ghost = f => sprite(56, 60, b => {
  const w = '#f4f1ff', s = '#c9c2ea', k = '#1b1230';
  b.o(27, 24, 21, 22, w).r(6, 24, 43, 26, w);
  for (let i = 0; i < 5; i++) b.r(6 + i * 9, 50, 6, 4 + ((i + f) % 2) * 3, w);
  b.r(44, 22, 4, 28, s).o(17, 19, 5, 7, k).o(37, 19, 5, 7, k).r(16, 17 + f, 3, 3, '#ff4450').r(36, 17 + f, 3, 3, '#ff4450').o(27, 38, 9, 9 + f, k).o(27, 43, 5, 3, '#c8202f');
  for (const x of [21, 26, 31]) b.r(x, 32, 3, 3, w);
  b.r(0, 26 + f, 8, 5, w).r(47, 26 - f, 8, 5, w);
});
export const spider = f => sprite(52, 44, b => {
  const k = '#2a1b33', d = '#4a3157';
  for (const [i, y] of [[0, 12], [1, 18], [2, 25], [3, 31]]) { const u = (i + f) % 2 ? 3 : 0;
    b.line(20, y + 4, 10, y - 4 + u, k).line(10, y - 4 + u, 3, y + 5 + u, k).line(20, y + 5, 10, y - 3 + u, k).line(32, y + 4, 42, y - 4 + u, k).line(42, y - 4 + u, 49, y + 5 + u, k).line(32, y + 5, 42, y - 3 + u, k); }
  b.o(26, 26, 10, 11, k).o(26, 12, 7, 6, k).o(24, 23, 4, 4, d).r(21, 9, 2, 2, '#ff4450').r(29, 9, 2, 2, '#ff4450').r(24, 8, 1, 1, '#fff6e2').r(27, 8, 1, 1, '#fff6e2');
});
