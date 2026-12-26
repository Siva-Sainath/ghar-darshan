// The rest of the house, round the room you are in, seen from the same place. It fills the screen, and everything
// with a name in it can be tapped. Left of the room the left wall carries on, right of it the right wall, and in
// front is the courtyard. Nothing tall stands in front, so the room itself is never hidden.
import { mix, noise, mod, HT } from './kit.js';

// How far the walls and floor run on past the room, in metres.
export const WING = 6.5;
const INDOORS = ['living', 'kitchen', 'archive'];

// What is underfoot outside the room: the house floor along the walls, stone slabs in the courtyard.
export const grounds = (floor, R) => (x, y) => {
  if (x < R + .18 && y < R + .18 && (x >= R || y >= R)) return '#8a5a3c';
  if (x < R || y < R) return floor(x, y);
  const s = .9, k = Math.floor(y / s), u = mod(x + (k % 2) * .45, s), v = mod(y, s);
  if (u < .035 || v < .035) return noise(Math.floor(x * 9), Math.floor(y * 9)) > .6 ? '#6f8a4a' : '#8a7464';
  return mix('#b9a08a', '#a98a76', noise(Math.floor((x + (k % 2) * .45) / s), k));
};

export function around(b, K, h, R, room, kolam) {
  const { box, soft, top, sideX, sideY, obj } = b;
  if (INDOORS.includes(room)) wings(b, K, h, R, kolam);
  court(b, K, h, R, room);
  K.lamps.push({ x: 1.8, y: R + 2, z: 2.3, r: 5, i: .55, shadow: false }, { x: R + 2, y: 1.8, z: 2.3, r: 5, i: .55, shadow: false }, { x: R + 1, y: R + 1, z: 2.8, r: 7.5, i: .5, shadow: false });

  function wings() {
    const Y = R + .3, X = R + .35;
    // ---- along the left wall
    // The cupboard with glass doors, where the steel is kept.
    obj('q-cups'); box(.04, Y, 0, .55, 1.25, 2.05, (u, v, f) => {
      if (f === 't') return mix(h.wood, '#ffffff', .2);
      if (f !== 'x') return h.wood;
      const w = mod(u - .06, .6);
      if (u < .06 || u > 1.19 || w > .54 || v > 1.97 || v < .08) return mix(h.wood, '#000000', .2);
      if (v < .7) return Math.abs(w - (u < .62 ? .46 : .08)) < .03 && Math.abs(v - .45) < .05 ? '#f0d79a' : h.wood;
      const shelf = mod(v - .74, .4);
      if (shelf < .04) return '#5a3521';
      const cup = mod(w, .14);
      if (shelf < .24 && cup > .025 && cup < .115) return cup < .06 ? '#f4f8f8' : '#aebbc0';
      return mod(u + v * .6, .55) < .04 ? '#9fc4c4' : '#4a3a42';
    }, { solid: false });
    for (let i = 0; i < 3; i++) K.brass(.3, Y + .25 + i * .38, 2.05, .13 - i * .015, .34 - i * .05);
    // The calendar with a day ringed.
    obj('q-calendar'); sideX(.05, Y + 1.45, .55, 1.3, .72, (u, v) => {
      if (v > .56) return v > .66 ? '#7d2418' : '#c4342e';
      const col = Math.floor(u / .08), row = Math.floor(v / .1), ux = mod(u, .08) - .04, vy = mod(v, .1) - .05, d = Math.hypot(ux, vy);
      if (col === 4 && row === 2 && d < .05) return d > .025 ? '#c4342e' : '#fdf6e4';
      return Math.abs(ux) < .018 && Math.abs(vy) < .022 && u < .52 ? '#8a7a6a' : '#fdf6e4';
    });
    // The old telephone on its own little table.
    K.table(.12, Y + 1.5, .55, .6, .7, .06, h.wood);
    obj('q-landline'); soft(.2, Y + 1.6, .7, .36, .4, .13, { r: .08, puff: .03 }, '#c4342e', { solid: false }); soft(.25, Y + 1.57, .86, .12, .46, .09, { r: .05, puff: .03 }, '#8f251f', { solid: false }); for (const e of [1.61, 1.95]) soft(.25, Y + e, .79, .12, .08, .09, {}, '#8f251f', { solid: false });
    obj('q-landline'); top(.44, Y + 1.72, .14, .16, .845, (u, v) => Math.hypot(u - .07, v - .08) < .03 ? '#8f251f' : '#f4ead6');
    // The almirah with the long mirror.
    obj('q-almirah'); box(.04, Y + 2.3, 0, .6, 1.15, 2.15, (u, v, f) => {
      if (f !== 'x') return f === 't' ? '#b9c8cc' : '#6f8894';
      if (Math.abs(u - .575) < .015) return '#46586a';
      if (u > .68 && u < 1.02 && v > .55 && v < 1.9) return Math.abs((u - .68) * 1.6 + v - 1.45) < .09 ? '#f2fafa' : '#b9d4da';
      if (Math.abs(u - .5) < .03 && Math.abs(v - 1.05) < .1) return '#eef3f1';
      return v < .1 ? '#46586a' : '#8aa6b2';
    }, { solid: false });
    obj('q-almirah'); box(.1, Y + 2.45, 2.15, .48, .8, .2, (u, v, f) => (f === 'x' && Math.abs(u - .4) < .06 ? '#e7c26a' : '#7d4a2c'), { solid: false });
    // Winter quilts on the trunk.
    obj('q-quilts'); box(.08, Y + 3.6, 0, .8, 1.15, .55, (u, v, f) => (v > .48 || mod(u, .38) < .04 ? '#d9a02e' : f === 't' ? '#2f6f78' : '#275c64'), { solid: false });
    [['#c9405f', '#f3e6c4'], ['#3e62a8', '#f0b030'], ['#4f7d3a', '#fdf6e4']].forEach(([a, c], i) => { obj('q-quilts'); soft(.12 + i * .02, Y + 3.66 + i * .04, .55 + i * .2, .7 - i * .04, 1.02 - i * .1, .2, { r: .12, puff: .08 }, (u, v) => (mod(u + v, .24) < .05 || mod(u - v, .24) < .05 ? c : a), { solid: false }); });
    // More of the family on the wall.
    K.pictures('x', [[Y + 1.45, 2.14, .5, .46], [Y + 3.62, 1.3, .62, .74], [Y + 4.35, 1.55, .46, .5], [Y + 4.92, 1.25, .6, .46]]);
    // The sewing machine, with something half stitched.
    K.table(1.65, Y + .25, .62, 1.0, .66, .05);
    obj('q-machine'); box(1.82, Y + .42, .66, .26, .62, .05, '#2b2733', { solid: false }); soft(1.88, Y + .46, .71, .14, .16, .34, { r: .06 }, '#2b2733', { solid: false }); box(1.89, Y + .5, 1.0, .12, .46, .12, (u, v, f) => (f === 'x' && mod(u, .16) < .03 ? '#d9a02e' : '#2b2733'), { solid: false }); soft(1.9, Y + .9, .82, .08, .08, .2, {}, '#c9d2d6', { solid: false }); soft(1.86, Y + .3, .76, .2, .1, .2, { r: .08 }, '#d9a02e', { solid: false });
    obj('q-machine'); top(1.7, Y + .85, .55, .42, .665, (u, v) => (mod(u, .14) < .04 ? '#f3e6c4' : '#d95a7d')); sideX(2.28, Y + .85, .42, .2, .46, (u, v) => (mod(u, .14) < .04 ? '#f3e6c4' : v < .06 ? '#f0b030' : '#d95a7d'));
    // Water, kept cool in clay.
    obj('q-matka'); box(1.4, Y + 1.85, 0, .5, .5, .34, h.wood, { solid: false }); soft(1.4, Y + 1.85, .34, .5, .5, .52, { inset: t => (t > .8 ? .11 : .25 * Math.abs(t - .42) ** 1.3) }, (u, v, f, t, nx) => (t > .93 ? '#f4ead6' : nx > .2 && nx < .7 ? '#d07a5c' : t > .5 && t < .56 ? '#f6ead2' : '#b5563f'), { solid: false }); K.brass(1.65, Y + 2.1, .87, .08, .16);

    // ---- along the right wall
    // The front door, with fresh leaves strung over it.
    obj('q-door'); sideY(.04, X, 1.25, 0, 2.3, (u, v) => {
      if (u < .09 || u > 1.16 || v > 2.2) return mix(h.wood, '#000000', .25);
      if (Math.abs(u - .625) < .02) return '#3b2418';
      if (Math.abs(Math.abs(u - .625) - .09) < .03 && Math.abs(v - 1.05) < .05) return '#f0d79a';
      const a = mod(u - .09, .535), c = mod(v, .72);
      return a > .08 && a < .45 && c > .12 && c < .6 ? mix(h.wood, '#c78a58', .35) : h.wood;
    });
    obj('q-door'); sideY(.07, X - .02, 1.3, 2.1, .2, (u, v) => { const a = mod(u, .16) - .08; return v > .15 ? '#f0b030' : Math.abs(a) < .06 * (v / .15) ? (mod(u, .32) < .16 ? '#4f8a3f' : '#f0961e') : null; });
    kolam(b, X + .65, 1.25, .62);
    // Height marks up the wall.
    obj('q-height'); sideY(.04, X + 1.4, .3, .25, 1.45, (u, v) => (u < .035 ? '#8a5430' : mod(v, .24) < .025 && u < .16 + .12 * noise(Math.floor(v / .24), 3) ? (v > 1.2 ? '#c4342e' : '#5a3521') : null));
    // Keys by the door.
    obj('q-keys'); sideY(.06, X + 1.9, .62, 1.42, .1, h.wood); for (let i = 0; i < 3; i++) { obj('q-keys'); sideY(.07, X + 1.99 + i * .19, .1, 1.14 + (i % 2) * .05, .28, (u, v) => (Math.hypot(u - .05, v - .22) < .05 ? (Math.hypot(u - .05, v - .22) < .022 ? null : '#f0c25a') : Math.abs(u - .05) < .018 ? '#f0c25a' : v < .06 && u > .05 ? '#f0c25a' : null)); }
    // Slippers left at the door.
    for (let i = 0; i < 4; i++) for (const k of [0, .15]) { obj(); soft(X + 1.35 + i * .36 + k, .75 + (i % 2) * .12, 0, .11, .27, .06, { r: .05 }, ['#c9405f', '#34407f', '#7a4a2c', '#4f7d3a'][i], { solid: false }); }
    // School prizes, still polished.
    obj('q-trophy'); box(X + 2.85, .04, 0, 1.25, .4, 1.55, (u, v, f) => { if (f !== 'y') return h.wood; const r = mod(v - .04, .5); return u < .06 || u > 1.19 || r < .06 || v > 1.5 ? h.wood : mix(h.wood, '#1c0f18', .45); }, { solid: false });
    for (let i = 0; i < 8; i++) { obj('q-trophy'); box(X + 2.98 + i * .12, .28, .1, .09, .14, .3 + noise(i, 5) * .09, ['#b8315f', '#34407f', '#e0a030', '#4f7d3a'][i % 4], { solid: false }); }
    for (const [u, s] of [[3.15, 1], [3.6, .7]]) { obj('q-trophy'); soft(X + u, .24, .58, .2 * s, .2 * s, .07, {}, '#5a3521', { solid: false }); soft(X + u + .07 * s, .31 * s + .09, .65, .06 * s, .06 * s, .14 * s, {}, '#f0c25a', { solid: false }); soft(X + u - .02 * s, .22, .65 + .13 * s, .24 * s, .24 * s, .2 * s, { inset: t => .08 * s * (1 - t) }, (a, v, f, t, nx) => (nx > .1 && nx < .7 ? '#ffe9a0' : '#d9a02e'), { solid: false }); }
    K.photo(X + 3.0, .26, 1.08); K.plant(X + 3.7, .24, 1.55, .5, '#5b9a4b', '#f2e8d6', 7);
    // A shelf for the gods.
    obj('q-shrine'); box(X + 4.45, .03, 1.15, .85, .35, .08, h.wood, { solid: false }); obj('q-shrine'); sideY(.05, X + 4.55, .65, 1.23, .85, (u, v) => { const a = Math.abs(u - .325), top_ = .62 + .23 * Math.sqrt(Math.max(0, 1 - (a / .325) ** 2)); return v > top_ ? null : v > top_ - .07 || a > .27 ? '#f0c25a' : Math.hypot(a, v - .38) < .13 ? '#f0961e' : '#7d2418'; }); K.diya(X + 4.6, .22, 1.23); K.diya(X + 5.15, .22, 1.23);
    K.marigolds('y', X + 4.4, .95, 2.25, 2);
  }

  // ---- the courtyard, in front of the room
  function court() {
    const F = R + .35, out = !INDOORS.includes(room);
    // Supper laid out on the floor, one plate waiting under its cover.
    obj(); top(2.75, F, 2.95, 1.35, .012, (u, v) => { const e = Math.min(u, 2.95 - u, v, 1.35 - v); return e < .08 ? '#a72f3c' : (Math.floor(u * 24) + Math.floor(v * 8)) % 2 ? '#d9bd84' : '#c9a869'; });
    const thali = (x, y, covered) => { obj('q-seat'); soft(x, y, .012, .52, .52, .035, { inset: t => .03 * (1 - t) }, (u, v, f) => { if (f !== 't') return '#8f9da4'; if (Math.hypot(u, v) > .22) return '#eef3f3'; if (Math.hypot(u + .08, v + .07) < .08) return '#f0b83a'; if (Math.hypot(u - .09, v + .06) < .07) return '#5b9a4b'; if (Math.hypot(u, v - .09) < .1) return '#fdf2d8'; return '#cfd8db'; }, { solid: false }); if (covered) soft(x + .06, y + .06, .05, .4, .4, .2, { puff: .16 }, (u, v) => (mod(Math.atan2(v, u), .8) < .4 ? '#f6efe0' : '#c4342e'), { solid: false }); K.brass(x - .08, y + .3, .012, .07, .15); };
    thali(3.0, F + .4); thali(3.95, F + .4); thali(4.9, F + .4, true);
    // Ludo, stopped half way.
    obj('q-ludo'); box(F + .1, 1.6, 0, 1.1, 1.1, .07, (u, v, f) => { if (f !== 't') return '#8a5430'; const e = Math.min(u, 1.1 - u, v, 1.1 - v); if (e < .06) return '#f6efe0'; const cx = u < .42 ? 0 : u > .68 ? 1 : -1, cy = v < .42 ? 0 : v > .68 ? 1 : -1; if (cx >= 0 && cy >= 0) return [['#c4342e', '#4f7d3a'], ['#3e62a8', '#f0b030']][cx][cy]; return mod(u, .13) < .025 || mod(v, .13) < .025 ? '#9a8d7a' : '#fdf6e4'; }, { solid: false });
    for (const [x, y, c] of [[.25, .2, '#f6efe0'], [.85, .3, '#f0b030'], [.55, .5, '#c4342e'], [.3, .8, '#3e62a8']]) { obj('q-ludo'); soft(F + .1 + x, 1.6 + y, .07, .11, .11, .12, { puff: .04 }, c, { solid: false }); }
    // Hopscotch in chalk.
    obj('q-chalk'); top(F + .15, 3.3, 1.0, 3.0, .01, (p, u) => { const v = p, i = Math.floor(u / .6), mid = mod(u, .6), split = i % 2 === 1; if (!split && (v < .22 || v > .78)) return null; return mid < .035 || mid > .565 || v < (split ? .04 : .26) || v > (split ? .96 : .74) || (split && Math.abs(v - .5) < .02) ? '#f6f1e4' : null; });
    // The scooter.
    const sx = F + .05, sy = F - .65;
    for (const e of [0, 1.05]) { obj('q-scooter'); sideY(sy + .28, sx + e, .42, 0, .42, (u, v) => { const d = Math.hypot(u - .21, v - .21); return d > .21 ? null : d > .11 ? '#2b2733' : d > .05 ? '#c9d2d6' : '#6f7f86'; }); }
    obj('q-scooter'); soft(sx + .25, sy + .05, .22, .95, .42, .3, { r: .18, puff: .08 }, '#5f9a94', { solid: false }); soft(sx + .35, sy + .1, .52, .6, .32, .1, { r: .12, puff: .04 }, '#4a3022', { solid: false }); soft(sx + 1.1, sy + .1, .25, .2, .34, .72, { r: .08 }, '#6fb0a8', { solid: false }); box(sx + 1.14, sy, .97, .08, .55, .07, '#2b2733', { solid: false }); soft(sx + 1.24, sy + .2, .78, .1, .14, .13, { r: .05 }, '#fff2c8', { solid: false });
    // The knitting chair.
    K.chair(1.6, F + .35, h.cushions[1], 0);
    obj('q-knit'); soft(1.72, F + .5, .48, .22, .22, .18, { puff: .07 }, (u, v) => (mod(u + v, .08) < .03 ? '#f3e6c4' : '#c9405f'), { solid: false }); top(1.9, F + .42, .24, .34, .49, (u, v) => (mod(v, .07) < .03 ? '#8a2c44' : '#c9405f'));
    for (let i = 0; i < 8; i++) { obj('q-knit'); soft(1.98 + i * .035, F + .45 + i * .01, .5 + i * .02, .03, .03, .03, {}, '#c9d2d6', { solid: false }); }
    // Sparrows at the spilt rice.
    obj('q-sparrows'); for (let i = 0; i < 30; i++) soft(7.15 + noise(i, 7) * .6, F + .25 + noise(i, 8) * .5, .005, .035, .025, .02, {}, '#fdf6e4', { solid: false });
    for (const [x, y] of [[7.0, .2], [7.55, .1], [7.35, .65]]) { obj('q-sparrows'); soft(x, F + y, .03, .22, .15, .13, { r: .07, puff: .05 }, '#8a5e40', { solid: false }); soft(x + .14, F + y + .02, .12, .11, .11, .1, { puff: .04 }, '#a8784e', { solid: false }); soft(x + .24, F + y + .06, .15, .06, .04, .03, {}, '#f0b030', { solid: false }); }
    // Pots gathered in threes, the way they end up.
    const clumps = [[1.4, F + 1.9], [6.1, F + 1.7], [F + 1.8, 4.6]];
    clumps.forEach(([x, y], n) => [[0, 0, .95], [.55, .2, .68], [.15, .6, .55]].forEach(([dx, dy, k], i) => K.plant(x + dx, y + dy, 0, k, ['#5b9a4b', '#4c8a49', '#6aa552'][(n + i) % 3], ['#c4623a', '#2f6f78', '#e0a030', '#b8455f'][(n + i) % 4], 7)));
    // A second cotton rug, where people end up sitting after supper.
    if (!out) { K.rug(1.3, R + .9, 2.6, 2.3, [h.rug[2], h.rug[1], h.rug[0], h.rug[3]]); }
    if (out) {
      // Outside rooms get a hand pump where the walls would be.
      obj('q-pump'); box(F + .3, .7, 0, .9, .9, .09, '#8d8279', { solid: false }); soft(F + .65, 1.0, .09, .18, .18, 1.0, { r: .06 }, '#4f6f62', { solid: false }); box(F + .68, 1.02, .98, .55, .1, .08, '#3f5a50', { solid: false }); box(F + .3, 1.02, .82, .4, .1, .07, '#4f6f62', { solid: false }); soft(F + .2, .9, .09, .3, .3, .3, { inset: t => .03 * (1 - t) }, (u, v, f) => (f === 't' ? '#7fb9c9' : '#c3ced3'), { solid: false });
    }
  }
}
