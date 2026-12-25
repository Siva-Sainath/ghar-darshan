// Furniture and keepsakes. Light comes from the top left; every material has three tones.
import { make } from './draw.js';
import { remaster } from './remaster.js';

// A steel container with a lid: the shelf in every Indian kitchen.
const dabba = (b, x, y, w, h) => b.r(x, y + 2, w, h - 2, 'steel').r(x + w - 2, y + 2, 2, h - 2, 'steelDark').r(x + 1, y + 2, 1, h - 2, 'steelLight')
  .r(x, y, w, 2, 'steelLight').r(x, y + 1, w, 1, 'steelDark').r(x + (w >> 1) - 1, y - 1, 2, 1, 'steelDark');
// A terracotta pot seen from the front.
const clayPot = (b, x, y, w, h) => {
  b.r(x, y, w, 3, 'terracottaLight').r(x + w - 3, y, 3, 3, 'terracotta').r(x, y + 3, w, 1, 'terracottaDark');
  for (let j = 4; j < h; j++) { const t = Math.floor((j - 4) / 3) + 1; b.r(x + t, y + j, w - 2 * t, 1, 'terracotta').r(x + t, y + j, 2, 1, 'terracottaLight').r(x + w - t - 2, y + j, 2, 1, 'terracottaDark'); }
};
const leaf = (b, x, y, c = 'neem', d = 'neemDark', l = 'neemLight') => b.r(x + 1, y, 3, 1, c).r(x, y + 1, 5, 2, c).r(x + 1, y + 3, 3, 1, d).p(x + 1, y + 1, l).p(x + 2, y + 1, l).p(x + 4, y + 2, d);
const marigold = (b, x, y) => b.r(x, y, 3, 3, 'marigold').p(x + 1, y + 1, 'marigoldLight').p(x, y, 'marigoldLight').p(x + 2, y + 2, 'terracotta');
const wood = (b, x, y, w, h) => b.r(x, y, w, h, 'teak').r(x, y, w, 2, 'teakLight').r(x, y + h - 2, w, 2, 'teakDark').r(x + w - 1, y, 1, h, 'teakDark');

