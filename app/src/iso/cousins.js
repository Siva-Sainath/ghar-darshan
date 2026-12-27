// Pranks that happen inside the room itself: a Holi ambush, a cow, a flood of slippers.
import { noise } from './draw.js';

export const ROOM_PRANKS = ['holi', 'cow', 'slippers'];

export function cousins(b, room, prank) {
  if (room !== 'living') return;
  const { soft, top, sideX, sideY, obj } = b, has = id => prank === id, living = true;
  const COLOURS = ['#e8357a', '#f7a01e', '#35b36b', '#3f7fe0', '#a44fd0'];
  if (has('holi') && living) {
    obj('q-holi'); for (let i = 0; i < 15; i++) { const c = COLOURS[i % 5], at = .5 + noise(i, 11) * 6.2, z = .5 + noise(i, 12) * 1.5, r = .2 + noise(i, 13) * .28, splash = (u, v) => { const d = Math.hypot(u - r, v - r), a = Math.atan2(v - r, u - r); return d < r * (.62 + .38 * noise(Math.floor(a * 4), i)) ? c : null; }; if (i % 2) sideY(.21, at, r * 2, z, r * 2, splash); else sideX(.21, at, r * 2, z, r * 2, splash); }
    for (let i = 0; i < 11; i++) { const c = COLOURS[(i + 2) % 5], x = .8 + noise(i, 21) * 5.4, y = 1.6 + noise(i, 22) * 5; top(x, y, .8, .8, .025, (u, v) => (Math.hypot(u - .4, v - .4) < .18 + .22 * noise(Math.floor(u * 11), Math.floor(v * 11)) ? c : null)); }
  }
  if (has('slippers') && living) { obj('q-slippers'); for (let i = 0; i < 34; i++) for (const k of [0, .15]) soft(1.4 + noise(i, 31) * 5 + k, 2.2 + noise(i, 32) * 4.6, 0, .12, .3, .08, { r: .05, puff: .02 }, COLOURS[i % 5], { solid: false }); }
}

// She is drawn as a little picture over the room, so she has a face. 1 outline, 2 white, 3 brown, 4 pink, 5 horn, 6 marigold, 7 black, 8 shade.
const COW = [
  '...............................11151..15551...',
  '..............................155551...1551...',
  '..............................1551111115551...',
  '...............................15522222551....',
  '..............................135522225551....',
  '..........................1111333332222521....',
  '......................111133333333332222231111',
  '.....................1222223333333332222233333',
  '................111112222222333333332222223331',
  '............111122222222222223333273222272331.',
  '..........1133333222222222222233377222277231..',
  '......1..12333333322222222222223377222277221..',
  '.....181123333333332222222222222222222222221..',
  '....1811233333333333222222222222222444444221..',
  '....1812233333333333222222222222224444444421..',
  '...18122233333333333222222222222244444444441..',
  '..1812232333333333332222222222224444444444441.',
  '..1812333333333333332222333322224447444474441.',
  '.18113333333333333322223333332624444444444441.',
  '.1811333332333333322222333333666244444444441..',
  '.181133333223333322222333333336262444444441...',
  '.18113333322222222222233333333266624444461....',
  '.181.13332222222222222333333332262616166661...',
  '..181.132222222222222223333332222666666661....',
  '..181..1222222222222222333333222886161611.....',
  '..181..122222222222222223333222888811.1.......',
  '.1331..12222222222222222222222188881..........',
  '133331.12222118822244444212222188881..........',
  '133331.12222118888444444412222188881..........',
  '133331.12222118888444444412222188881..........',
  '133331.12222118888144444112222188881..........',
  '.1331..17777117777111111.17777177771..........',
  '..11...177771177771......17777177771..........',
  '........1111..1111........1111.1111...........',
];
const HIDE = [null, '#2a1714', '#fbf4e6', '#a85a2c', '#eea9a0', '#e8c277', '#f7a01e', '#1c100d', '#d9cdbb'];

export function drawCow(g, b, t, still) {
  const [x0, y0] = b.at(0, 0, 0), [x1, y1] = b.at(1, 0, 0), m = Math.hypot(x1 - x0, y1 - y0), k = 1.9 * m / COW[0].length, [fx, fy] = b.at(4.1, 5.0, 0);
  const left = Math.round(fx - COW[0].length * k / 2), top = Math.round(fy - COW.length * k), nod = still ? 0 : Math.round(Math.sin(t * 2) * k * .6);
  g.fillStyle = 'rgba(40,20,15,.28)'; g.beginPath(); g.ellipse(fx, fy - k, 16 * k, 3.5 * k, 0, 0, 7); g.fill();
  COW.forEach((row, j) => [...row].forEach((c, i) => { if (c === '.') return; g.fillStyle = HIDE[c]; const dy = i > 27 && j < 24 ? nod : 0, x = Math.round(left + i * k), y = Math.round(top + j * k); g.fillRect(x, y + dy, Math.round(left + (i + 1) * k) - x, Math.round(top + (j + 1) * k) - y); }));
}
