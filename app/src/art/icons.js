// Icons in the same ink and palette as the house, 32px after remastering.
import { make } from './draw.js';
import { remaster } from './remaster.js';

const DRAW = {
  radio: b => b.r(1, 5, 14, 9, 'teak').r(1, 5, 14, 2, 'teakLight').r(3, 8, 6, 4, 'lime').r(3, 9, 6, 1, 'teakDark').r(3, 11, 6, 1, 'teakDark').r(10, 8, 4, 4, 'brass').p(11, 9, 'brassLight').line(9, 4, 14, 1, 'steelDark'),
  eye: b => b.r(4, 4, 8, 8, 'lime').r(2, 6, 12, 4, 'lime').r(1, 7, 14, 2, 'lime').r(6, 5, 4, 6, 'indigo').r(7, 7, 2, 2, 'ink').p(7, 6, 'white'),
  tv: b => b.r(2, 4, 12, 10, 'teak').r(3, 5, 8, 7, 'indigoLight').r(4, 6, 3, 1, 'steelLight').p(12, 6, 'brassLight').p(12, 9, 'brassLight').line(7, 3, 4, 1, 'ink').line(8, 3, 11, 1, 'ink'),
  pot: b => b.r(3, 7, 10, 7, 'steel').r(3, 7, 2, 7, 'steelLight').r(11, 7, 2, 7, 'steelDark').r(2, 5, 12, 2, 'steelLight').r(7, 3, 2, 2, 'ink').r(1, 8, 2, 2, 'ink').r(13, 8, 2, 2, 'ink').p(5, 1, 'steelDark').p(11, 2, 'steelDark').p(12, 1, 'steelDark'),
  study: b => b.r(2, 3, 6, 10, 'lime').r(8, 3, 6, 10, 'lime2').r(1, 4, 1, 10, 'indigo').r(14, 4, 1, 10, 'indigo').r(2, 13, 12, 1, 'indigo').r(7, 3, 2, 10, 'teakDark').r(3, 5, 3, 1, 'indigoLight').r(3, 7, 3, 1, 'indigoLight').r(10, 5, 3, 1, 'indigoLight').r(10, 7, 3, 1, 'indigoLight').r(10, 9, 3, 1, 'indigoLight'),
  home: b => b.r(3, 8, 10, 6, 'lime').r(7, 10, 3, 4, 'teak').r(1, 7, 14, 2, 'terracotta').r(3, 5, 10, 2, 'terracotta').r(5, 3, 6, 2, 'terracottaLight').r(7, 2, 2, 1, 'terracottaLight').p(4, 10, 'marigold').p(11, 10, 'marigold'),
  mic: b => b.r(6, 1, 4, 8, 'brassLight').r(8, 1, 2, 8, 'brass').r(3, 7, 2, 3, 'lime').r(11, 7, 2, 3, 'lime').r(4, 10, 8, 2, 'lime').r(7, 12, 2, 2, 'lime').r(4, 14, 8, 1, 'lime'),
  keyboard: b => b.r(1, 4, 14, 9, 'lime').r(3, 6, 2, 2, 'teak').r(7, 6, 2, 2, 'teak').r(11, 6, 2, 2, 'teak').r(4, 10, 8, 1, 'teak'),
  send: b => b.r(1, 6, 9, 4, 'lime').r(9, 3, 2, 10, 'lime').r(11, 5, 2, 6, 'lime').r(13, 7, 2, 2, 'lime'),
  phone: b => b.r(3, 1, 4, 5, 'neem').r(4, 5, 3, 3, 'neem').r(5, 7, 3, 3, 'neem').r(7, 9, 4, 3, 'neem').r(10, 10, 5, 4, 'neem').r(3, 1, 1, 5, 'neemLight'),
  voice: b => [[1, 6, 4], [4, 3, 10], [7, 1, 14], [10, 4, 8], [13, 6, 4]].forEach(([x, y, h]) => b.r(x, y, 2, h, 'rani')),
  recipe: b => b.r(3, 1, 10, 14, 'lime').r(3, 1, 10, 3, 'marigold').r(5, 6, 6, 1, 'teak').r(5, 8, 6, 1, 'teak').r(5, 10, 4, 1, 'teak').r(5, 12, 5, 1, 'teak'),
  chat: b => b.r(1, 2, 14, 9, 'lime').r(3, 11, 3, 2, 'lime').r(3, 13, 1, 1, 'lime').r(4, 5, 2, 2, 'teak').r(7, 5, 2, 2, 'teak').r(10, 5, 2, 2, 'teak'),
  soundOn: b => b.r(1, 6, 3, 4, 'lime').r(4, 4, 2, 8, 'lime').r(6, 2, 2, 12, 'lime').r(10, 5, 1, 6, 'brassLight').r(12, 3, 1, 10, 'brassLight'),
  soundOff: b => b.r(1, 6, 3, 4, 'lime').r(4, 4, 2, 8, 'lime').r(6, 2, 2, 12, 'lime').line(10, 5, 15, 10, 'terracottaLight').line(15, 5, 10, 10, 'terracottaLight'),
  prank: b => b.r(2, 9, 12, 6, 'rani').r(2, 9, 12, 1, 'raniDark').r(7, 9, 2, 6, 'marigoldLight').line(8, 8, 6, 6, 'steelDark').line(6, 6, 9, 4, 'steelDark').r(6, 0, 5, 4, 'marigold').r(7, 1, 1, 1, 'ink').r(9, 1, 1, 1, 'ink').r(7, 3, 3, 1, 'terracottaDark'),
  sliders: b => b.r(2, 3, 12, 2, 'lime').r(2, 7, 12, 2, 'lime').r(2, 11, 12, 2, 'lime').r(9, 2, 3, 4, 'marigold').r(4, 6, 3, 4, 'marigold').r(8, 10, 3, 4, 'marigold'),
  quiet: b => b.r(5, 3, 6, 2, 'lime').r(4, 5, 8, 6, 'lime').r(2, 11, 12, 2, 'lime').r(7, 13, 2, 2, 'lime').line(2, 2, 14, 14, 'terracottaLight'),
  person: b => b.r(5, 1, 6, 6, 'skinA').r(5, 1, 6, 2, 'hair').r(3, 8, 10, 7, 'indigoLight').r(6, 4, 1, 1, 'ink').r(9, 4, 1, 1, 'ink'),
  people: b => b.r(2, 3, 5, 5, 'skinA').r(2, 3, 5, 2, 'hair').r(1, 9, 7, 5, 'rani').r(9, 1, 5, 5, 'skinB').r(9, 1, 5, 2, 'grey').r(8, 7, 7, 7, 'indigoLight'),
  brush: b => b.line(13, 2, 7, 8, 'teakLight').line(14, 3, 8, 9, 'teak').r(4, 8, 4, 4, 'steel').r(2, 11, 4, 3, 'rani').r(1, 13, 3, 2, 'rani').p(12, 12, 'marigold').r(10, 13, 3, 2, 'marigold'),
  close: b => { for (let i = 0; i < 9; i++) b.r(3 + i, 3 + i, 2, 2, 'ink').r(11 - i, 3 + i, 2, 2, 'ink'); },
  next: b => b.r(2, 3, 2, 10, 'lime').r(4, 4, 2, 8, 'lime').r(6, 5, 2, 6, 'lime').r(8, 7, 2, 2, 'lime').r(12, 3, 2, 10, 'lime'),
  stop: b => b.r(3, 3, 10, 10, 'lime'),
  play: b => b.r(4, 2, 2, 12, 'lime').r(6, 3, 2, 10, 'lime').r(8, 5, 2, 6, 'lime').r(10, 6, 2, 4, 'lime').r(12, 7, 2, 2, 'lime'),
  photo: b => b.r(1, 4, 14, 10, 'steel').r(5, 2, 6, 2, 'steelDark').r(5, 6, 6, 6, 'indigoDark').r(6, 7, 4, 4, 'indigoLight').p(6, 7, 'white').r(12, 5, 2, 2, 'marigold'),
  check: b => b.line(2, 8, 6, 12, 'neem').line(2, 9, 6, 13, 'neem').line(6, 12, 13, 3, 'neem').line(6, 13, 13, 4, 'neem'),
  chai: b => b.r(4, 6, 7, 8, 'steelLight').r(5, 8, 5, 5, '#c78f4a').r(11, 8, 2, 4, 'steelLight').p(6, 3, 'steelDark').p(7, 2, 'steelDark').p(9, 4, 'steelDark').p(9, 1, 'steelDark').r(3, 14, 10, 1, 'teak'),
  ladle: b => b.line(13, 1, 8, 8, 'steelDark').line(14, 2, 9, 9, 'steel').r(2, 8, 8, 2, 'steelLight').r(3, 10, 6, 3, 'steel').r(4, 13, 4, 1, 'steelDark').r(3, 9, 6, 1, 'marigold'),
  book: b => b.r(2, 3, 12, 11, 'indigo').r(2, 3, 2, 11, 'indigoDark').r(5, 12, 9, 2, 'lime').r(6, 5, 6, 2, 'brassLight').r(6, 8, 4, 1, 'indigoLight'),
  watch: b => b.r(1, 3, 14, 10, 'teak').r(3, 5, 10, 6, 'indigoLight').r(6, 6, 2, 4, 'marigoldLight').r(8, 7, 2, 2, 'marigoldLight').r(5, 13, 6, 2, 'teakDark'),
  moon: b => b.o(8, 8, 6, 6, 'marigoldLight').o(11, 6, 4, 4, 'indigoDark').p(3, 2, 'brassLight').p(13, 13, 'brassLight'),
  diya: b => b.r(2, 10, 12, 2, 'terracottaLight').r(3, 12, 10, 2, 'terracotta').r(5, 14, 6, 1, 'terracottaDark').r(6, 4, 4, 5, 'marigold').r(7, 6, 2, 3, 'flame').r(7, 2, 2, 2, 'marigold'),
  carrom: b => b.r(1, 1, 14, 14, 'teak').r(3, 3, 10, 10, '#f0cf93').r(3, 3, 2, 2, 'ink').r(11, 3, 2, 2, 'ink').r(3, 11, 2, 2, 'ink').r(11, 11, 2, 2, 'ink').r(7, 7, 2, 2, '#d9233c').p(6, 6, 'white').p(9, 9, 'ink').p(9, 6, 'white'),
  heart: b => b.r(2, 3, 5, 5, 'rani').r(9, 3, 5, 5, 'rani').r(1, 4, 14, 3, 'rani').r(3, 8, 10, 2, 'rani').r(5, 10, 6, 2, 'rani').r(7, 12, 2, 2, 'rani').r(3, 4, 2, 2, '#f27ba5'),
  paper: b => b.r(2, 2, 12, 12, 'white').r(4, 4, 8, 2, 'ink').r(4, 7, 3, 4, 'steelDark').r(8, 7, 4, 1, 'steelDark').r(8, 9, 4, 1, 'steelDark').r(4, 12, 8, 1, 'steelDark'),
  year: b => b.r(2, 3, 12, 11, 'white').r(2, 3, 12, 3, '#d9362c').r(4, 1, 2, 3, 'ink').r(10, 1, 2, 3, 'ink').r(4, 8, 2, 2, 'teak').r(7, 8, 2, 2, 'marigold').r(10, 8, 2, 2, 'teak').r(4, 11, 2, 2, 'teak').r(7, 11, 2, 2, 'teak'),
};

const cache = new Map(), urls = new Map();
export function icon(name) {
  if (!cache.has(name)) cache.set(name, remaster(make(16, 16, DRAW[name] ?? DRAW.home)));
  return cache.get(name);
}
export function iconUrl(name) {
  if (!urls.has(name)) urls.set(name, icon(name).toDataURL());
  return urls.get(name);
}