const DRAW = {
  // ---------------- kitchen ----------------
  counter: [98, 34, b => {
    // Stone top and green-fronted cupboards.
    b.r(1, 10, 96, 9, 'lime2').r(1, 10, 96, 2, 'lime').r(1, 17, 96, 2, 'lime3');
    b.r(1, 19, 96, 14, 'neem').r(1, 19, 96, 2, 'neemDark').r(1, 31, 96, 2, 'teakDark');
    for (let i = 0; i < 6; i++) { const x = 3 + i * 16; b.r(x, 22, 13, 8, 'neemLight').r(x + 1, 23, 11, 6, 'neem').r(x + 5, 23, 3, 1, 'brassLight'); }
    // Cutting board with tomatoes and an onion.
    b.r(3, 11, 15, 6, 'teakLight').r(3, 16, 15, 1, 'teak').r(5, 10, 3, 3, '#d9362c').p(5, 10, '#ff8a75').r(9, 11, 3, 3, '#d9362c').r(13, 9, 4, 4, '#b4508a').p(14, 9, '#e59ac4').p(14, 8, 'neem').r(8, 14, 7, 1, 'steelDark');
    // Two-burner stove.
    b.r(32, 9, 31, 9, 'steel').r(32, 9, 31, 2, 'steelLight').r(32, 16, 31, 2, 'steelDark');
    for (const x of [36, 50]) b.r(x, 10, 10, 4, 'ink').r(x + 2, 11, 6, 2, '#5a4a52');
    b.p(40, 15, 'ink').p(41, 15, 'ink').p(54, 15, 'ink').p(55, 15, 'ink');
    // Pressure cooker: round belly, black handle, the weight on top.
    b.r(36, 3, 11, 9, 'steel').r(37, 3, 2, 9, 'steelLight').r(44, 3, 3, 9, 'steelDark').r(35, 1, 13, 3, 'steelLight').r(35, 3, 13, 1, 'steelDark')
      .r(40, 0, 3, 1, 'ink').r(41, 0, 1, 2, 'ink').r(47, 4, 7, 2, 'ink').r(32, 4, 3, 2, 'ink');
    // Kadhai with a ladle.
    b.r(50, 7, 11, 2, '#5a4a52').r(51, 9, 9, 2, '#433540').r(53, 11, 5, 1, '#433540').r(48, 7, 2, 1, 'ink').r(61, 7, 2, 1, 'ink').line(56, 7, 60, 1, 'steelLight').line(57, 7, 61, 1, 'steelDark').r(53, 7, 5, 1, 'marigold');
    // Masala dabba, lid off: seven little bowls.
    b.o(72, 12, 7, 5, 'steelDark').o(72, 11, 7, 5, 'steelLight').o(72, 11, 6, 4, 'steel');
    for (const [x, y, c] of [[69, 8, '#d9362c'], [73, 8, 'marigoldLight'], [67, 11, 'teakDark'], [71, 11, '#e8c14d'], [75, 11, 'neem'], [69, 14, '#7a4a2a'], [73, 14, 'lime']]) b.r(x, y, 3, 2, c);
    // Sink with a bent tap.
    b.r(81, 11, 15, 7, 'steelDark').r(82, 12, 13, 5, 'steel').r(83, 13, 11, 3, 'water').r(84, 13, 3, 1, 'steelLight')
      .r(91, 3, 2, 8, 'steelLight').r(86, 3, 7, 2, 'steelLight').r(86, 5, 2, 2, 'steelDark').p(93, 6, 'steelDark').r(93, 7, 2, 2, 'brass');
  }],
  fridge: [18, 40, b => {
    b.r(1, 1, 16, 37, 'steelLight').r(13, 1, 4, 37, 'steel').r(1, 1, 16, 2, 'white').r(1, 14, 16, 1, 'steelDark').r(3, 38, 3, 1, 'ink').r(12, 38, 3, 1, 'ink');
    b.r(3, 6, 1, 6, 'steelDark').r(3, 17, 1, 9, 'steelDark');
    // Magnets and a child's drawing.
    b.r(7, 4, 4, 3, '#d9362c').r(12, 7, 3, 3, 'marigoldLight').r(6, 18, 9, 10, 'white').r(7, 24, 7, 3, 'neemLight').r(8, 21, 3, 3, 'terracotta').o(12, 21, 1, 1, 'marigold').r(9, 17, 3, 2, 'indigoLight');
  }],
  dabbaShelf: [38, 30, b => {
    for (const y of [13, 27]) b.r(1, y, 36, 2, 'teakLight').r(1, y + 2, 36, 1, 'teakDark');
    dabba(b, 3, 4, 8, 9); dabba(b, 13, 6, 7, 7); dabba(b, 22, 7, 6, 6);
    b.r(31, 5, 5, 8, '#e8dcc4').r(31, 3, 5, 2, '#d9362c').r(32, 8, 3, 3, '#d9362c');
    dabba(b, 3, 18, 11, 9); b.r(17, 18, 6, 9, '#c9e3e4').r(18, 21, 4, 6, '#d9362c').r(17, 16, 6, 2, 'marigold');
    b.r(26, 19, 7, 8, '#c9e3e4').r(27, 21, 5, 6, '#e8c14d').r(26, 17, 7, 2, 'neem');
  }],
  window: [30, 28, b => {
    b.r(3, 2, 24, 22, 'teak').r(5, 4, 20, 18, '#f2a96b').r(5, 4, 20, 7, '#d98a80').r(5, 4, 20, 3, '#8d79a8');
    // Evening over Delhi: a dome, a water tank and a neem.
    b.r(5, 18, 20, 4, '#6a4a6a').r(8, 15, 5, 3, '#6a4a6a').r(9, 13, 3, 2, '#6a4a6a').p(10, 12, '#6a4a6a').r(18, 14, 5, 4, '#56406a').r(19, 18, 1, 2, 'ink').o(23, 17, 2, 3, 'neemDark').p(16, 7, 'brassLight');
    b.r(14, 4, 2, 18, 'teak').r(5, 12, 20, 1, 'teak').r(2, 24, 26, 3, 'teakLight').r(2, 26, 26, 1, 'teakDark');
    // Tied-back curtains on a brass rod.
    b.r(1, 1, 28, 1, 'brass');
    for (const [x, s] of [[2, 1], [23, -1]]) b.r(x, 2, 5, 9, 'marigold').r(x + (s > 0 ? 0 : 1), 11, 4, 2, 'terracotta').r(x + (s > 0 ? 0 : 2), 13, 3, 8, 'marigold').r(x + 2, 3, 1, 8, 'marigoldLight');
  }],
  plates: [30, 28, b => {
    b.r(1, 12, 28, 2, 'teak').r(1, 25, 28, 2, 'teak').r(1, 26, 28, 1, 'teakDark');
    for (const [x, y] of [[7, 7], [16, 7], [24, 7]]) b.o(x, y, 5, 5, 'steelDark').o(x, y, 4, 4, 'steelLight').o(x, y, 3, 3, 'steelDark').o(x, y, 2, 2, 'steel').p(x - 2, y - 2, 'white').p(x - 1, y - 3, 'white');
    // Glasses hanging upside down, and a ladle.
    for (const x of [4, 10, 16]) b.r(x, 17, 4, 6, 'steel').r(x, 17, 1, 6, 'steelLight').r(x, 22, 4, 1, 'steelDark');
    b.r(24, 14, 1, 8, 'steelLight').o(24, 22, 2, 1, 'steel');
  }],
  calendar: [14, 22, b => {
    b.r(2, 3, 10, 17, 'white').r(2, 3, 10, 5, '#d9362c').r(6, 1, 2, 2, 'ink').o(7, 11, 2, 2, 'marigold');
    for (let y = 15; y < 19; y += 2) for (let x = 3; x < 11; x += 2) b.p(x, y, 'teakDark');
  }],
  chowki: [34, 20, b => {
    b.r(1, 7, 32, 7, 'teakLight').r(1, 7, 32, 2, '#cf9a63').r(1, 12, 32, 2, 'teak').r(3, 14, 3, 5, 'teakDark').r(28, 14, 3, 5, 'teakDark');
    // Rolling board, a fresh roti, the pin and a plate of rotis.
    b.o(10, 9, 7, 3, 'stone3').o(10, 9, 5, 2, '#f3d9a4').p(8, 9, '#c78f4a').p(12, 8, '#c78f4a').r(5, 5, 11, 2, 'teak').r(3, 5, 2, 1, 'teakDark').r(16, 5, 2, 1, 'teakDark');
    b.o(25, 9, 6, 3, 'steel').o(25, 8, 4, 2, '#e8c585').o(25, 6, 4, 2, '#f3d9a4').p(24, 6, '#a65f27').p(27, 7, '#a65f27').p(23, 8, '#a65f27');
  }],
  matka: [18, 28, b => {
    b.r(3, 21, 12, 2, 'teak').r(4, 23, 2, 4, 'teakDark').r(12, 23, 2, 4, 'teakDark');
    b.o(9, 14, 7, 7, 'terracotta').o(7, 12, 3, 4, 'terracottaLight').r(13, 11, 2, 8, 'terracottaDark').r(6, 6, 7, 3, 'terracotta').r(5, 5, 9, 2, 'terracottaLight');
    b.r(3, 14, 13, 1, 'lime').p(5, 16, 'lime').p(9, 16, 'lime').p(13, 16, 'lime');
    b.r(7, 1, 5, 4, 'steel').r(7, 1, 1, 4, 'steelLight').r(7, 1, 5, 1, 'steelDark');
  }],
  onions: [18, 20, b => {
    b.r(2, 8, 14, 11, '#b98a55').r(3, 9, 2, 9, '#d3a873').r(13, 9, 3, 10, '#8f663c').r(2, 7, 14, 2, '#d3a873').r(6, 12, 6, 1, '#8f663c').r(6, 15, 6, 1, '#8f663c');
    for (const [x, y, c] of [[4, 4, '#b4508a'], [9, 3, '#c9683a'], [12, 5, '#b4508a'], [7, 5, '#d9a05a']]) b.o(x, y + 1, 2, 2, c).p(x - 1, y, 'lime').p(x, y - 2, 'neem');
  }],
  chillies: [10, 24, b => {
    b.r(4, 1, 1, 8, 'teakDark');
    b.o(3, 6, 2, 2, 'lime').o(6, 9, 2, 2, 'lime2');
    for (const [x, y, d] of [[2, 11, -1], [6, 13, 1], [3, 15, -1], [5, 18, 1]]) b.line(x + 1, y, x + 1 + d * 1, y + 4, '#d9362c').line(x + 2, y, x + 2 + d, y + 3, '#a82320').p(x + 1, y - 1, 'neem');
  }],

  // ---------------- living room ----------------
  diwan: [50, 36, b => {
    // Carved back board, mattress under a printed spread, two round bolsters.
    wood(b, 3, 4, 44, 11); for (let x = 7; x < 45; x += 6) b.r(x, 7, 2, 5, 'teakDark').p(x, 6, 'brassLight');
    b.r(1, 14, 48, 11, 'rani').r(1, 14, 48, 2, '#d8517f').r(1, 23, 48, 2, 'raniDark');
    b.r(1, 25, 48, 5, 'indigo').r(1, 25, 48, 1, 'brass').r(1, 29, 48, 1, 'indigoDark');
    for (let x = 4; x < 48; x += 6) b.p(x, 27, 'marigoldLight').p(x + 1, 26, 'lime').p(x + 1, 28, 'lime').p(x + 2, 27, 'marigoldLight');
    for (let x = 6; x < 46; x += 7) for (let y = 17; y < 23; y += 4) b.p(x, y, 'marigoldLight').p(x - 1, y + 1, 'lime').p(x + 1, y + 1, 'lime').p(x, y + 2, 'marigoldLight');
    for (const x of [2, 40]) b.r(x, 9, 8, 14, 'marigold').r(x + 1, 9, 2, 14, 'marigoldLight').r(x + 6, 9, 2, 14, 'terracotta').r(x, 11, 8, 2, 'neem').r(x, 19, 8, 2, 'neem').r(x + 3, 7, 2, 2, 'brass');
    // Square cushions.
    b.r(13, 11, 10, 9, 'indigo').r(14, 12, 8, 7, 'indigoLight').r(16, 14, 4, 3, 'marigoldLight').r(27, 11, 10, 9, 'neemDark').r(28, 12, 8, 7, 'neem').r(30, 14, 4, 3, 'lime');
    wood(b, 3, 30, 4, 5); wood(b, 43, 30, 4, 5);
  }],
  tv: [50, 46, b => {
    // Teak cabinet with a drawer and two doors.
    wood(b, 1, 30, 48, 14);
    b.r(3, 33, 14, 9, 'teakDark').r(4, 34, 12, 7, 'teak').r(33, 33, 14, 9, 'teakDark').r(34, 34, 12, 7, 'teak').p(15, 37, 'brassLight').p(34, 37, 'brassLight').r(19, 33, 12, 9, 'teakDark').r(20, 34, 10, 3, '#3b3040').r(22, 35, 2, 1, 'neemLight').r(21, 39, 8, 1, 'teakLight');
    // The old set: a wooden shell, a round-cornered screen, two knobs.
    b.r(6, 10, 38, 20, 'teakDark').r(7, 11, 36, 18, 'teak').r(7, 11, 36, 2, 'teakLight');
    b.r(10, 14, 25, 13, '#26303f').r(9, 15, 27, 11, '#26303f').r(11, 15, 6, 1, '#4c5d74').r(11, 16, 2, 3, '#4c5d74');
    b.r(38, 15, 3, 3, 'brass').p(38, 15, 'brassLight').r(38, 20, 3, 3, 'brass').p(38, 20, 'brassLight').r(38, 25, 3, 1, 'ink').r(38, 27, 3, 1, 'ink');
    // Lace cloth over the top, a little vase, the aerial.
    b.r(12, 8, 26, 3, 'white'); for (let x = 12; x < 38; x += 4) b.r(x, 11, 3, 1, 'white').p(x + 1, 12, 'white'); for (let x = 14; x < 36; x += 4) b.p(x, 9, 'whiteShade');
    b.r(15, 3, 5, 5, 'indigo').r(16, 3, 1, 5, 'indigoLight').r(16, 2, 3, 1, 'indigo'); marigold(b, 13, 0); marigold(b, 18, 0);
    b.line(31, 7, 26, 1, 'steelDark').line(33, 7, 39, 1, 'steelDark').r(30, 6, 5, 2, 'ink').p(26, 1, 'steelLight').p(39, 1, 'steelLight');
  }],
  showcase: [34, 42, b => {
    wood(b, 1, 3, 32, 37); b.r(1, 1, 32, 3, 'teakLight').r(3, 6, 28, 27, '#cfe0dc');
    for (const y of [15, 24]) b.r(3, y, 28, 2, 'teakDark');
    // Trophy, a toy elephant, a doll, tea cups that are only for guests.
    b.r(6, 8, 6, 4, 'brassLight').r(5, 8, 1, 3, 'brass').r(12, 8, 1, 3, 'brass').r(8, 12, 2, 2, 'brass').r(6, 14, 6, 1, 'brassDark');
    b.r(19, 10, 8, 4, 'indigoLight').r(25, 9, 4, 3, 'indigoLight').r(28, 12, 1, 3, 'indigoLight').r(20, 14, 2, 1, 'indigo').r(24, 14, 2, 1, 'indigo').p(27, 10, 'ink').r(20, 9, 5, 2, 'rani');
    for (const x of [5, 13]) b.r(x, 19, 5, 4, 'white').r(x + 5, 20, 2, 2, 'white').r(x, 20, 5, 1, 'rani').r(x - 1, 23, 8, 1, 'steelLight');
    b.r(24, 18, 5, 6, '#d9362c').r(25, 16, 3, 2, 'skinA').p(25, 15, 'hair').p(26, 15, 'hair').p(27, 15, 'hair').r(23, 23, 7, 1, 'brass');
    for (const x of [5, 9, 13]) b.r(x, 27, 3, 6, x === 9 ? 'neem' : 'marigold'); b.r(19, 29, 10, 4, 'steel').r(19, 29, 10, 1, 'steelLight');
    b.line(5, 8, 11, 6, '#ffffff').r(17, 6, 1, 27, 'teak').p(15, 20, 'brassLight').p(19, 20, 'brassLight').r(3, 34, 28, 5, 'teakDark').r(10, 36, 4, 1, 'brassLight').r(20, 36, 4, 1, 'brassLight');
  }],
  lamp: [18, 36, b => {
    // Tall brass oil lamp.
    b.r(4, 31, 10, 3, 'brass').r(4, 31, 10, 1, 'brassLight').r(4, 33, 10, 1, 'brassDark').r(6, 29, 6, 2, 'brass');
    b.r(8, 13, 2, 16, 'brass').r(8, 13, 1, 16, 'brassLight').r(7, 17, 4, 2, 'brassDark').r(7, 23, 4, 2, 'brassDark');
    b.r(2, 10, 14, 2, 'brassLight').r(3, 12, 12, 2, 'brass').r(5, 14, 8, 1, 'brassDark').r(8, 7, 2, 3, 'brass').r(7, 6, 4, 2, 'brassDark');
  }],
  dadaPhoto: [22, 28, b => {
    b.r(3, 3, 16, 20, 'brass').r(3, 3, 16, 1, 'brassLight').r(5, 5, 12, 16, '#d9c9a8');
    b.r(8, 7, 6, 2, 'greyLight').r(8, 9, 6, 5, 'skinAs').r(9, 10, 1, 1, 'ink').r(12, 10, 1, 1, 'ink').r(9, 12, 4, 1, 'white').r(6, 15, 10, 6, '#6a5a50').r(10, 15, 2, 6, 'lime');
    // The garland: marigolds looped round the frame.
    for (const [x, y] of [[1, 2], [1, 6], [2, 10], [3, 14], [4, 18], [6, 21], [9, 23], [12, 21], [14, 18], [15, 14], [16, 10], [18, 6], [18, 2]]) marigold(b, x, y);
    b.r(10, 26, 1, 1, '#d9362c');
  }],
  frames: [30, 22, b => {
    b.r(1, 4, 14, 16, 'teakDark').r(3, 6, 10, 12, '#9fc4cf').r(3, 14, 10, 4, 'neemLight').r(5, 10, 3, 3, 'skinA').r(4, 13, 5, 4, 'rani').r(9, 11, 3, 2, 'skinB').r(8, 13, 5, 4, 'indigo').r(5, 9, 3, 1, 'hair').r(9, 10, 3, 1, 'hair');
    b.r(17, 1, 12, 11, 'brass').r(19, 3, 8, 7, '#e9d6a8').o(23, 6, 2, 2, 'skinC').r(21, 8, 5, 2, 'marigold');
    b.r(18, 14, 10, 8, 'teak').r(20, 16, 6, 4, 'indigoLight').r(20, 18, 6, 2, 'neem').p(24, 16, 'marigoldLight');
  }],
  clock: [18, 24, b => {
    b.r(3, 2, 12, 2, 'teak').o(9, 9, 7, 7, 'teakDark').o(9, 9, 5, 5, 'lime').r(9, 5, 1, 5, 'ink').r(9, 9, 3, 1, 'ink').p(9, 5, 'terracotta').p(13, 9, 'ink').p(5, 9, 'ink').p(9, 13, 'ink');
    b.r(6, 16, 7, 6, 'teak').r(9, 16, 1, 4, 'brass').o(9, 20, 1, 1, 'brassLight');
  }],
  rug: [80, 32, b => {
    b.r(1, 1, 78, 30, 'indigo').r(1, 3, 78, 2, 'marigold').r(1, 27, 78, 2, 'marigold').r(1, 7, 78, 1, 'lime').r(1, 24, 78, 1, 'lime').r(1, 9, 78, 14, 'indigoDark');
    for (let x = 5; x < 70; x += 15) { for (let i = 0; i < 6; i++) b.r(x + 5 - i, 10 + i, 1 + i * 2, 1, i < 3 ? 'terracotta' : 'rani').r(x + 5 - i, 21 - i, 1 + i * 2, 1, i < 3 ? 'terracotta' : 'rani'); b.r(x + 4, 15, 3, 2, 'marigoldLight'); }
    for (let y = 2; y < 31; y += 3) b.p(0, y, 'lime').p(79, y, 'lime');
  }],
  floorCushion: [18, 14, b => {
    b.r(2, 2, 14, 9, 'marigold').r(1, 4, 16, 5, 'marigold').r(3, 3, 5, 2, 'marigoldLight').r(2, 10, 14, 2, 'terracotta').o(9, 6, 3, 2, 'rani').p(9, 6, 'lime');
  }],
  floorCushion2: [18, 14, b => {
    b.r(2, 2, 14, 9, 'neem').r(1, 4, 16, 5, 'neem').r(3, 3, 5, 2, 'neemLight').r(2, 10, 14, 2, 'neemDark').o(9, 6, 3, 2, 'lime').p(9, 6, 'marigold');
  }],
  chaiTable: [18, 22, b => {
    b.o(9, 8, 7, 4, 'teakLight').r(2, 8, 15, 2, 'teak').r(4, 12, 2, 8, 'teakDark').r(12, 12, 2, 8, 'teakDark');
    // Two glasses of chai and biscuits.
    for (const x of [4, 9]) b.r(x, 3, 3, 5, '#e9f0ee').r(x, 5, 3, 3, '#c78f4a');
    b.r(12, 7, 4, 2, 'marigoldLight').r(13, 6, 3, 1, '#c78f4a');
  }],
  toran: [50, 16, b => {
    b.line(1, 2, 48, 2, 'teakDark');
    for (let x = 1; x < 48; x += 6) { marigold(b, x, 1); b.r(x + 3, 3, 3, 3, 'neem').r(x + 3, 6, 2, 2, 'neemDark').p(x + 4, 8, 'neemDark').p(x + 3, 3, 'neemLight'); if ((x / 6 | 0) % 2 === 0) { marigold(b, x, 4); marigold(b, x, 7); } }
  }],

  // ---------------- study ----------------
  bookshelf: [34, 44, b => {
    wood(b, 1, 6, 32, 37); b.r(3, 8, 28, 31, 'teakDark');
    const cols = ['#c4623a', 'indigoLight', 'neem', 'marigold', 'rani', 'lime2', 'indigo', '#7a9b9b'];
    for (const [i, y] of [[0, 9], [1, 19], [2, 29]]) {
      let x = 4;
      for (let k = 0; x < 29; k++) { const w = 2 + ((k + i) % 3 === 0 ? 1 : 0), h = 7 + ((k * 3 + i) % 3), c = cols[(k * 3 + i * 5) % cols.length]; b.r(x, y + 9 - h, w, h, c).r(x, y + 11 - h, w, 1, 'brassLight'); x += w + ((k + i * 2) % 7 === 3 ? 3 : 0); }
      b.r(3, y + 9, 28, 1, 'teakLight');
    }
    // A globe and a brass pot on top.
    b.o(10, 3, 3, 2, 'indigoLight').r(8, 2, 2, 2, 'neem').r(11, 3, 2, 1, 'neem').r(8, 6, 5, 1, 'brass').r(22, 2, 6, 4, 'brass').r(23, 2, 1, 4, 'brassLight').r(23, 1, 4, 1, 'brassDark');
  }],
  desk: [50, 36, b => {
    wood(b, 1, 16, 48, 9); b.r(1, 16, 48, 3, 'teakLight');
    wood(b, 3, 25, 12, 10); wood(b, 43, 25, 4, 10); b.r(6, 28, 6, 1, 'brassLight').r(6, 32, 6, 1, 'brassLight');
    // Green-shade lamp, open exercise book, papers, pens in a tumbler.
    b.r(5, 6, 12, 3, 'neem').r(4, 9, 14, 2, 'neemDark').r(6, 6, 4, 1, 'neemLight').r(10, 11, 2, 5, 'brass').r(7, 16, 8, 2, 'brassDark').r(8, 11, 6, 1, 'flame');
    b.r(19, 16, 16, 7, 'white').r(27, 16, 1, 7, 'whiteShade'); for (let y = 17; y < 22; y += 2) b.r(21, y, 5, 1, 'indigoLight').r(29, y, 4, 1, 'indigoLight');
    b.r(37, 12, 5, 6, 'steel').r(37, 12, 1, 6, 'steelLight').line(38, 11, 36, 6, '#d9362c').line(39, 11, 39, 5, 'indigo').line(40, 11, 43, 7, 'marigold');
    b.r(34, 18, 11, 5, 'lime').r(35, 17, 11, 4, 'white').r(37, 19, 6, 1, 'steelDark').line(24, 23, 30, 21, 'ink');
  }],
  plant: [20, 34, b => {
    for (const [x, y] of [[7, 1], [3, 4], [11, 4], [1, 9], [13, 9], [7, 6], [4, 13], [10, 13], [7, 17]]) leaf(b, x + 1, y);
    b.r(9, 10, 1, 14, 'neemDark'); clayPot(b, 4, 21, 12, 12); b.r(6, 26, 8, 1, 'lime');
  }],
  easyChair: [24, 34, b => {
    // Cane-back chair with a cushion.
    wood(b, 4, 3, 16, 17); b.r(6, 5, 12, 13, '#d9b878'); for (let x = 6; x < 18; x += 2) for (let y = 5; y < 18; y += 2) b.p(x, y, '#a67c46').p(x + 1, y + 1, '#ecd29c');
    b.r(3, 19, 18, 7, 'indigo').r(3, 19, 18, 2, 'indigoLight').r(3, 24, 18, 2, 'indigoDark');
    wood(b, 1, 16, 3, 16); wood(b, 20, 16, 3, 16); b.r(5, 26, 14, 2, 'teakDark');
  }],
  studyRug: [50, 18, b => {
    b.r(1, 2, 48, 14, 'terracottaDark').r(3, 4, 44, 10, 'terracotta').r(5, 6, 40, 6, 'lime2');
    for (let x = 8; x < 42; x += 8) b.r(x, 8, 4, 2, 'indigo').r(x + 1, 7, 2, 4, 'indigo');
    for (let y = 3; y < 16; y += 2) b.p(0, y, 'lime').p(49, y, 'lime');
  }],
  map: [36, 26, b => {
    b.r(1, 3, 34, 20, 'teak').r(3, 5, 30, 16, '#9fc4cf');
    b.r(5, 7, 7, 4, 'neemLight').r(8, 11, 4, 3, 'neemLight').r(10, 14, 3, 5, 'neemLight').r(16, 7, 5, 3, 'neemLight').r(17, 10, 5, 7, 'neemLight').r(21, 6, 10, 5, 'neemLight').r(24, 11, 3, 3, 'neemLight').r(27, 15, 5, 3, 'neemLight');
    // London and Delhi, with a thread between them.
    b.line(18, 8, 25, 11, '#d9362c').r(17, 7, 2, 2, '#d9362c').r(25, 11, 2, 2, 'marigold').r(17, 1, 2, 2, 'brass');
  }],
  books: [18, 16, b => {
    for (const [y, x, w, c] of [[11, 2, 14, 'indigo'], [8, 3, 12, 'terracotta'], [5, 2, 13, 'neem'], [2, 5, 9, 'marigold']]) b.r(x, y, w, 3, c).r(x + w - 3, y, 2, 3, 'lime').r(x + 2, y + 1, 4, 1, 'brassLight');
  }],
  post: [8, 34, b => {
    b.r(2, 1, 4, 32, 'teak').r(2, 1, 1, 32, 'teakLight').r(5, 1, 1, 32, 'teakDark').r(1, 1, 6, 3, 'teakLight').r(1, 29, 6, 4, 'teakDark').r(1, 8, 6, 1, 'brass').r(1, 24, 6, 1, 'brass');
  }],

  // ---------------- courtyard and garden ----------------
  hanging: [22, 30, b => {
    // A money plant in a hanging clay pot.
    b.line(11, 0, 4, 12, 'teakDark').line(11, 0, 17, 12, 'teakDark').r(10, 0, 2, 3, 'brass');
    for (const [x, y] of [[5, 7], [12, 8], [8, 6], [1, 15], [15, 16], [2, 21], [16, 23]]) leaf(b, x, y, 'neemLight', 'neem', '#b7d676');
    clayPot(b, 4, 11, 14, 10); b.r(6, 16, 10, 1, 'lime');
  }],
  niche: [20, 26, b => {
    // A small arched niche in the wall with a lamp in it.
    b.r(2, 7, 16, 17, 'terracotta').r(4, 3, 12, 4, 'terracotta').r(6, 1, 8, 2, 'terracotta').r(4, 8, 12, 14, 'teakDark').r(6, 5, 8, 3, 'teakDark');
    b.r(7, 18, 6, 2, 'terracottaLight').r(8, 20, 4, 1, 'terracotta').r(9, 14, 2, 4, 'marigold').r(9, 16, 2, 2, 'flame').r(2, 23, 16, 2, 'lime');
  }],
  tulsi: [24, 38, b => {
    // Tulsi on its painted brick stand.
    for (const [x, y] of [[9, 1], [5, 4], [13, 4], [3, 8], [9, 7], [15, 8], [6, 11], [12, 11]]) leaf(b, x, y);
    b.p(11, 0, '#8a5a8a').p(6, 3, '#8a5a8a').p(17, 5, '#8a5a8a').r(11, 8, 1, 9, 'teakDark');
    b.r(4, 16, 16, 3, 'lime').r(4, 18, 16, 1, 'lime3');
    b.r(6, 19, 12, 13, 'terracotta').r(6, 19, 2, 13, 'terracottaLight').r(15, 19, 3, 13, 'terracottaDark');
    b.r(9, 22, 6, 7, 'lime').r(10, 23, 4, 5, 'terracotta').r(11, 24, 2, 1, 'marigoldLight').r(11, 25, 2, 2, 'brass').p(12, 23, 'flame');
    b.r(3, 32, 18, 3, 'lime').r(3, 34, 18, 1, 'lime3').r(2, 35, 20, 2, 'terracottaDark');
  }],
  rangoli: [48, 34, b => {
    const petal = (cx, cy, c, d) => b.o(cx, cy, 4, 3, c).o(cx, cy, 2, 1, d);
    b.o(24, 16, 17, 12, 'lime').o(24, 16, 16, 11, 'rani').o(24, 16, 13, 9, 'marigold').o(24, 16, 10, 7, 'lime').o(24, 16, 8, 5, 'neem');
    for (const [x, y] of [[24, 4], [24, 28], [7, 16], [41, 16]]) petal(x, y, 'marigoldLight', '#d9362c');
    for (const [x, y] of [[12, 7], [36, 7], [12, 25], [36, 25]]) petal(x, y, '#f27ba5', 'lime');
    b.o(24, 16, 4, 3, 'indigoLight').o(24, 16, 2, 1, 'marigoldLight').p(24, 16, '#d9362c');
    for (const [x, y] of [[24, 0], [24, 32], [2, 16], [45, 16], [5, 7], [42, 7], [5, 25], [42, 25], [16, 2], [31, 2], [16, 30], [31, 30]]) b.r(x, y, 2, 1, 'white');
  }, false],
  carrom: [36, 32, b => {
    wood(b, 1, 2, 34, 23); b.r(1, 2, 34, 2, 'teakLight').r(4, 5, 28, 17, '#f0cf93').r(7, 8, 22, 11, '#f0cf93');
    b.r(7, 7, 22, 1, 'teak').r(7, 19, 22, 1, 'teak').r(6, 8, 1, 11, 'teak').r(29, 8, 1, 11, 'teak');
    for (const [x, y] of [[4, 5], [29, 5], [4, 19], [29, 19]]) b.r(x, y, 3, 3, 'ink');
    b.o(18, 13, 5, 3, '#e3b877');
    for (const [x, y, c] of [[17, 12, '#d9233c'], [14, 11, 'ink'], [21, 14, 'ink'], [20, 10, 'white'], [15, 15, 'white'], [23, 12, 'ink'], [12, 13, 'white']]) b.r(x, y, 2, 2, c);
    b.r(17, 20, 3, 2, 'marigold');
    wood(b, 4, 25, 3, 6); wood(b, 29, 25, 3, 6);
  }],
  moodha: [16, 18, b => {
    // Woven cane stool.
    b.o(8, 4, 6, 3, '#e3c084').o(8, 4, 4, 2, '#c9a05a');
    b.r(3, 6, 11, 3, '#b98a48').r(5, 9, 7, 3, '#a5763a').r(3, 12, 11, 3, '#b98a48');
    for (let x = 3; x < 14; x += 2) b.line(x, 7, x + 1, 14, '#e3c084');
    b.r(4, 9, 9, 1, 'indigo').r(3, 15, 11, 2, 'teakDark');
  }],
  jhoola: [52, 46, b => {
    wood(b, 1, 2, 50, 4); wood(b, 2, 6, 4, 38); wood(b, 46, 6, 4, 38); b.r(1, 43, 6, 2, 'teakDark').r(45, 43, 6, 2, 'teakDark');
    for (let y = 6; y < 27; y += 2) for (const x of [10, 41]) b.p(x, y, 'brassLight').p(x, y + 1, 'brassDark');
    // Seat with a back rail and cushions.
    wood(b, 8, 25, 36, 4); b.r(10, 27, 32, 6, 'rani').r(10, 27, 32, 2, '#d8517f'); for (let x = 13; x < 41; x += 6) b.p(x, 30, 'marigoldLight').p(x + 1, 31, 'lime');
    b.r(11, 22, 8, 6, 'marigold').r(12, 23, 3, 2, 'marigoldLight').r(33, 22, 8, 6, 'neem').r(34, 23, 3, 2, 'neemLight');
    wood(b, 8, 32, 36, 4); b.r(9, 3, 3, 3, 'brass').r(40, 3, 3, 3, 'brass');
    for (let x = 8; x < 44; x += 4) { marigold(b, x, 4); }
  }],
  diyaLedge: [50, 22, b => {
    b.r(1, 9, 48, 5, 'lime').r(1, 9, 48, 2, '#fff8e6').r(1, 14, 48, 7, 'terracotta').r(1, 14, 48, 1, 'terracottaDark').r(1, 19, 48, 2, 'terracottaDark');
    for (let x = 4; x < 46; x += 8) b.r(x, 16, 4, 1, 'lime').p(x + 1, 17, 'lime').p(x + 2, 17, 'lime');
    for (let i = 0; i < 8; i++) { const x = 2 + i * 6; b.r(x, 7, 5, 2, 'terracotta').r(x + 1, 9, 3, 1, 'terracottaDark').r(x, 7, 5, 1, 'terracottaLight').p(x + 2, 6, 'ink'); }
  }],
  charpai: [50, 34, b => {
    // Woven rope cot.
    wood(b, 1, 3, 48, 3); wood(b, 1, 23, 48, 4);
    b.r(2, 6, 46, 17, '#e3c996');
    for (let x = 2; x < 48; x += 4) for (let y = 6; y < 23; y += 4) b.r(x, y, 2, 2, '#c9a468').r(x + 2, y + 2, 2, 2, '#c9a468').p(x, y, '#f3dfb4');
    for (const x of [1, 46]) { wood(b, x, 1, 3, 32); b.r(x, 1, 3, 2, 'brass'); }
    b.r(5, 7, 12, 9, 'indigo').r(6, 8, 10, 7, 'indigoLight').r(8, 10, 6, 3, 'lime');
  }],
  potHibiscus: [18, 26, b => {
    for (const [x, y] of [[6, 2], [2, 6], [10, 6], [6, 9], [1, 11], [11, 11]]) leaf(b, x, y);
    for (const [x, y] of [[3, 3], [11, 4], [7, 10]]) b.r(x, y, 3, 3, '#d9362c').p(x + 1, y + 1, 'marigoldLight').p(x + 1, y - 1, '#f06a5c');
    clayPot(b, 3, 15, 12, 10);
  }],
  potMarigold: [18, 24, b => {
    for (const [x, y] of [[5, 6], [1, 9], [10, 9], [6, 10]]) leaf(b, x, y);
    for (const [x, y] of [[3, 4], [8, 2], [12, 6], [7, 7]]) marigold(b, x, y);
    clayPot(b, 3, 13, 12, 10); b.r(5, 18, 8, 1, 'lime');
  }],
  potMoney: [18, 24, b => {
    for (const [x, y] of [[6, 4], [2, 6], [10, 7], [1, 11], [12, 12], [5, 9], [8, 10]]) leaf(b, x, y, 'neemLight', 'neem', '#b7d676');
    clayPot(b, 4, 13, 10, 10);
  }],
  pickleJars: [36, 24, b => {
    for (const [x, c] of [[2, 'marigold'], [20, '#c23a12']]) {
      b.r(x + 2, 7, 11, 2, 'lime').r(x, 9, 15, 12, 'white').r(x, 9, 2, 12, '#fffaf0').r(x + 11, 9, 4, 12, 'whiteShade').r(x, 14, 15, 5, '#a8652c').r(x + 2, 15, 9, 3, c);
      b.r(x + 1, 3, 13, 5, '#d9362c').r(x + 3, 1, 9, 2, '#d9362c').r(x + 2, 6, 11, 1, 'marigoldLight').p(x + 4, 3, 'lime').p(x + 9, 4, 'lime');
    }
  }],
  washing: [52, 38, b => {
    b.r(1, 3, 3, 34, 'teakDark').r(48, 3, 3, 34, 'teakDark').line(3, 5, 26, 8, 'ink').line(26, 8, 48, 5, 'ink');
    // A saree, a small shirt and a towel drying.
    b.r(6, 7, 13, 25, 'rani').r(6, 7, 3, 25, '#d8517f').r(6, 27, 13, 2, 'brass').r(16, 7, 3, 25, 'raniDark');
    b.r(23, 9, 11, 11, 'steelLight').r(21, 9, 15, 4, 'steelLight').r(28, 9, 1, 10, 'steel').r(27, 9, 3, 2, 'indigo');
    b.r(39, 7, 8, 18, 'marigold').r(39, 10, 8, 2, 'lime').r(39, 20, 8, 2, 'lime');
    for (const x of [7, 16, 23, 33, 40, 45]) b.r(x, 6, 2, 3, 'indigoLight');
  }],
  cat: [18, 14, b => {
    b.o(8, 9, 6, 3, 'marigold').r(5, 7, 2, 2, 'terracotta').r(9, 7, 2, 2, 'terracotta').o(13, 7, 3, 3, 'marigold').p(11, 3, 'marigold').p(11, 4, 'marigold').p(15, 3, 'marigold').p(15, 4, 'marigold').r(12, 7, 1, 1, 'ink').r(15, 7, 1, 1, 'ink').p(13, 9, 'lime').r(1, 10, 4, 2, 'terracotta').p(1, 9, 'terracotta').r(10, 11, 5, 1, 'lime');
  }],
  bicycle: [36, 26, b => {
    const wheel = x => { b.o(x, 18, 7, 7, 'ink'); b.o(x, 18, 5, 5, 'steel'); b.o(x, 18, 4, 4, 'stone'); b.line(x - 4, 18, x + 4, 18, 'steelDark').line(x, 14, x, 22, 'steelDark').p(x, 18, 'ink'); };
    wheel(8); wheel(27);
    b.line(8, 18, 14, 9, '#2f7a6a').line(14, 9, 24, 9, '#2f7a6a').line(24, 9, 27, 18, '#2f7a6a').line(14, 9, 18, 18, '#2f7a6a').line(8, 18, 18, 18, '#2f7a6a').line(18, 18, 24, 9, '#2f7a6a');
    b.r(11, 6, 6, 2, 'teakDark').r(22, 4, 2, 5, 'steelDark').r(22, 3, 6, 2, 'ink').r(28, 7, 7, 6, '#b98a48').line(29, 8, 33, 12, '#e3c084').r(2, 9, 8, 2, 'steelDark');
  }],
  tree: [56, 66, b => {
    b.r(24, 38, 8, 24, 'teak').r(24, 38, 2, 24, 'teakLight').r(30, 38, 2, 24, 'teakDark').line(24, 44, 17, 36, 'teak').line(31, 42, 39, 34, 'teak');
    b.o(28, 22, 22, 17, 'neemDark').o(16, 28, 13, 10, 'neemDark').o(41, 29, 12, 10, 'neemDark').o(28, 20, 20, 15, 'neem').o(15, 27, 11, 8, 'neem').o(42, 28, 10, 8, 'neem');
    for (let i = 0; i < 46; i++) { const x = 8 + (i * 17) % 40, y = 8 + (i * 11) % 27; b.r(x, y, 3, 1, i % 3 ? 'neemLight' : 'neemDark').p(x + 1, y + 1, i % 3 ? 'neemLight' : 'neemDark'); }
  }],
  bush: [26, 18, b => {
    b.o(8, 11, 7, 5, 'neemDark').o(17, 10, 8, 6, 'neem').o(13, 8, 6, 5, 'neem');
    for (const [x, y] of [[7, 8], [15, 5], [19, 11], [11, 12]]) b.r(x, y, 2, 2, '#f27ba5').p(x, y, '#ffd0e0');
  }],
  auto: [54, 42, b => {
    // Auto rickshaw, facing left: one small front wheel, a sloping nose, a soft hood and an open side.
    // Black soft hood with a yellow edge, sagging a little at the back.
    b.r(18, 3, 28, 2, '#4a3a3e').r(14, 5, 36, 6, '#2e2226').r(48, 8, 3, 14, '#2e2226').r(20, 4, 18, 1, '#6a565c').r(14, 10, 36, 2, 'marigoldLight');
    // Windscreen, slanting down to the nose.
    for (let i = 0; i < 12; i++) b.r(15 - Math.round(i * .6), 12 + i, 3, 1, '#2e2226').r(18 - Math.round(i * .6), 12 + i, 5, 1, i < 10 ? '#bfe3e8' : 'marigoldLight');
    b.line(17, 13, 14, 19, 'white');
    // Open side: the dark inside, the driver's seat, the red passenger bench.
    b.r(23, 12, 25, 16, '#5a454c').r(24, 20, 4, 8, '#2e2226').r(23, 18, 6, 3, '#2e2226').r(36, 17, 11, 7, '#c9362c').r(36, 17, 11, 2, '#e8655a').r(35, 24, 13, 3, '#a82320');
    b.r(31, 12, 2, 16, 'marigoldLight').r(30, 21, 4, 1, 'steelLight');
    // Sloping green nose with a headlamp, low floor, high back.
    for (let i = 0; i < 9; i++) b.r(9 - i, 23 + i, 14 + i, 1, 'neem');
    b.r(9, 23, 8, 2, 'neemLight').r(4, 27, 4, 3, 'flame').r(5, 27, 2, 1, 'white');
    b.r(23, 28, 27, 6, 'neem').r(23, 28, 27, 2, 'marigoldLight').r(34, 25, 3, 4, 'neem').r(47, 22, 4, 12, 'neem').r(48, 25, 3, 3, '#d9362c').r(23, 33, 14, 2, 'neemDark');
    // Mudguard and one front wheel; a bigger wheel at the back.
    b.r(5, 32, 11, 2, 'neemDark').o(10, 37, 3, 3, 'ink').o(10, 37, 1, 1, 'steel');
    b.o(42, 35, 5, 5, 'ink').o(42, 35, 2, 2, 'steel').r(36, 29, 13, 2, 'neemDark');
  }],
  scooter: [34, 26, b => {
    for (const x of [7, 26]) b.o(x, 20, 4, 4, 'ink').o(x, 20, 1, 1, 'steel');
    b.r(3, 12, 13, 7, '#2a8b8b').r(2, 14, 2, 5, '#2a8b8b').r(14, 17, 10, 3, '#2a8b8b').r(23, 8, 4, 12, '#2a8b8b').r(4, 13, 6, 2, '#5ab8b0').r(5, 9, 11, 3, 'teakDark').r(21, 5, 9, 3, 'ink').r(27, 8, 2, 4, 'steelLight');
  }],
  gatePost: [16, 30, b => {
    b.r(2, 7, 12, 21, 'lime').r(11, 7, 3, 21, 'lime3').r(1, 4, 14, 4, 'terracotta').r(1, 4, 14, 2, 'terracottaLight').r(5, 1, 6, 3, 'terracottaDark').r(1, 25, 14, 4, 'terracottaDark').r(5, 12, 6, 8, 'neem').r(6, 13, 4, 6, 'lime').r(7, 15, 2, 2, 'marigold');
  }],
  gateLeaf: [18, 24, b => {
    b.r(1, 4, 16, 3, 'indigo').r(1, 18, 16, 3, 'indigo').r(1, 4, 16, 1, 'indigoLight');
    for (let x = 2; x < 17; x += 4) b.r(x, 2, 2, 21, 'indigo').p(x, 2, 'brassLight').p(x + 1, 1, 'brass');
    b.o(8, 12, 3, 3, 'brass').o(8, 12, 1, 1, 'indigoDark');
  }],
  nameplate: [38, 16, b => {
    b.r(1, 1, 36, 14, 'brass').r(1, 1, 36, 1, 'brassLight').r(1, 14, 36, 1, 'brassDark');
  }],
  radio: [20, 30, b => {
    // A wooden radio with a cloth front, on its own small table.
    b.r(2, 18, 16, 3, 'teakLight').r(2, 20, 16, 1, 'teak').r(3, 21, 2, 8, 'teakDark').r(15, 21, 2, 8, 'teakDark');
    b.r(2, 6, 16, 12, 'teak').r(2, 6, 16, 2, 'teakLight').r(2, 16, 16, 2, 'teakDark');
    b.r(4, 9, 8, 7, 'lime3'); for (let x = 5; x < 12; x += 2) b.r(x, 9, 1, 7, 'teakDark');
    b.r(13, 9, 4, 2, 'lime').p(15, 9, '#d9362c').o(15, 14, 1, 1, 'brass').line(14, 5, 17, 1, 'steelDark');
  }],
  parcel: [16, 16, b => {
    b.r(3, 6, 10, 8, 'rani').r(2, 5, 12, 3, 'rani').r(7, 5, 2, 9, 'marigoldLight').r(2, 6, 12, 1, 'marigoldLight').r(5, 2, 2, 3, 'marigoldLight').r(9, 2, 2, 3, 'marigoldLight').r(7, 3, 2, 2, 'brass').r(11, 9, 3, 3, 'lime');
  }],
  phoneTable: [20, 28, b => {
    // Small teak table with the family phone standing on it.
    b.r(2, 14, 16, 4, 'teakLight').r(2, 17, 16, 2, 'teak').r(3, 19, 3, 8, 'teakDark').r(14, 19, 3, 8, 'teakDark').r(5, 23, 10, 1, 'teak');
    b.r(3, 13, 14, 2, 'white').p(4, 15, 'white').p(8, 15, 'white').p(12, 15, 'white');
    b.r(6, 2, 8, 12, '#2e2a38').r(7, 3, 6, 9, 'indigoLight').r(8, 4, 3, 2, 'lime').r(9, 7, 3, 2, 'neemLight').p(9, 13, 'steel');
  }],
  newspaper: [18, 11, b => {
    b.r(1, 2, 16, 8, 'white').r(9, 2, 8, 8, '#e9e2d2').r(2, 3, 6, 2, 'ink').r(2, 6, 3, 3, 'steelDark').r(6, 6, 2, 1, 'ink').r(6, 8, 2, 1, 'ink').r(10, 3, 6, 1, 'ink').r(10, 5, 6, 1, 'steelDark').r(10, 7, 4, 1, 'steelDark');
  }],

  // ---------------- things the family can put down (Decorate) ----------------
  d_rangoli: [18, 18, b => {
    b.o(9, 9, 7, 7, 'rani').o(9, 9, 5, 5, 'marigold').o(9, 9, 3, 3, 'lime').o(9, 9, 1, 1, '#d9362c');
    for (const [x, y] of [[9, 1], [9, 17], [1, 9], [17, 9], [3, 3], [15, 3], [3, 15], [15, 15]]) b.p(x, y, 'white');
    for (const [x, y] of [[9, 4], [9, 14], [4, 9], [14, 9]]) b.p(x, y, 'neem');
  }, false],
  d_diya: [16, 16, b => {
    b.r(2, 9, 12, 2, 'terracottaLight').r(3, 11, 10, 2, 'terracotta').r(5, 13, 6, 1, 'terracottaDark').p(1, 8, 'terracottaLight').r(7, 7, 2, 2, 'ink').r(7, 3, 2, 4, 'marigold').r(7, 4, 2, 2, 'flame').p(7, 2, 'marigold');
  }],
  d_plant: [18, 24, b => {
    for (const [x, y] of [[6, 2], [2, 6], [10, 6], [5, 9], [9, 10]]) leaf(b, x, y);
    b.r(3, 14, 12, 3, 'indigoLight').r(4, 17, 10, 5, 'indigo').r(4, 17, 2, 5, 'indigoLight').r(5, 19, 8, 1, 'lime');
  }],
  d_cushion: [18, 14, b => {
    b.r(2, 2, 14, 9, 'rani').r(1, 4, 16, 5, 'rani').r(3, 3, 5, 2, '#d8517f').r(2, 10, 14, 2, 'raniDark').o(9, 6, 3, 2, 'marigoldLight').p(9, 6, 'indigo');
    for (const [x, y] of [[1, 2], [16, 2], [1, 11], [16, 11]]) b.p(x, y, 'brass');
  }],
  d_frame: [18, 20, b => {
    b.r(2, 2, 14, 15, 'brass').r(2, 2, 14, 1, 'brassLight').r(4, 4, 10, 11, '#9fc4cf').r(4, 11, 10, 4, 'neemLight').r(7, 7, 4, 4, 'skinA').r(7, 6, 4, 2, 'hair').r(6, 11, 6, 4, 'marigold').r(7, 18, 4, 1, 'brassDark');
  }],
  d_garland: [34, 16, b => {
    for (let i = 0; i < 11; i++) { const x = 1 + i * 3, y = 2 + Math.round(Math.sin(i / 10 * Math.PI) * 7); i % 2 ? marigold(b, x, y) : b.r(x, y, 3, 3, 'lime').p(x + 1, y + 1, 'marigold'); }
    b.r(1, 5, 2, 7, 'neem').r(31, 5, 2, 7, 'neem').r(1, 1, 2, 1, 'brass').r(31, 1, 2, 1, 'brass');
  }],
  d_lantern: [18, 30, b => {
    // Paper kandeel with tassels.
    b.r(8, 1, 1, 3, 'ink').r(6, 4, 6, 2, 'brass').r(3, 6, 12, 3, 'marigold').r(1, 9, 16, 7, 'rani').r(3, 16, 12, 3, 'marigold').r(6, 19, 6, 2, 'brass');
    b.r(5, 10, 8, 5, 'flame').r(7, 11, 4, 3, 'lime').r(1, 12, 16, 1, 'brassLight');
    for (const x of [4, 8, 12]) b.r(x, 21, 2, 6, 'neem').p(x, 27, 'marigold').p(x + 1, 28, 'marigold');
  }],
  d_kite: [20, 26, b => {
    for (let i = 0; i <= 8; i++) b.r(9 - i, 1 + i, 1 + i * 2, 1, i < 5 ? '#d9362c' : 'marigoldLight');
    for (let i = 1; i <= 8; i++) b.r(1 + i, 9 + i, 17 - i * 2, 1, 'indigoLight');
    b.r(9, 1, 1, 17, 'ink').r(1, 9, 17, 1, 'ink').line(9, 18, 6, 21, 'teakDark').line(6, 21, 11, 24, 'teakDark').r(5, 20, 3, 2, 'rani').r(10, 22, 3, 2, 'neem');
  }],
};

