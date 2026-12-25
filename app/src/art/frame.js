// The teak frame round every card, with stepped corners, as a 9-slice image.
import { make } from './draw.js';

export function frameUrl() {
  return make(48, 48, b => {
    b.r(4, 0, 40, 48, 'ink').r(2, 2, 44, 44, 'ink').r(0, 4, 48, 40, 'ink');
    b.r(4, 2, 40, 44, 'teak').r(2, 4, 44, 40, 'teak');
    b.r(4, 2, 40, 3, '#cf9a63').r(2, 4, 3, 40, '#cf9a63').r(4, 43, 40, 3, 'teakDark').r(43, 4, 3, 40, 'teakDark');
    b.r(10, 10, 28, 28, 'ink').r(12, 12, 24, 24, 'lime');
    for (const [x, y] of [[4, 4], [39, 4], [4, 39], [39, 39]]) b.r(x, y, 5, 5, 'brass').r(x, y, 4, 1, 'brassLight').r(x, y, 1, 4, 'brassLight').r(x + 1, y + 4, 4, 1, 'brassDark').p(x + 2, y + 2, 'ink');
    for (let x = 12; x < 36; x += 8) b.r(x, 6, 3, 1, 'teakDark').r(x + 2, 41, 3, 1, 'teakLight');
  }).toDataURL();
}