// Detail that only exists at 32px. `at` turns a point of the small drawing into a point here.
// Many small leaves, lighter towards the top left.
function foliage(b, cx, cy, rx, ry, n) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + .5) / n);
    const x = Math.round(cx + Math.cos(a) * r * rx), y = Math.round(cy + Math.sin(a) * r * ry);
    const light = (x - cx) / rx + (y - cy) / ry, c = light < -.5 ? '#a9cc6e' : light < .35 ? 'neemLight' : 'neemDark';
    b.r(x - 2, y - 1, 5, 3, 'neem').r(x - 1, y - 2, 3, 1, c).r(x - 2, y - 1, 4, 1, c).p(x + 2, y + 1, 'neemDark');
  }
}
const DETAIL = {
  // Letters drawn straight at full size, so they stay crisp.
  nameplate: b => {
    const glyph = { G: ['01110', '10000', '10111', '10001', '01110'], H: ['10001', '10001', '11111', '10001', '10001'], A: ['01110', '10001', '11111', '10001', '10001'], R: ['11110', '10001', '11110', '10010', '10001'] };
    [...'GHAR'].forEach((ch, i) => glyph[ch].forEach((row, j) => [...row].forEach((v, k) => v === '1' && b.r(11 + i * 14 + k * 2, 7 + j * 4 - j, 3, 3, 'ink'))));
  },
  tree: b => foliage(b, 56, 44, 44, 32, 190),
  bush: b => { foliage(b, 26, 20, 20, 12, 46); for (const [x, y] of [[16, 17], [31, 11], [39, 23], [23, 25]]) b.r(x, y, 3, 3, '#f27ba5').p(x + 1, y + 1, '#ffe08a'); },
  tv: b => {
    b.r(22, 30, 3, 14, '#3a485f').r(25, 30, 8, 2, '#53667f').r(61, 44, 6, 2, '#46566e').r(58, 47, 9, 2, '#3a485f');
    for (let y = 56; y < 61; y += 2) b.r(77, y, 5, 1, '#3e2314');
    for (const x of [28, 40, 52, 64]) b.p(x, 23, '#cfc6bd').p(x + 1, 24, '#cfc6bd');
  },
  diwan: b => {
    for (let x = 14; x < 90; x += 11) for (const y of [34, 42]) { const ox = (y === 42) * 5; b.r(x + ox, y, 2, 2, '#ffc648').p(x + ox - 2, y + 1, '#f8edd2').p(x + ox + 3, y + 1, '#f8edd2').p(x + ox, y - 2, '#f8edd2').p(x + ox + 1, y + 3, '#f8edd2'); }
    for (let x = 6; x < 92; x += 4) b.p(x, 59, '#f7d470');
  },
  counter: b => {
    for (let x = 6; x < 186; x += 7) b.p(x, 24 + (x % 3) * 2, '#d2b684').p(x + 3, 28, '#fff8e6');
    for (let i = 0; i < 6; i++) { const x = 8 + i * 32; b.r(x + 2, 47, 18, 1, '#a9cc7a').r(x + 2, 47, 1, 10, '#a9cc7a').r(x + 8, 52, 8, 2, '#f7d470').r(x + 8, 54, 8, 1, '#9b6a18'); }
  },
  rug: b => { for (let y = 4; y < 62; y += 3) for (let x = 4 + (y % 2) * 2; x < 156; x += 6) b.p(x, y, 'rgba(248,237,210,.16)'); },
  bookshelf: b => { for (const y of [24, 44, 64]) for (let x = 11; x < 56; x += 6) b.r(x, y, 2, 1, '#f8edd2'); },
  charpai: b => { for (let y = 14; y < 44; y += 4) for (let x = 6; x < 94; x += 4) b.p(x, y, '#a67c46'); },
  carrom: b => { b.r(16, 16, 40, 1, '#c98a50').r(12, 12, 48, 1, '#fde3b4'); },
  dadaPhoto: b => { b.r(18, 13, 4, 1, '#ffffff').r(17, 20, 2, 2, '#3b2418').r(24, 20, 2, 2, '#3b2418'); },
};

const cache = new Map();
// Drawn small, then remastered to the house's 32px scale with its own native details on top.
export function prop(name) {
  if (!cache.has(name)) {
    const [w, h, fn, inked = true] = DRAW[name];
    cache.set(name, remaster(make(w, h, fn), inked, DETAIL[name]));
  }
  return cache.get(name);
}
export const PROP_NAMES = Object.keys(DRAW);
