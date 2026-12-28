// The six rooms. Each builds itself with the kit and says where people sit or stand.
import { ceiling } from './ceiling.js';
import { cousins } from './cousins.js';
import { kit, mix, noise, mod, HT, TH } from './kit.js';
import { quirks, QUIRKS } from './quirks.js';
export { QUIRKS };

// ---------------- living room: the family news ----------------
function living(b, h, R) {
  const K = kit(b, h, R), { box, soft, top, sideX, sideY, obj } = b, { lamps, live } = K;
  const win = { wall: 'x', at: 4.55, w: 2.5, z: .1, h: 2.2 }; K.shell({ holes: [win] });
  obj('door-chai'); sideX(-.02, win.at, win.w, win.z, win.h, (u, v) => { const m = mod(u, win.w / 2); return m < .06 || u > win.w - .06 || v < .06 || v > win.h - .06 ? '#5a4338' : null; });
  obj('door-chai'); sideX(-.7, win.at - .6, win.w + 1, .05, .95, (u, v) => (mod(u, .2) < .05 || v > .88) ? '#3a2c3c' : null);
  const cloth = v => mix(h.curtain, '#000000', mod(v + 1, .16) < .07 ? .16 : mod(v + 1, .16) > .12 ? 0 : .05); for (const y of [win.at - .34, win.at + win.w - .16]) { obj('door-chai'); soft(.02, y, .06, .16, .5, 2.42, { r: .06 }, (u, v) => cloth(v), { solid: false }); } obj(); box(.08, win.at - .5, 2.46, .04, win.w + 1, .04, '#c99a3c', { solid: false });
  if (h.feature === 'slats') { obj(); sideY(.05, 1.35, 3.7, .13, 2.5, (u, v) => mod(u, .13) < .05 ? '#3d2418' : mix(h.wood, '#c78a58', noise(Math.floor(u / .13), Math.floor(v * 3)) * .22)); }
  if (h.feature === 'pillars') { for (const x of [.55, 5.0]) { obj(); soft(x, .02, 0, .3, .3, .22, { r: .03 }, '#8d8279'); soft(x + .03, .05, .22, .24, .24, 2.3, { inset: t => .02 + .03 * Math.sin(t * Math.PI) - (t > .93 || t < .05 ? .05 : 0) }, (u, v, f, t) => t > .86 || t < .1 ? '#4d2716' : h.wood); } obj(); box(.4, .02, 2.45, 5.1, .16, .16, h.wood); obj(); sideY(.03, 1.2, 3.5, .5, 1.85, (u, v) => u < .08 || u > 3.42 || v < .08 || v > 1.77 ? h.wood : '#e7c98f'); }
  if (h.feature === 'arches') { obj(); sideY(.02, .95, 3.9, .13, 2.5, (u, v) => { const q = mod(u, 1.3) / 1.3 - .5, y0 = 1.75 + .52 * (1 - Math.abs(q) * 2) ** .55 - .05 * Math.abs(Math.sin(q * 18)); return v > y0 + .07 ? null : v > y0 - .02 || Math.abs(q) > .47 ? '#c98b34' : h.arch ?? '#2f7d86'; }); }
  if (h.feature === 'niche') { obj(); sideY(.03, 1.45, 3.45, .5, 1.95, (u, v) => { const a = Math.min(u, 3.45 - u), top = 1.6 + .3 * Math.sqrt(Math.max(0, 1 - ((u - 1.725) / 1.725) ** 2)); if (v > top) return null; if (v > top - .07 || a < .07) return '#fbf1da'; if (v > top - .16 || a < .16) return mod(u + v, .16) < .08 ? '#f0b030' : '#2f7d86'; return '#7d3322'; }); }
  if (h.feature === 'mat') { obj(); sideY(.03, 1.5, 3.4, .55, 1.95, (u, v) => u < .08 || u > 3.32 || v < .08 || v > 1.87 ? h.wood : u < .3 || u > 3.1 ? (mod(v, .24) < .12 ? '#c4342e' : '#f6efe0') : (Math.floor(u * 10) + Math.floor(v * 12)) % 2 ? '#d2ac68' : '#e4c688'); }
  if (h.feature === 'calendar') { obj(); sideY(.04, 5.0, .46, 1.35, .72, (u, v) => v > .68 ? '#8a4a3a' : v > .3 ? (Math.hypot(u - .23, v - .48) < .13 ? '#f0961e' : Math.hypot(u - .23, v - .48) < .17 ? '#c9405f' : '#ffe2a0') : u < .04 || u > .42 ? '#fdf6e4' : mod(u, .085) < .042 && mod(v, .07) < .035 ? '#b8453a' : '#fdf6e4'); K.marigolds('y', 1.9, 2.6, 2.5, 3); }
  // A loft over the sofa, where everything that has no other place lives.
  if (h.loft) { obj(); box(.02, .3, 2.06, .8, 3.6, .07, h.wood, { solid: false }); let y = .42; for (const [w, t, c, k] of [[.8, .34, '#3e5f7a', 1], [.62, .42, '#b04a3c', 0], [.7, .28, '#d9a441', 1], [.5, .4, '#8a9a5a', 0], [.6, .3, '#c9708a', 0]]) { obj(); k ? box(.1, y, 2.13, .55, w - .06, t, (u, v, f) => f === 'x' ? (Math.abs(u - w / 2) < .06 && Math.abs(v - t * .6) < .05 ? '#f0c25a' : v > t - .05 || mod(u, .36) < .03 ? mix(c, '#000000', .25) : c) : mix(c, '#ffffff', .12), { solid: false }) : soft(.1, y, 2.13, .55, w - .06, t, { r: .12, puff: .08 }, (u, v, f, q) => mod(q, .34) < .1 ? '#f3e6c4' : c, { solid: false }); y += w; } }
  if (h.matka) { K.matka(5.6, .25); obj(); for (let i = 0; i < 3; i++) K.brass(6.75 + i * .42, .32, 0, .2 - i * .03, .5 - i * .08); obj(); sideY(.05, 6.4, 1.0, 1.1, .5, (u, v) => { const d = Math.hypot((u - .5) * 1, (v - .25) * 1.6); return d < .4 ? (d > .34 ? '#c9453a' : mod(Math.atan2(v - .25, u - .5), .5) < .25 ? '#f0b030' : '#2f7d86') : null; }); }
  if (h.fan) K.fan(5.0, .75);
  // An iron stove with its pipe, for the cold.
  if (h.stove) { obj(); soft(7.0, 1.5, .18, .66, .66, .62, { inset: t => .04 * Math.abs(t - .5) }, (u, v, f, t, nx, ny) => f === 't' ? '#3c3842' : ny > .6 && Math.abs(u) < .15 && t > .2 && t < .6 ? '#ff9a3a' : '#2c2833'); for (const [a, e] of [[.1, .1], [.5, .1], [.1, .5], [.5, .5]]) box(7.0 + a, 1.5 + e, 0, .07, .07, .2, '#2c2833', { solid: false }); obj(); soft(7.24, 1.62, .8, .18, .18, 2.0, {}, (u, v, f, t) => mod(t, .33) < .03 ? '#1c1922' : '#4a4552', { solid: false }); obj(); soft(7.36, 1.86, .8, .26, .26, .2, { inset: t => t > .8 ? .05 : 0 }, '#c9d2d6', { solid: false }); live.push({ steam: [7.5, 2.0, 1.04] }); lamps.push({ x: 7.35, y: 2.6, z: .7, r: 3.2, i: .85, shadow: false }); }
  if (h.led) { obj(); sideY(.06, 1.75, 2.9, 2.18, .05, '#ffdf9a', 1); }
  obj(); box(1.55, .06, .12, 3.3, .46, .4, (u, v, f) => f === 'y' ? (mod(u, .83) < .04 ? '#3b2418' : v < .03 || v > .37 ? mix(h.wood, '#000000', .25) : Math.abs(mod(u, .83) - .43) < .07 && Math.abs(v - .2) < .02 ? '#e7bd55' : h.wood) : f === 't' ? mix(h.wood, '#ffffff', .12) : h.wood); obj(); box(1.7, .12, 0, .1, .3, .12, '#3b2418'); box(4.6, .12, 0, .1, .3, .12, '#3b2418');
  const tv = { x: 2.02, w: 2.36, z: .86, h: 1.3 }; obj('tv'); box(tv.x, .08, tv.z, tv.w, .07, tv.h, '#1a1720'); K.tv = { id: obj('tv'), x: tv.x + .06, w: tv.w - .12, z: tv.z + .06, h: tv.h - .12 }; sideY(.16, K.tv.x, K.tv.w, K.tv.z, K.tv.h, () => '#2b3a78', 1);
  K.plant(1.82, .3, .52, .62, '#5b9a4b', '#f2e8d6'); K.brass(4.62, .3, .52, .1, .34); K.diya(4.25, .36, .52, 'diya');
  // the radio on the console
  obj('radio'); box(3.35, .2, .52, .42, .2, .25, (u, v, f) => f === 'y' ? (Math.hypot(u - .12, v - .12) < .08 ? (mod(u + v, .05) < .025 ? '#3b2418' : '#6b4128') : u > .23 && v > .13 && v < .2 ? '#ffe2a0' : Math.hypot(u - .32, v - .07) < .03 ? '#d9a02e' : '#b5563f') : '#8f3f2d', { solid: false });
  if (h.shelf) { const X = 5.55, w = 1.75, lv = i => .145 + i * .57, y = .22; obj(); box(X, .03, .1, w, .36, 2.3, (u, v, f) => { if (f !== 'y') return h.wood; const r = mod(v - .04, .57); return u < .05 || u > w - .05 || r < .05 || v > 2.24 ? h.wood : null; }, { solid: false }); obj(); sideY(.05, X + .05, w - .1, .14, 2.2, (u, v) => { const q = mod(v - .05, .57); return q > .44 ? '#ffd98f' : mix('#d99a5e', '#f3c07c', q / .5); }); for (let i = 0; i < 4; i++) { obj(); top(X + .05, .05, w - .1, .32, .14 + i * .57, mix(h.wood, '#ffffff', .1)); }
    let x = X + .16; for (let i = 0; i < 9; i++) { const t = .07 + noise(i, 4) * .03; obj(); box(x, y - .1, lv(1), t, .2, .28 + noise(i, 9) * .1, ['#b8315f', '#34407f', '#e0a030', '#4f7d3a', '#f0e2c4', '#c4623a'][i % 6], { solid: false }); x += t; }
    K.brass(X + 1.32, y, lv(1), .1, .3); for (const [i, c, u] of [[0, '#c94f5d', .2], [1, '#e0a030', .75]]) { obj(); box(X + u + .02, y - .1, lv(0), .42, .24, .3, (a, v, f) => f === 'y' && Math.abs(a - .21) < .06 && Math.abs(v - .15) < .04 ? '#fff0c8' : c, { solid: false }); }
    K.plant(X + .35, y, lv(3), .36, '#4f8f52', '#e9e2d2', 7); K.photo(X + .75, y, lv(2)); K.photo(X + 1.2, y, lv(3)); K.brass(X + .32, y, lv(2), .09, .24); obj(); soft(X + 1.25, y - .09, lv(2), .2, .2, .3, {}, (u, v, f, t) => t > .7 ? '#dfe7ea' : '#aebcc2', { solid: false }); lamps.push({ x: X + .9, y: 1.1, z: 1.6, r: 2.4, i: h.led ? .75 : .35, shadow: false }); }
  if (h.almirah) { obj('almirah'); box(5.5, .04, .08, 1.05, .55, 1.95, (u, v, f) => f === 'y' ? (Math.abs(u - .52) < .015 ? '#4b5b6b' : u > .56 && u < .98 && v > .8 && v < 1.8 ? (u - .56 + v < 1.55 && u - .56 + v > 1.4 ? '#eaf4f4' : '#b9cfd4') : Math.abs(u - .44) < .03 && Math.abs(v - 1) < .1 ? '#e8edf0' : '#7f98a6') : '#93abb7'); for (const [i, c] of [[0, '#7d4a2c'], [1, '#b04a3c'], [2, '#3e5f7a']]) { obj(); box(5.6 + i * .05, .1, 2.03 + i * .17, .75 - i * .1, .4, .17, (u, v, f) => f === 'y' && Math.abs(u - .35) < .05 ? '#e7c26a' : c, { solid: false }); }
    obj(); box(6.85, .1, 0, 1.0, .5, .95, (u, v, f) => f === 'y' ? (v > .62 ? '#e9dcc0' : mod(u, .5) < .03 ? '#3b2418' : h.wood) : f === 't' ? '#f0e6d0' : h.wood); }
  K.pictures('x', h.loft ? [[.95, 1.36, .5, .6], [1.6, 1.4, .7, .5], [2.45, 1.36, .5, .6]] : h.many ? [[.45, 1.35, .5, .6], [1.05, 1.5, .45, .45], [1.6, 1.3, .7, .5], [2.4, 1.45, .45, .6], [2.95, 1.35, .6, .42], [1.05, 2.05, .5, .4], [1.7, 1.95, .5, .5], [2.35, 2.15, .5, .35], [3.0, 1.9, .45, .5]] : [[.95, 1.42, .62, .8], [1.7, 1.42, .48, .36], [1.7, 1.88, .48, .36], [2.32, 1.5, .85, .62]], 'photos');
  const sx = .16, sy = .75, sl = 3.05, cane = !h.led, arm = cane ? h.wood : h.sofa;
  const sofaAt = K.piece('sofa', 'Sofa', [.7, 2.3, .8], [-.05, 3, -.6, 3], () => {
  obj(); soft(sx, sy, .1, .95, sl, .26, { r: .1 }, cane ? h.wood : mix(h.sofa, '#000000', .12)); obj(); soft(sx, sy, .3, .28, sl, .62, { r: .12, puff: .1 }, (u, v) => cane && mod(v, .2) < .09 ? mix(h.wood, '#000000', .25) : arm);
  for (const y of [sy - .02, sy + sl - .24]) { obj(); soft(sx, y, .1, .98, .26, .56, { r: .1, puff: .08 }, arm); } for (let i = 0; i < 3; i++) { obj(); soft(sx + .24, sy + .25 + i * .85, .34, .72, .84, .16, { r: .1, puff: .06 }, (u, v) => cane && mod(u + v, .3) < .05 ? mix(h.sofaLite, h.cushions[2], .5) : h.sofaLite); }
  K.cushion(sx + .3, sy + .32, .48, h.cushions[0], 1); K.cushion(sx + .3, sy + 2.35, .48, h.cushions[1]); K.cushion(sx + .38, sy + 2.02, .48, h.cushions[2]);
  });
  K.rug(1.55, 1.35, 3.5, 2.7); const tx = 2.55, ty = 2.1; let tz = .385;
  K.piece('table', 'Centre table', [3.25, 2.55, .6], [-1.4, 2.5, -1.2, 3], () => {
  if (h.seat === 'charpai' && h.led) { tz = .345; obj(); soft(tx + .1, ty + .1, 0, .95, .95, .34, { inset: t => .16 * (1 - t) }, (u, v, f) => f === 't' ? '#e9bb4e' : mod(Math.atan2(v, u), .5) < .22 ? '#c2872b' : '#8a5430'); } else K.table(tx, ty, 1.4, .9, .38, h.feature === 'slats' ? .3 : .06);
  K.cup(tx + .3, ty + .3, tz); K.cup(tx + .75, ty + .55, tz); K.cup(tx + .98, ty + .25, tz); obj(); soft(tx + .42, ty + .5, tz, .26, .26, .05, { inset: t => .05 * (1 - t) }, (u, v, f) => f === 't' ? (noise(Math.floor(u * 22), Math.floor(v * 22)) > .4 ? '#e8a23a' : '#c4742a') : '#c9d2d6', { solid: false });
  // the family phone, on the table
  obj('phone'); soft(tx + .72, ty + .12, tz, .16, .28, .03, { r: .04 }, (u, v, f) => f === 't' ? (Math.abs(u) < .055 && Math.abs(v) < .11 ? (mod(v, .07) < .035 ? '#fdf6e4' : '#58b08a') : '#1a1720') : '#1a1720', { solid: false });
  });
  const seats = [{ x: .72, y: 1.62, z: .3, pose: 'sit' }, { x: .72, y: 2.85, z: .3, pose: 'sit' }];
  const seatAt = K.piece('seat', h.seat === 'swing' ? 'Swing' : 'Cot', h.seat === 'swing' ? [5.8, 4.2, 1] : [5.85, 3.85, .6], [-3.5, 1.2, -1.5, 2.5], () => {
  if (h.seat === 'swing') { const X = 5.75, Y = 3.35; obj(); for (const y of [Y - .1, Y + 1.75]) { box(X, y, 0, .09, .09, 1.95, h.wood); box(X - .28, y, 0, .65, .09, .07, h.wood); } obj(); box(X, Y - .2, 1.93, .1, 2.15, .1, h.wood); live.push({ swing: { X, Y } }); b.occ.push([X + b.dx - .3, Y + b.dy + .1, .4, X + b.dx + .4, Y + b.dy + 1.6, .5]); seats.push({ swing: true, x: X + .1, y: Y + .85, z: .42, pose: 'sit' }); }
  else { const X = 5.35, Y = 2.95; obj(); for (const [x, y] of [[0, 0], [.85, 0], [0, 1.75], [.85, 1.75]]) soft(X + x, Y + y, 0, .11, .11, .5, {}, h.wood); obj(); box(X + .02, Y + .02, .36, .94, 1.83, .07, (u, v, f) => f === 't' ? (u < .07 || u > .87 || v < .07 || v > 1.76 ? h.wood : (Math.floor(u * 14) + Math.floor(v * 14)) % 2 ? '#f3e6c4' : h.cushions[Math.floor(v * 3.4) % 2]) : h.wood); obj(); soft(X + .16, Y + .1, .43, .68, .3, .17, { r: .14, puff: .06 }, (u) => mod(u, .2) < .05 ? '#fbf0d6' : h.cushions[2], { solid: false }); seats.push({ x: 5.75, y: 3.8, z: .36, pose: 'sit' }); }
  });
  for (const [i, q] of seats.entries()) { const [dx, dy] = i < 2 ? sofaAt : seatAt; q.x += dx; q.y += dy; if (i < 2) q.sofa = true; }
  K.piece('plant', 'Plant', [.55, 4.05, .8], [-.1, 6, -2, 3], () => K.plant(.55, 4.05, 0, 1.15, '#4c8a49', '#c4623a', 10)); if (h.banana) { K.pot(.75, 7.45, 0, .24, '#8d8279', .36); obj(); for (let i = 0; i < 7; i++) K.leaf(.75, 7.45, .34, 1.05, .3, i * .95 + .3, 1.65, i % 2 ? '#5fa04a' : '#7dba58'); } else K.plant(.7, 7.5, 0, 1.4, '#5b9a4b', '#2f6f78', 12);
  if (h.lampTall) { const x = 5.15, y = .75; obj(); soft(x - .17, y - .17, 0, .34, .34, 1.05, { inset: t => t < .08 ? 0 : t > .93 ? .02 : t > .62 && t < .67 ? .05 : .13 + .02 * Math.sin(t * 40) }, (u, v, f, t, nx) => nx > .2 && nx < .8 ? '#ffe08a' : '#cf952f'); for (const [a, c] of [[.1, .1], [-.1, .1], [.1, -.1], [0, 0]]) live.push({ flame: [x + a, y + c, 1.07] }); lamps.push({ x: x + .1, y: y + .2, z: 1.4, r: 2.6, i: .9, shadow: false }); } else K.lamp(1.0, .42);
  if (h.kolam) kolam(b, 3.3, 5.5);
  if (h.grand) {
    // A toran of mango leaves and marigolds over the arch the television sits in.
    obj(); sideY(.2, 1.55, 3.3, 2.3, .26, (u, v) => { const x = mod(u, .22) - .11, len = .2 - Math.abs(mod(u, .66) - .33) * .16; if (v > .21) return '#f0961e'; return v > .21 - len && Math.abs(x) < .07 * (1 - (.21 - v) / len) + .012 ? (mod(u, .44) < .22 ? '#3f7a34' : '#5b9a4b') : null; }, 1);
    // Brass bells on chains either side of it.
    for (const x of [1.36, 4.98]) { obj(); sideY(.2, x, .2, 1.55, .95, (u, v) => { if (v > .3) return Math.abs(u - .1) < .018 ? (mod(v, .07) < .045 ? '#e7b84a' : '#8a5a24') : null; const w = .035 + (.3 - v) * .24; return v > .06 ? (Math.abs(u - .1) < w ? (u < .1 ? '#f0c25a' : '#b9832c') : null) : Math.hypot(u - .1, v - .035) < .035 ? '#8a5a24' : null; }, 1); }
    // A samai, the tall brass lamp, by the television, and a tanpura resting by the shelves.
    K.brass(5.2, .62, 0, .2, .12); obj(); soft(5.165, .585, .1, .07, .07, .82, {}, '#cf952f', { solid: false }); K.brass(5.2, .62, .9, .15, .1); K.diya(5.2, .62, 1.0);
    obj(); soft(7.32, .2, 0, .42, .36, .46, { r: .17, puff: .05 }, (u, v) => (Math.abs(v - .23) < .025 ? '#e7bd55' : '#9a5326'), { solid: false }); obj(); soft(7.49, .32, .42, .08, .08, 1.12, {}, (u, v) => (v > .9 && mod(v, .09) < .035 ? '#e7bd55' : '#5a2c14'), { solid: false });
    // A rangoli on the marble with a brass bowl of water and flowers in the middle of it.
    kolam(b, 4.9, 5.55); obj(); soft(4.6, 5.25, 0, .6, .6, .15, { inset: t => .09 * (1 - t) }, (u, v, f) => (f !== 't' ? '#b9832c' : Math.hypot(u, v) > .24 ? '#f0c25a' : '#3f7d8a'), { solid: false });
    obj(); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = .05 + .13 * noise(i, 4); soft(4.85 + Math.cos(a) * r, 5.5 + Math.sin(a) * r, .14, .1, .1, .05, { r: .05 }, ['#f0961e', '#fff0c4', '#e8517a'][i % 3], { solid: false }); }
  }
  for (let i = 0; i < (h.many ? 7 : 3); i++) for (const k of [0, .14]) { obj('shoes'); soft(6.9 + (i % 4) * .3 + k, 1.0 + Math.floor(i / 4) * .42, 0, .11, .27, .07, { r: .05, puff: .02 }, ['#7a4a2c', '#c9405f', '#34407f', '#e8b23a', '#4f7d3a', '#f0e2c4', '#5a3526'][i], { solid: false }); }
  K.marigolds('x', win.at - .1, win.w + .2);
  lamps.push({ x: 3.2, y: 1.5, z: 1.4, r: 4.6, i: .62, c: [.5, .74, 1.12], shadow: false }, { x: 3.4, y: 3.2, z: 3.1, r: 10, i: .74 }, { x: .5, y: 5.8, z: 1.7, r: 3.2, i: .42, shadow: false }, { x: 3.2, y: .7, z: 1.5, r: 2.2, i: .38, shadow: false }, { x: 6.4, y: 6.2, z: 2.8, r: 8, i: .5, shadow: false });
  K.seats = [...seats, { x: 2.35, y: 3.85, pose: 'sit' }, { x: 1.55, y: 5.45, dir: 'right' }, { x: 3.9, y: 5.4 }, { x: 6.7, y: 1.6 }, { x: 2.7, y: 6.3, dir: 'right' }]; K.you = h.seat === 'swing' ? { x: 2.55, y: 4.55 } : { x: 4.7, y: 3.45 }; K.dog = { x: 3.75, y: 4.05 }; quirks(b, K, h, 'living'); return K;
}
const kolam = (b, kx, ky, s = .9) => { b.obj(); b.top(kx - s, ky - s, 2 * s, 2 * s, .006, (u, v) => { const x = (u - s) / s, y = (v - s) / s, r = Math.hypot(x, y), p = Math.abs(Math.cos(Math.atan2(y, x) * 4)) ** .6; return r < .14 ? '#ffc648' : r < .2 ? '#fff6e2' : r < .2 + .3 * p ? '#e8517a' : r < .3 + .32 * p ? '#fff6e2' : r < .4 + .46 * p ? '#f0961e' : r < .5 + .5 * p ? '#fff6e2' : null; }); };

// A woven grass mat with a coloured edge.
const chatai = (b, x, y, w, d, h) => { b.obj(); b.top(x, y, w, d, .012, (u, v) => { const e = Math.min(u, w - u, v, d - v); return e < .07 ? h.rug[0] : e > .16 && e < .22 ? h.rug[2] : (Math.floor(u * 8) + Math.floor(v * 24)) % 2 ? '#d9bd84' : '#c9a869'; }); };

// ---------------- balcony: evening chai ----------------
function chai(b, h, R) {
  const K = kit(b, h, R), { box, soft, top, sideX, sideY, obj } = b, { lamps, live } = K, W = 6.6, D = 9;
  const tile = (x, y) => { const s = .5, u = mod(x, s), v = mod(y, s), q = (Math.floor(x / s) + Math.floor(y / s)) % 2; return u < .025 || v < .025 ? '#8c6a58' : q ? '#d8a07a' : '#f0dcbc'; };
  K.floor = h.feature === 'pillars' || h.art ? h.floor : tile; obj(); top(0, 0, R, R, 0, K.floor);
  // the house wall, with the living room glowing behind a door and a window
  obj(); const c = h.wallX; sideX(0, 0, R, 0, HT, (u, v) => { if (u > 4.3 && u < 5.75 && v < 2.25) return null; if (u > 1.2 && u < 3.1 && v > .85 && v < 2.1) return null; return v < .13 ? h.wood : v > HT - .1 ? mix(c, '#ffffff', .4) : h.art ? h.art(u, v, c) : v < .8 && mod(u, .4) < .02 ? mix(c, '#3b2418', .12) : c; }); top(-TH, 0, TH, R + TH, HT, mix(c, '#3b2418', .55)); K.ends('x'); K.base(); K.eave('x');
  obj(); sideX(-.1, 1.2, 1.9, .85, 1.25, (u, v) => { const m = mod(u, .95); if (m < .06 || v < .06 || v > 1.19 || u > 1.84) return h.wood; if (v < .5 && Math.abs(u - 1.35) < .3) return '#c98a50'; return v > .95 ? mix(h.curtain, '#ffe2a0', .5) : '#ffd98c'; }, 1); obj(); box(-.02, 1.1, .78, .2, 2.1, .08, h.wood, { solid: false }); for (const y of [1.45, 2.05, 2.65]) K.plant(.09, y, .86, .36, '#5b9a4b', ['#c4623a', '#e8b23a', '#2f7d86'][Math.floor(y)], 6);
  obj('door-living'); sideX(-.1, 4.3, 1.45, 0, 2.25, (u, v) => { if (u < .08 || u > 1.37 || v > 2.17) return h.wood; if (v < .5) return mix('#ffd98c', '#8a5430', .5 - v); if (Math.abs(u - .75) < .5 && v > 1.0 && v < 1.65) return Math.abs(u - .75) > .45 || v < 1.05 || v > 1.6 ? '#2b2030' : '#3f7d86'; return '#ffd98c'; }, 1); K.marigolds('x', 4.2, 1.65, 2.42, 2);
  // two clocks: here and there
  K.clock('x', 3.3, 1.5, 'clock', 7.66, .25); K.clock('x', 3.3, .85, 'clock', 2.16, .25);
  // the letterbox for voices
  obj('voicenote'); box(.02, 6.15, 1.05, .22, .5, .62, (u, v, f) => f === 'x' ? (v > .42 && v < .48 && u > .08 && u < .42 ? '#3b1410' : Math.hypot(u - .25, v - .2) < .1 ? '#ffe08a' : '#c4382e') : f === 't' ? '#e2574a' : '#8f251f', { solid: false });
  // railing toward the city
  if (h.rail === 'mud') { obj(); box(0, .0, 0, R, .24, .72, (u, v, f) => f === 't' ? '#f6ead2' : f === 'y' ? (v > .6 ? '#f6ead2' : v < .2 ? '#8c3b26' : Math.abs(mod(u, .5) - .25) + Math.abs(v - .4) * .9 < .12 ? '#f6ead2' : h.wallY) : h.wallY); for (const x of [1.6, 3.9]) K.pot(x, .12, .72, .13, '#b5563f', .22); }
  else if (h.rail === 'wood') { obj(); box(0, .0, 0, R, .1, .12, h.wood); obj(); for (let x = .1; x < R; x += .3) box(x, .03, .12, .1, .05, .7, mix(h.wood, '#c78a58', .3), { solid: false }); obj(); box(0, .0, .82, R, .14, .09, h.wood, { solid: false }); for (const x of [.05, 2.9, 5.75]) { obj(); box(x, .02, 0, .16, .16, 2.5, h.wood, { solid: false }); } }
  else {
  obj(); box(0, .0, 0, R, .12, .32, (u, v, f) => f === 't' ? '#e9d8bd' : mix(h.wallY, '#c9a98a', .35)); obj(); for (let x = .15; x < R; x += .24) box(x, .04, .32, .045, .045, .62, '#4a3444', { solid: false }); obj(); box(0, .0, .94, R, .13, .07, h.wood, { solid: false });
  }
  if (h.clothes) K.washing(.1, .3, 5.6, 2.15);
  K.bulbs([...Array(26)].map((_, i) => { const t = i / 25; return [.1 + t * (R - .3), .12, 2.35 - .32 * Math.abs(Math.sin(t * Math.PI * 3)) + .1]; }));
  for (const x of [2.93, 5.76]) { obj(); box(x, .02, .95, .05, .05, 1.5, '#4a3444', { solid: false }); }
  const sitAt = K.piece('chairs', 'Chairs and chai', [3.2, 2.5, .8], [-1, 1.4, -.8, 3], () => {
  // Chairs on a mat, a deck with a long bench, or a cot to sit on by the little stove.
  if (h.kin === 'flat') { obj(); top(1.35, 1.2, 3.8, 3.1, .012, (u, v) => mod(u, .32) < .03 ? '#6d4a34' : mix('#a8744a', '#8f5f3c', noise(Math.floor(u / .32), Math.floor(v * 2)))); K.chair(1.75, 1.6, h.cushions[0], 1, 'chair'); K.chair(1.75, 3.05, h.cushions[1], 1, 'chair'); obj(); soft(3.34, 2.44, 0, .16, .16, .4, {}, '#c9d2d6', { solid: false }); soft(2.95, 2.05, .38, .95, .95, .045, { r: .47 }, (u, v) => Math.hypot(u, v) > .42 ? '#c9d2d6' : '#a9d4da'); obj(); box(7.0, 1.4, 0, .5, 2.6, .42, h.wood); for (const [i, c] of [[0, h.cushions[0]], [1, h.cushions[2]], [2, h.cushions[1]]]) { obj(); soft(7.02, 1.5 + i * .82, .42, .46, .76, .13, { r: .1, puff: .05 }, c, { solid: false }); } }
  else if (h.kin === 'floor') { chatai(b, 1.45, 1.25, 3.6, 2.9, h); for (const y of [1.45, 2.95]) { obj('chair'); for (const [a, e] of [[0, 0], [.72, 0], [0, 1.05], [.72, 1.05]]) box(1.55 + a, y + e, 0, .08, .08, .38, h.wood); obj('chair'); box(1.57, y + .02, .3, .76, 1.09, .06, (u, v, f) => f === 't' ? (u < .06 || u > .7 || v < .06 || v > 1.03 ? h.wood : (Math.floor(u * 14) + Math.floor(v * 14)) % 2 ? '#f3e6c4' : h.cushions[0]) : h.wood); } K.table(2.95, 2.05, .95, .95, .42, .4); obj(); soft(6.4, 3.4, 0, .6, .6, .34, { inset: t => .06 * (1 - t) }, (u, v, f) => f === 't' ? '#3a2a28' : '#b5563f'); obj(); soft(6.5, 3.5, .34, .4, .4, .24, { inset: t => t > .8 ? .1 : .02 }, '#c9d2d6', { solid: false }); live.push({ flame: [6.7, 4.0, .08] }, { steam: [6.7, 3.7, .64] }); }
  else { chatai(b, 1.45, 1.25, 3.6, 2.9, h); K.chair(1.75, 1.6, h.cushions[0], 1, 'chair'); K.chair(1.75, 3.05, h.cushions[1], 1, 'chair'); K.table(2.95, 2.05, .95, .95, .42, .4); }
  K.cup(3.2, 2.35, .425, 'cups'); K.cup(3.55, 2.65, .425, 'cups', true, '#3e62a8'); obj('cups'); soft(3.45, 2.2, .425, .22, .22, .2, { inset: t => t > .7 ? .05 : .01 }, (u, v, f, t) => t > .85 ? '#8a5430' : '#d6dee2', { solid: false }); obj(); soft(3.12, 2.62, .425, .24, .24, .04, { inset: t => .04 * (1 - t) }, (u, v, f) => f === 't' ? (noise(Math.floor(u * 20), Math.floor(v * 20)) > .5 ? '#e8b05a' : '#b87333') : '#f4efe4', { solid: false });
  });
  obj(); box(1.0, 6.2, 0, 1.7, 1.2, .14, (u, v, f) => f === 't' ? (Math.min(u, 1.7 - u, v, 1.2 - v) < .1 ? h.rug[1] : mod(u, .3) < .05 ? h.rug[2] : h.rug[0]) : h.rug[0]); for (const [x, y, c] of [[1.05, 6.25, h.cushions[1]], [1.05, 6.85, h.cushions[2]]]) { obj(); soft(x, y, .14, .34, .52, .34, { r: .12, puff: .09 }, c, { solid: false }); } K.round(5.2, 6.7, .8, [h.rug[0], h.rug[1], h.rug[2], h.rug[3]]); K.brass(5.2, 6.7, .02, .2, .42);
  K.tulsi(5.7, 1.0, 0); K.plant(.55, 7.35, 0, 1.4, '#5b9a4b', '#2f6f78', 12); K.plant(.6, .7, 0, 1.25, '#4c8a49', '#c4623a', 10); K.plant(6.9, .55, 0, 1.0, '#6aa552', '#e0a030', 9); 
  K.diya(5.45, 1.45, 0); K.lamp(.5, 3.55, .5);
  // a cane swing chair near the front
  const X = 5.2, Y = 3.6, caneAt = K.piece('cane', 'Cane stool', [5.2, 3.6, .8], [-3, 1.6, -2, 3], () => {
  obj('chair'); soft(X - .5, Y - .5, 0, 1, 1, .08, {}, '#6d4a34'); obj('chair'); soft(X - .5, Y - .5, .34, 1, 1, .2, { puff: .08 }, (u, v) => mod(Math.atan2(v, u), .3) < .1 ? '#a87444' : '#d6a468'); obj('chair'); soft(X - .42, Y - .42, .5, .84, .84, .12, { puff: .06 }, h.cushions[2]);
  });
  lamps.push({ x: .5, y: 5, z: 1.6, r: 4.4, i: .7, shadow: false }, { x: .5, y: 2.1, z: 1.7, r: 3.4, i: .5, shadow: false }, { x: 3.4, y: 3, z: 3.2, r: 9, i: .5 }, { x: 5, y: 7, z: 2.6, r: 7, i: .3, shadow: false });
  K.seats = [{ x: 2.1, y: 1.95, z: .42, pose: 'sit' }, { x: 5.25, y: 3.65, z: .52, pose: 'sit' }, { x: 4.6, y: 1.05, dir: 'left' }, { x: 1.35, y: 5.6, dir: 'right' }, { x: 3.6, y: 4.75, pose: 'sit' }]; K.you = { x: 2.1, y: 3.4, z: .42, pose: 'sit' }; K.dog = { x: 3.0, y: 4.3 }; for (const [q, [dx, dy]] of [[K.seats[0], sitAt], [K.you, sitAt], [K.seats[1], caneAt]]) { q.x += dx; q.y += dy; } quirks(b, K, h, 'chai'); return K;
}

// ---------------- kitchen ----------------
function kitchen(b, h, R) {
  const K = kit(b, h, R), { box, soft, top, sideX, sideY, obj } = b, { lamps, live } = K;
  const accent = { modern: '#5f8f86', south: '#c98a3a', north: '#4f8f96', joint: '#d98a5a' }[h.key] ?? h.accent ?? '#5f8f86', stone = h.led ? '#3a3540' : '#4c4a4a';
  const splash = (u, v) => { if (v < .9 || v > 1.5 || u > 6.6) return null; const s = .3, a = Math.floor(u / s) + Math.floor(v / s); return mod(u, s) < .045 || mod(v, s) < .036 ? '#d9cdb8' : a % 2 ? mix(accent, '#f6efe0', .55) : '#f6efe0'; };
  const win = { wall: 'x', at: 1.5, w: 1.7, z: 1.0, h: 1.15 }; K.shell({ holes: [win], dadoY: splash });
  obj(); sideX(-.02, win.at, win.w, win.z, win.h, (u, v) => mod(u, .85) < .05 || v < .05 || v > 1.1 || u > 1.65 || Math.abs(v - .62) < .015 ? '#5a4338' : null); obj(); box(-.05, 1.4, .92, .26, 1.9, .08, h.wood, { solid: false }); K.plant(.1, 1.75, 1, .34, '#6aa552', '#c4623a', 7); K.plant(.1, 2.9, 1, .34, '#4f8f52', '#e8b23a', 7);
  // counter
  const front = (u, v, f) => f === 'y' ? (v < .09 ? '#3b2a26' : mod(u, .72) < .025 || v > .8 ? mix(accent, '#000000', .28) : Math.abs(mod(u, .72) - .36) < .1 && Math.abs(v - .68) < .018 ? '#f0d79a' : accent) : accent;
  obj(); box(.05, .04, 0, 6.5, .72, .86, front); obj(); box(.02, .02, .86, 6.58, .8, .06, (u, v, f) => f === 't' ? (noise(Math.floor(u * 20), Math.floor(v * 20)) > .93 ? mix(stone, '#ffffff', .3) : stone) : mix(stone, '#ffffff', .12)); const cz = .925;
  // stove, with dal on
  if (h.chulha) { obj('stove'); box(2.0, .1, cz, 1.15, .6, .3, (u, v, f) => f === 'y' ? (Math.abs(u - .3) < .14 && v < .22 ? '#ffb347' : Math.abs(u - .84) < .14 && v < .22 ? '#ff7a2e' : v > .25 ? '#f6ead2' : '#b0683c') : '#c07c4c', { solid: false }); obj('stove'); soft(2.08, .16, cz + .3, .46, .46, .3, { inset: t => t > .8 ? .06 : .05 * Math.abs(t - .4) }, (u, v, f, t, nx) => f === 't' ? '#f0b83a' : nx > .2 && nx < .7 ? '#7a6a68' : '#4a3f44', { solid: false }); live.push({ steam: [2.32, .42, cz + .66], big: true }); obj('stove'); soft(2.62, .18, cz + .3, .46, .46, .05, {}, '#26222a', { solid: false }); obj('stove'); soft(2.7, .24, cz + .35, .32, .32, .04, { puff: .03 }, '#ecd0a0', { solid: false }); for (const x of [2.3, 2.84]) live.push({ flame: [x, .72, cz + .08] }); lamps.push({ x: 2.6, y: 1.3, z: 1.3, r: 2.4, i: .7, shadow: false }); K.matka(.95, 5.55); }
  else {
  obj('stove'); box(2.05, .16, cz, 1.05, .52, .06, (u, v, f) => f === 't' ? '#20202a' : '#c9d2d6', { solid: false }); for (const x of [2.32, 2.84]) { obj('stove'); soft(x - .16, .26, cz + .06, .32, .32, .025, {}, (u, v) => Math.hypot(u, v) > .1 ? '#5a5a66' : '#ff9a3a', { solid: false }); } obj('stove'); soft(2.1, .22, cz + .09, .44, .44, .27, { inset: t => t > .9 ? 0 : .02 }, (u, v, f, t, nx) => f === 't' ? '#f0b83a' : nx > .2 && nx < .7 ? '#eef3f1' : '#a9b6bb', { solid: false }); live.push({ steam: [2.32, .44, cz + .42], big: true }); obj('stove'); soft(2.62, .24, cz + .09, .44, .44, .09, { inset: t => .07 * (1 - t) }, (u, v, f) => f === 't' ? '#26222a' : '#37323c', { solid: false }); obj('stove'); box(3.02, .44, cz + .12, .3, .05, .04, '#3b2418', { solid: false }); live.push({ steam: [2.84, .46, cz + .2] });
  // chimney
  obj(); soft(2.1, .02, 1.98, .95, .5, .16, { r: .02 }, h.led ? '#5b5763' : '#b9c4c9', { solid: false }); obj(); box(2.4, .02, 2.12, .35, .3, .55, h.led ? '#6d6977' : '#c9d2d6', { solid: false });
  }
  // shelves of jars: what the family left for each other
  obj(); box(3.35, .02, 1.56, 3.1, .34, .06, h.wood, { solid: false }); obj(); box(3.35, .02, 2.16, 3.1, .34, .06, h.wood, { solid: false }); obj(); box(3.4, .3, 1.535, 3.0, .03, .025, '#ffe2a6', { solid: false, glow: 1 }); lamps.push({ x: 4.1, y: .7, z: 1.5, r: 2.6, i: .8, shadow: false }, { x: 5.7, y: .7, z: 1.5, r: 2.6, i: .8, shadow: false });
  const J = [['jar-pickle', '#c8641e', '#7d2418', .15, .36], ['jar-dabba', '#c3ced3', '#e6edef', .19, .27], ['jar-biscuit', '#3e62a8', '#f0c25a', .18, .29], ['jar-laddoo', '#f0a02e', '#b8315f', .17, .3], ['jar-chai', '#4f7d3a', '#d9a02e', .14, .37]]; J.forEach(([n, c, l, r, t], i) => K.jar(3.66 + i * .59, .19, 1.62, r, t, c, l, n));
  for (let i = 0; i < 7; i++) { obj(); const x = 3.6 + i * .4; i % 3 === 2 ? (soft(x - .14, .06, 2.22, .28, .28, .2, {}, '#cf952f', { solid: false })) : soft(x - .13, .06, 2.22, .26, .26, .1 + .12 * noise(i, 2), {}, i % 2 ? '#d6dee2' : '#e7edef', { solid: false }); }
  // on the counter: mixer, masala box, veg, water filter
  obj(); soft(.5, .2, cz, .32, .32, .22, { r: .06 }, '#f0ede4', { solid: false }); soft(.54, .24, cz + .22, .24, .24, .26, { inset: t => .03 * (1 - t) }, (u, v, f, t) => t > .85 ? '#3b2418' : '#cfdde0', { solid: false }); obj(); soft(3.55, .22, cz, .48, .48, .1, {}, (u, v, f) => { if (f !== 't') return '#b9c4c9'; const r = Math.hypot(u, v), a = Math.floor((Math.atan2(v, u) + Math.PI) / (Math.PI / 3)); return r < .06 ? '#f3e6c4' : r > .2 ? '#dfe7ea' : ['#d9a02e', '#b5341e', '#7a4a2c', '#e8c25a', '#5a3526', '#4f7d3a'][a % 6]; }, { solid: false }); obj(); soft(4.35, .2, cz, .5, .4, .12, { inset: t => .06 * (1 - t) }, '#c99a63', { solid: false }); for (const [x, y, c] of [[4.42, .28, '#d8402e'], [4.58, .36, '#d8402e'], [4.68, .26, '#5b9a4b'], [4.5, .42, '#8a4a7a'], [4.72, .42, '#f0a02e']]) { obj(); soft(x - .07, y - .07, cz + .08, .14, .14, .13, { puff: .03 }, c, { solid: false }); }
  obj(); box(5.1, .12, cz, .75, .5, .02, (u, v, f) => u > .06 && u < .69 && v > .06 && v < .44 ? '#8b979c' : '#dfe7ea', { solid: false }); obj(); soft(5.42, .1, cz, .06, .06, .34, {}, '#eef3f1', { solid: false }); box(5.42, .12, cz + .3, .06, .2, .05, '#eef3f1', { solid: false });
  // fridge with drawings on it
  obj(); box(6.75, .04, 0, .95, .8, 1.85, (u, v, f) => f === 'y' ? (Math.abs(v - 1.2) < .015 ? '#7d8a90' : u < .1 && (v > 1.3 && v < 1.6 || v > .8 && v < 1.12) ? '#f7fbfa' : u > .3 && u < .62 && v > 1.32 && v < 1.66 ? (Math.hypot(u - .46, v - 1.52) < .08 ? '#f0961e' : v < 1.42 ? '#5b9a4b' : '#fdf6e4') : u > .55 && u < .82 && v > .75 && v < 1.0 ? (mod(v, .06) < .02 ? '#6f7fc4' : '#ffe9a8') : Math.hypot(u - .3, v - .9) < .04 ? '#c9405f' : h.led ? '#b9c4c9' : '#c4483a') : h.led ? '#d6dee2' : '#d8604f');
  const tableAt = K.piece('dining', h.kin === 'flat' ? 'Kitchen island' : 'Eating table', [3.65, 3.3, 1], [-1.6, 1.6, -.7, 2.6], () => {
  // where the family eats, with a plate set for someone who is away: a table, an island to lean on, or a low board
  const floorish = h.kin === 'floor', z = h.kin === 'flat' ? .985 : floorish ? .305 : .745;
  if (h.kin === 'flat') { obj(); box(2.7, 2.75, 0, 1.95, 1.2, .9, (u, v, f) => f === 't' ? stone : mod(u, .65) < .025 ? mix(accent, '#000000', .3) : v > .7 ? mix(accent, '#ffffff', .2) : accent); obj(); box(2.6, 2.6, .9, 2.15, 1.5, .08, (u, v, f) => f === 't' ? (noise(Math.floor(u * 20), Math.floor(v * 20)) > .93 ? '#ffffff' : '#e8e4da') : '#c9c4b8'); }
  else if (floorish) K.table(2.6, 2.6, 2.1, 1.45, .3, .1); else K.table(2.6, 2.6, 2.1, 1.45, .74, .1);
  const plate = (x, y, n) => { obj(n); soft(x - .22, y - .22, z, .44, .44, .03, { inset: t => .03 * (1 - t) }, (u, v, f) => { if (f !== 't') return '#aebcc2'; const r = Math.hypot(u, v); if (r > .18) return '#e7edef'; if (Math.hypot(u + .07, v + .06) < .07) return '#f0b83a'; if (Math.hypot(u - .08, v + .05) < .06) return '#5b9a4b'; if (Math.hypot(u, v - .08) < .08) return '#f6ecd4'; return '#cfd8db'; }, { solid: false }); }; plate(3.0, 3.0, 'plate'); plate(4.25, 3.0, 'plate'); plate(3.0, 3.7, 'plate'); obj(); soft(3.45, 3.1, z, .36, .36, .18, { inset: t => .05 * (1 - t) }, (u, v, f) => f === 't' ? (noise(Math.floor(u * 20), Math.floor(v * 20)) > .5 ? '#f3dfae' : '#e6c67e') : '#cf952f', { solid: false }); live.push({ steam: [3.63, 3.28, z + .24] }); K.cup(3.95, 3.55, z);
  for (const [i, [x, y]] of [[2.0, 2.75], [2.0, 3.45], [5.0, 2.75], [5.0, 3.45]].entries()) { const c = h.cushions[i < 2 ? 0 : 1]; obj();
    if (h.kin === 'flat') { soft(x + .19, y + .19, 0, .08, .08, .55, {}, '#c9d2d6'); soft(x + .03, y + .03, .55, .4, .4, .09, { r: .2 }, c, { solid: false }); }
    else if (floorish) soft(x, y, 0, .5, .5, .09, { r: .1, puff: .04 }, (u, v) => mod(u + v, .2) < .06 ? '#d9bd84' : c);
    else soft(x, y, 0, .46, .46, .46, { inset: t => t > .8 ? 0 : .06 }, (u, v, f, t) => t > .8 ? c : h.wood); }
  if (h.kin === 'flat') { obj(); box(1.25, .12, cz, .55, .45, .34, (u, v, f) => f === 'y' ? (u < .38 && v > .05 && v < .29 ? '#2a2a44' : mod(v, .08) < .03 ? '#e8e4da' : '#8a9096') : '#c9d2d6', { solid: false }); }
  });
  for (const q of K.seatsToo = [{ x: 5.25, y: 3.0 }, { x: 2.25, y: 3.7 }]) { q.x += tableAt[0]; q.y += tableAt[1]; }
  K.door('x', 4.3, 'living'); K.pot(.55, 6.2, 0, .3, '#b5563f', .5); obj(); soft(.4, 6.05, .5, .3, .3, .05, {}, '#8a5430', { solid: false }); K.plant(.65, 7.4, 0, 1.3, '#5b9a4b', '#e0a030', 11); K.marigolds('x', 4.2, 1.35, 2.45, 2); obj(); soft(6.5, 3.2, 0, .55, .55, .4, { inset: t => .05 * Math.abs(t - .5) }, (u, v, f, t) => f === 't' ? '#f3dfae' : mod(t, .3) < .1 ? '#a87444' : '#d6b078');
  lamps.push({ x: 3.6, y: 3.2, z: 2.7, r: 9.5, i: .85 }, { x: 4.5, y: .9, z: 2.0, r: 3, i: .5, shadow: false }, { x: 2.5, y: .8, z: 1.8, r: 2.2, i: .5, shadow: false }, { x: 6, y: 6.4, z: 2.6, r: 7, i: .45, shadow: false });
  const sat = h.kin === 'flat' ? .56 : h.kin === 'floor' ? .06 : .4; K.seats = [{ x: 2.55, y: 1.3, dir: 'up' }, { ...K.seatsToo[0], z: sat, pose: 'sit' }, { ...K.seatsToo[1], z: sat, pose: 'sit' }, { x: 1.0, y: 3.9, dir: 'right' }, { x: 3.2, y: 5.4 }]; K.you = { x: 4.6, y: 1.35 }; K.dog = { x: 1.5, y: 5.6 }; quirks(b, K, h, 'kitchen'); return K;
}

// ---------------- archive: a door for every year ----------------
const FONT = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
const digits = (s, px, py) => { const i = Math.floor(px / 4), c = px - i * 4; return i >= 0 && i < s.length && c < 3 && py >= 0 && py < 5 && (FONT[s[i]][py] >> (2 - c)) & 1; };
export const WORLDS = {
  hills: (u, v) => { const r = (f, a, o) => o + a * Math.sin(u * f + o * 9); if (v < r(5, .1, .5)) return mod(u, .16) < .05 && v > .3 ? '#1f4a3a' : '#2f6a4a'; if (v < r(4, .16, .95)) return '#5a93a0'; if (v < r(3, .2, 1.35)) return '#9cc0cc'; return v > 1.6 ? '#f3d9b8' : '#e9e6da'; },
  sea: (u, v) => v < .42 ? (Math.hypot(u - .4, (v - .2) * 2) < .05 ? '#a87444' : '#e8c68a') : v < .5 ? '#fff6e2' : v < 1.05 ? (mod(v + Math.sin(u * 9) * .03, .14) < .035 ? '#bfe6e0' : '#3f97a6') : Math.hypot(u - .72, v - 1.25) < .2 ? '#ffd76a' : v < 1.4 ? '#f5a267' : '#d97a86',
  monsoon: (u, v) => { if (mod(u * 3 + v * 1.2, .26) < .035 && mod(v * 7 + u * 5, 1) < .6) return '#dcebf0'; return v < .35 ? '#4a5a6a' : v < .8 ? (mod(u, .3) < .2 && v < .55 + noise(Math.floor(u / .3), 2) * .3 ? '#3c4a5e' : '#6d8494') : '#8ba2ae'; },
  diwali: (u, v) => { const d = mod(u, .22) - .11; for (const y of [.28, .62, 1.0]) { if (Math.hypot(d, (v - y - .06) * .8) < .04) return '#fff0a0'; if (Math.abs(v - y) < .03 && Math.abs(d) < .06) return '#e8743b'; } if (v > 1.35 && noise(Math.floor(u * 22), Math.floor(v * 22)) > .9) return ['#ffd45a', '#ff8ab0', '#8fd0ff'][Math.floor(u * 9) % 3]; return v < 1.2 ? '#6a2f52' : '#2d2350'; },
  train: (u, v) => { if (v < .5) return v > .44 ? '#c99a3c' : '#2f5a8a'; if (v > 1.7) return '#2f5a8a'; if (mod(u, .56) < .08 || v < .58 || v > 1.62) return '#8fb3c9'; if (noise(Math.floor(u * 9), Math.floor(v * 9)) > .86 && v < 1.1) return '#ffe2a0'; return v < .85 ? '#1d2a44' : '#2a3a5e'; },
  terrace: (u, v) => { const k = Math.abs(u - .62) + Math.abs(v - 1.4); if (k < .17) return u > .62 === v > 1.4 ? '#e8434a' : '#ffd45a'; if (Math.abs(u - .62 - (1.4 - v) * .4) < .015 && v < 1.4 && v > .5) return '#fff6e2'; return v < .3 ? '#d9b08a' : v < .55 ? (mod(u, .12) < .03 ? '#c99a78' : '#e9caa6') : '#9fd0e6'; },
};
function archive(b, h, R, { memories = [] } = {}) {
  const K = Object.assign(kit(b, h, R), { doors: [], portals: [] }), { box, soft, top, sideX, sideY, obj } = b, { lamps } = K, deep = { modern: '#39566b', south: '#6a3a30', north: '#7a3350', joint: '#3f6a5e' }[h.key] ?? '#39566b';
  const pat = (u, v) => v > 2.3 && v < 2.5 ? (Math.abs(mod(u, .24) - .12) + Math.abs(v - 2.4) < .08 ? '#f0c25a' : mix(deep, '#000000', .3)) : v > .13 && v < HT - .1 ? (Math.abs(mod(u, .5) - .25) < .02 && Math.abs(mod(v, .5) - .25) < .05 ? mix(deep, '#ffffff', .18) : deep) : null;
  K.shell({ dadoX: pat, dadoY: pat, floor: h.key === 'south' || h.key === 'joint' ? h.floor : (x, y) => { const p = .2, k = Math.floor(x / p), s = mod(y + (k % 2) * .6 + noise(k, 1), 1.2); return mod(x, p) < .02 || s < .02 ? '#5e3c28' : mix('#a06a44', '#b98055', noise(k, Math.floor((y + (k % 2) * .6 + noise(k, 1)) / 1.2))); } });
  /* The last door is always waiting for the next one. */ const doors = [...memories.slice(-5)]; while (doors.length < 6) doors.push({ id: `m-new-${doors.length}`, blank: true });
  doors.forEach((m, i) => { const waiting = m.blank, wall = i % 2 ? 'x' : 'y', at = .55 + Math.floor(i / 2) * 1.95, w = 1.3, H = 2.12, view = waiting ? (u, v) => mod(u, .55) < .03 || Math.abs(v - .9) < .02 ? mix(h.wood, '#000000', .35) : Math.hypot(u - .95, v - .85) < .05 ? '#f0c25a' : h.wood : WORLDS[m.world] ?? WORLDS.hills; const f = (u0, v) => { const u = wall === 'x' ? w - u0 : u0, a = Math.abs(u - w / 2) / (w / 2), y0 = H - .5 + .5 * Math.sqrt(Math.max(0, 1 - a * a)); if (v > y0) return null; if (u < .1 || u > w - .1 || v > y0 - .1 || v < .06) return '#d9a02e'; return view(u - .1, v - .06); };
    const tone = { hills: [.7, .9, .8], sea: [1.1, .7, .55], monsoon: [.6, .75, 1], diwali: [1.1, .6, .75], train: [.5, .65, 1.1], terrace: [.75, .95, 1.1] }[m.world] ?? [.8, .9, 1]; const door = obj(m.id); K.portals.push({ id: door, name: m.id, wall, at, w, H, world: m.world, blank: waiting, photo: Boolean(m.photo), year: m.year }); if (m.photo) K.doors.push({ id: door, wall, at: at + .06, z: .02, w: w - .12, h: H - .02, photo: m.photo }); wall === 'x' ? sideX(.03, at, w, .02, H, f, waiting ? 0 : 1) : sideY(.03, at, w, .02, H, f, waiting ? 0 : 1);
    obj(m.id); const pw = 21 / 24, px = at + w / 2 - pw / 2, plate = (u, v) => { const q = Math.floor((wall === 'x' ? pw - u : u) * 24), r = 6 - Math.floor(v * 29); return !waiting && digits(String(m.year), q - 3, r) ? '#fff2c8' : '#7d2418'; }; wall === 'x' ? sideX(.06, px, pw, 2.2, 9 / 29, plate) : sideY(.06, px, pw, 2.2, 9 / 29, plate);
    lamps.push(wall === 'x' ? { x: .7, y: at + w / 2, z: 1.0, r: 2.9, i: waiting ? .4 : .95, c: tone, shadow: false } : { x: at + w / 2, y: .7, z: 1.0, r: 2.9, i: waiting ? .4 : .95, c: tone, shadow: false }); });
  // Real family photos in small frames between the doors, two on each wall.
  for (const wall of ['x', 'y']) K.pictures(wall, [[1.93, .95, .5, .64], [3.88, .95, .5, .64]], 'photos');
  if (h.kin === 'flat') K.rug(1.75, 1.6, 3.7, 3.3, h.rug); else if (h.kin === 'floor') chatai(b, 1.6, 1.5, 3.9, 3.5, h); else K.round(3.6, 3.2, 1.95, ['#2f4858', '#e9d8bd', '#c98b34', '#7a3350', '#e9d8bd']);
  // reading table: the paper, an album, a lamp
  K.piece('reading', 'Reading table', [3.55, 3.1, .8], [-.6, 1.6, -.8, 2.6], () => {
  K.table(2.7, 2.55, 1.75, 1.15, .5, .12); const z = .505; obj('paper'); box(2.95, 2.75, z, .55, .75, .05, (u, v, f) => f === 't' ? (v < .16 ? (mod(u, .09) < .05 && v > .05 ? '#3b2418' : '#fdf6e4') : u < .26 && v < .42 ? '#a9b6bb' : mod(v, .07) < .025 && u > .04 && u < .51 ? '#9a8d7a' : '#fdf6e4') : '#e6dcc4', { solid: false }); obj(); box(3.72, 2.8, z, .5, .4, .09, (u, v, f) => f === 't' ? (u < .05 || u > .45 || v < .05 || v > .35 ? '#d9a02e' : Math.hypot(u - .25, v - .2) < .08 ? '#f3d9a0' : '#862145') : '#f4ead6', { solid: false }); obj(); soft(3.95, 3.3, z, .24, .24, .05, {}, '#8a5430', { solid: false }); soft(4.04, 3.39, z + .05, .06, .06, .3, {}, '#d9a02e', { solid: false }); obj(); soft(3.88, 3.23, z + .3, .38, .38, .2, { inset: t => .1 * t }, () => '#ffe2a6', { solid: false, glow: 1 }); lamps.push({ x: 4.1, y: 3.5, z: 1.35, r: 3, i: .7, shadow: false });
  });
  const satAt = K.piece('sit', h.kin === 'house' ? 'Chair' : 'Cushions', [2.0, 3.0, .7], [-.9, 2.5, -1.2, 3], () => {
  if (h.kin === 'flat') for (const [x, y, c] of [[1.55, 2.6, h.cushions[0]], [3.0, 4.7, h.cushions[1]]]) { obj(); soft(x, y, 0, .95, .95, .55, { r: .42, inset: t => t > .5 ? (t - .5) * .5 : .08 * (1 - t) }, (u, v) => mod(Math.atan2(v, u), 1.05) < .08 ? mix(c, '#000000', .2) : c); }
  else if (h.kin === 'floor') { obj(); soft(1.5, 2.3, 0, .9, 1.8, .2, { r: .12, puff: .08 }, (u, v) => mod(v, .26) < .06 ? '#fbf0d6' : h.cushions[0]); obj(); soft(1.5, 2.4, .2, .3, 1.6, .28, { r: .14, puff: .1 }, h.cushions[1], { solid: false }); }
  else K.chair(1.75, 2.8, h.cushions[1], 1);
  });
  // the trunk everything came out of: old letters and recipes go in it
  obj('trunk'); box(5.75, 1.75, 0, 1.05, .7, .5, (u, v, f) => f === 't' ? (mod(u, .35) < .05 ? '#d9a02e' : '#2f6f78') : mod(f === 'y' ? u : u, .35) < .05 || v > .44 ? '#d9a02e' : f === 'y' && Math.abs(u - .52) < .08 && Math.abs(v - .34) < .07 ? '#f0c25a' : '#275c64'); K.brass(6.1, 2.05, .5, .11, .36); K.photo(6.35, 2.05, .5);
  K.plant(.6, 6.75, 0, 1.3, '#4c8a49', '#c4623a', 11); K.plant(6.75, .55, 0, 1.2, '#5b9a4b', '#e8dcc4', 10);
  lamps.push({ x: 3.4, y: 3.4, z: 3.0, r: 9.5, i: .72 }, { x: 6.4, y: 6.4, z: 2.8, r: 7, i: .4, shadow: false });
  K.seats = [{ x: 2.1, y: 3.15, z: { flat: .4, floor: .14, house: .42 }[h.kin], pose: 'sit' }, { x: 5.1, y: 2.4 }, { x: 2.6, y: 5.0, pose: 'sit' }, { x: 5.4, y: 4.4 }, { x: 1.3, y: 6.2, dir: 'right' }]; K.you = { x: 4.3, y: 4.5 }; K.dog = { x: 3.3, y: 4.5 }; K.seats[0].x += satAt[0]; K.seats[0].y += satAt[1]; quirks(b, K, h, 'archive'); return K;
}

// ---------------- the courtyard: Sultan's place ----------------
function pets(b, h, R) {
  const K = kit(b, h, R), { box, soft, top, sideX, sideY, obj } = b, { lamps } = K, wall = mix(h.wallY, h.feature === 'arches' ? '#d98a6a' : '#e0b080', .35);
  const lawn = (x, y) => { const path = Math.abs(x - 3.2 - .5 * Math.sin(y * .7)) < .62; if (path) { const s = .62, a = mod(y, s), k = Math.floor(y / s); return a < .06 ? '#6f9a48' : mix('#d8c3a0', '#c9ae88', noise(k, 3)); } const n = noise(Math.floor(x * 14), Math.floor(y * 14)); return n > .95 ? '#a9cf6a' : n > .82 ? '#6c9a48' : n < .015 ? '#fff0c4' : mix('#7fae55', '#76a44e', noise(Math.floor(x * 2), Math.floor(y * 2))); };
  K.floor = lawn; obj(); top(0, 0, R, R, 0, lawn); K.base('#6a4230', '#5b8a42'); K.ends('xy', 1.3);
  // low painted boundary wall with diya nooks
  const brick = (u, v) => { if (v > 1.2) return h.wood; const a = mod(u, .8) - .4; if (v > .45 && v < .85 && Math.abs(a) < .13 * Math.sqrt(Math.max(0, 1 - ((v - .45) / .4) ** 3)) + .02) return '#7d4a34'; return v < .2 ? mix(wall, '#7a4a2c', .4) : wall; };
  obj(); sideX(.0, 0, R, 0, 1.3, brick); sideY(.0, 0, R, 0, 1.3, brick); top(-TH, -TH, TH, R + TH, 1.3, mix(wall, '#ffffff', .25)); top(-TH, -TH, R + TH, TH, 1.3, mix(wall, '#ffffff', .25)); for (const y of [1.2, 2.8, 5.2]) K.diya(.0, y, .48); for (const x of [1.2, 6.0]) K.diya(x, .0, .48);
  // kennel
  const X = 1.25, Y = .75; obj(); box(X, Y, 0, 1.5, 1.2, .85, (u, v, f) => f === 'y' ? (Math.abs(u - .75) < .36 && v < .5 + Math.sqrt(Math.max(0, .13 - (u - .75) ** 2)) * .6 ? '#4a2a20' : mod(v, .17) < .025 ? '#a86a3a' : '#d99a58') : mod(v, .17) < .025 ? '#8f552e' : '#c08044'); obj(); for (let i = 0; i < 17; i++) { const t = i / 17; box(X - .12, Y - .1 + t * .7, .85 + t * .62, 1.74, .09, .06, i % 3 ? '#c4382e' : '#a32c26', { solid: i % 5 === 0 }); box(X - .12, Y + 1.3 - t * .7 - .09, .85 + t * .62, 1.74, .09, .06, i % 3 ? '#d8483a' : '#b5342b', { solid: false }); } obj(); sideY(Y + 1.21, X + .4, 17 / 24, .6, 7 / 29, (u, v) => { const x = Math.floor(u * 24) - 1, y = 5 - Math.floor(v * 29), i = Math.floor(x / 4), c = x - i * 4, M = [[5, 7, 7, 5, 5], [7, 5, 5, 5, 7], [7, 2, 2, 2, 2], [7, 2, 2, 2, 7]]; return x >= 0 && i < 4 && c < 3 && y >= 0 && y < 5 && (M[i][y] >> (2 - c)) & 1 ? '#7d2418' : '#fff2c8'; });
  // tree with a swing of lights
  obj(); soft(5.15, .75, 0, .5, .5, 1.9, { inset: t => .1 * t }, (u, v, f, t) => mod(u * 9 + t * 5, 1) < .25 ? '#5e3c28' : '#7d5236'); obj(); for (const [x, y, z, r] of [[5.4, 1.0, 1.7, 1.0], [4.75, .75, 1.75, .7], [6.05, 1.15, 1.75, .75], [5.35, 1.55, 1.65, .7], [5.4, .95, 2.25, .75]]) soft(x - r, y - r, z, 2 * r, 2 * r, r * 1.05, { puff: r * .5 }, (u, v) => { const n = noise(Math.floor((u + x) * 12), Math.floor((v + y) * 12)); return n > .93 ? '#f0961e' : n > .6 ? '#6ba04b' : n > .25 ? '#568c40' : '#47793a'; }, { solid: false }); K.bulbs([...Array(14)].map((_, i) => { const t = i / 13; return [.2 + t * 4.4, .15 + t * .5, 1.75 - .3 * Math.sin(t * Math.PI) + t * .2]; }));
  // bowls, ball, photos of Sultan on the wall side, a water pot
  for (const [x, c, f, n] of [[2.2, '#c4382e', '#a8703c', 'bowl'], [2.72, '#3e62a8', '#9fd8e6', 'bowl']]) { obj(n); soft(x - .22, 2.7, 0, .44, .44, .15, { inset: t => .06 * t }, (u, v, s) => s === 't' ? (Math.hypot(u, v) < .15 ? f : mix(c, '#ffffff', .2)) : c, { solid: false }); }
  obj('ball'); soft(3.9, 5.25, 0, .3, .3, .28, { inset: t => .15 - Math.sqrt(Math.max(0, .0225 - ((t - .5) * .3) ** 2)) }, (u, v, f, t) => Math.abs(u - .02) < .03 || Math.abs(t - .55) < .08 ? '#fff6e2' : '#e8434a', { solid: false });
  obj('petphoto'); sideX(.03, 3.5, 1.0, .3, .8, (u, v) => { const a = Math.min(u, 1 - u, v, .8 - v); if (a < .06) return '#8a5430'; if (a < .1) return '#fbf4e4'; const x = u - .5, y = v - .4; if (Math.hypot(x, y - .05) < .16) return Math.hypot(Math.abs(x) - .06, y - .08) < .022 || Math.hypot(x, y) < .025 ? '#251513' : y < 0 ? '#fbeedb' : '#d1935a'; if (Math.hypot(Math.abs(x) - .15, y - .16) < .07) return '#a86a3a'; return y < -.12 ? '#6ba04b' : '#9fd0e6'; });
  K.pot(.75, 6.2, 0, .3, '#b5563f', .5); K.door('x', 6.9, 'kitchen'); K.tulsi(6.6, 2.4, 0); K.plant(.55, 4.95, 0, 1.1, '#4c8a49', '#e0a030', 9); for (let i = 0; i < 16; i++) { const a = i % 2; const x = a ? .3 + noise(i, 1) * .3 : 3.1 + noise(i, 2) * 1.4, y = a ? .4 + noise(i, 4) * 6 : .28 + noise(i, 5) * .25; obj(); for (let k = 0; k < 4; k++) K.leaf(x, y, 0, .2, .07, k * 1.6, .32, '#5b9a4b'); soft(x - .06, y - .06, .26, .12, .12, .1, { puff: .03 }, ['#f0961e', '#e8517a', '#ffd45a', '#fff6e2'][i % 4], { solid: false }); }
  // a bench
  obj(); for (const y of [2.95, 4.35]) box(5.6, y, 0, .5, .1, .4, '#4a3444'); obj(); box(5.55, 2.85, .4, .62, 1.75, .07, (u, v, f) => f === 't' && mod(u, .16) < .03 ? '#6d4a34' : '#a8744a');
  lamps.push({ x: 3.4, y: 3.6, z: 3.4, r: 11, i: .66 }, { x: 1, y: 1, z: 2, r: 5, i: .3, shadow: false }, { x: 6.2, y: 6.2, z: 2.8, r: 8, i: .4, shadow: false });
  K.seats = [{ x: 5.8, y: 3.3, z: .4, pose: 'sit' }, { x: 2.0, y: 4.6, pose: 'sit' }, { x: 6.2, y: 5.0 }, { x: 1.4, y: 3.6, dir: 'right' }]; K.you = { x: 4.6, y: 3.35 }; K.dog = { x: 3.35, y: 3.75, big: true }; K.cat = { x: 6.6, y: -.1, z: 1.3 }; K.outside = true; quirks(b, K, h, 'pets'); return K;
}
// ---------------- the bedroom ----------------
function bedroom(b, h, R) {
  const K = kit(b, h, R), { box, soft, top, sideX, sideY, obj } = b, { lamps } = K, low = h.kin === 'floor';
  const win = { wall: 'x', at: 4.4, w: 1.8, z: .85, h: 1.3 }; K.shell({ holes: [win] });
  obj(); sideX(-.02, win.at, win.w, win.z, win.h, (u, v) => mod(u, .9) < .05 || v < .05 || v > win.h - .05 || u > win.w - .05 || Math.abs(v - .7) < .02 ? '#5a4338' : null);
  obj(); for (const y of [win.at - .24, win.at + win.w - .06]) soft(.03, y, .55, .14, .34, 1.85, { r: .05 }, u => mix(h.curtain, '#000000', mod(u, .1) < .04 ? .18 : 0), { solid: false }); obj(); box(.06, win.at - .35, 2.4, .05, win.w + .7, .05, '#c99a3c', { solid: false });
  // the bed, its head against the back wall
  const X = 1.3, W = 2.6, L = 3.1, hz = low ? .3 : .46;
  const bedAt = K.piece('bed', 'Bed', [2.6, 2.0, .8], [-.4, 2, 0, 2.5], () => {
  obj(); box(X, .08, 0, W, .16, low ? .9 : 1.35, (u, v, f) => f !== 'y' ? h.wood : u < .12 || u > W - .12 || v > (low ? .78 : 1.2) ? mix(h.wood, '#000000', .25) : mod(u, .4) < .03 ? mix(h.wood, '#000000', .2) : mix(h.wood, '#c78a58', .3));
  if (low) { for (const [a, e] of [[0, 0], [W - .1, 0], [0, L - .1], [W - .1, L - .1]]) { obj(); box(X + a, .24 + e, 0, .1, .1, hz, h.wood); } } else { obj(); box(X, .24, 0, W, L, .3, h.wood); }
  obj('q-razai'); soft(X + .04, .28, hz - .14, W - .08, L - .08, .24, { r: .12, puff: .05 }, (u, v, f) => f === 't' && v < -.65 ? '#f8f2e4' : f === 't' ? (mod(u + v, .5) < .07 || mod(u - v, .5) < .07 ? h.cushions[2] : h.sofaLite) : h.cushions[0]);
  obj('q-razai'); for (const a of [.22, 1.4]) soft(X + a, .42, hz + .1, .98, .58, .18, { r: .18, puff: .1 }, '#fbf6ea', { solid: false }); obj('q-razai'); soft(X + .1, 2.35, hz + .09, W - .2, .8, .14, { r: .14, puff: .07 }, (u, v) => mod(u, .34) < .1 ? '#fbf0d6' : h.cushions[1], { solid: false });
  });
  // a side table with a lamp and the alarm clock
  obj(); box(.35, .15, 0, .7, .6, .62, (u, v, f) => f === 'y' && Math.abs(u - .35) < .09 && Math.abs(v - .42) < .025 ? '#e7bd55' : h.wood); obj(); soft(.55, .28, .62, .1, .1, .28, {}, '#c99a3c', { solid: false }); obj(); soft(.4, .18, .86, .4, .4, .26, { inset: t => .09 * t }, () => '#ffe2a6', { solid: false, glow: 1 }); lamps.push({ x: .9, y: .8, z: 1.3, r: 3, i: .8, shadow: false });
  obj('q-alarm'); soft(.82, .45, .62, .2, .14, .2, { r: .07 }, (u, v, f) => f === 't' ? '#c4342e' : Math.hypot(u, v) < .08 ? '#fdf6e4' : '#c4342e', { solid: false });
  K.piece('almirah', 'Almirah', [5.3, .4, 1.6], [-.4, 1.6, 0, 3], () => {
  // the almirah with its long mirror
  obj('almirah'); box(4.5, .05, 0, 1.6, .6, 2.15, (u, v, f) => f === 't' ? h.wood : f === 'x' ? mix(h.wood, '#000000', .2) : Math.abs(u - .8) < .02 ? mix(h.wood, '#000000', .4) : u > .9 && u < 1.48 && v > .35 && v < 1.95 ? (u - .9 + v * .5 < .95 && u - .9 + v * .5 > .82 ? '#f4fbfb' : '#a9c9d2') : Math.abs(u - .68) < .03 && Math.abs(v - 1.1) < .14 ? '#f0c25a' : h.wood);
  obj(); box(4.65, .12, 2.15, .8, .42, .2, '#b04a3c', { solid: false }); obj(); box(5.5, .14, 2.15, .5, .4, .28, '#3e5f7a', { solid: false });
  });
  K.clock('y', 3.95, 1.75, undefined, 10.3, .2); K.pictures('y', [[2.0, 1.55, .6, .55], [2.75, 1.7, .5, .42]], 'photos'); K.pictures('x', [[1.0, 1.35, .7, .85], [2.0, 1.5, .55, .5], [2.75, 1.4, .5, .65]], 'photos');
  K.rug(1.6, 3.5, 2.6, 1.6, h.rug);
  // where the homework gets done
  const deskAt = K.piece('desk', 'Study table', [6.95, 1.7, 1], [-2.5, .4, -.9, 3.5], () => {
  K.table(6.45, 1.3, 1.0, .8, .66, .06); K.chair(6.65, 2.25, h.cushions[1], 0); for (let i = 0; i < 4; i++) { obj(); box(6.55, 1.4, .66 + i * .07, .44 - i * .04, .32, .065, ['#b8315f', '#34407f', '#e0a030', '#4f7d3a'][i], { solid: false }); } obj(); soft(7.15, 1.55, .66, .2, .2, .24, {}, '#2f7d86', { solid: false });
  });
  if (h.fan || h.kin === 'floor') K.fan(5.0, 2.0);
  obj(); box(.05, 1.55, 0, .6, 1.1, .5, (u, v, f) => f === 't' ? '#2f6f78' : mod(u, .36) < .05 || v > .42 ? '#d9a02e' : '#275c64'); obj(); soft(.12, 1.72, .5, .5, .76, .22, { r: .12, puff: .08 }, (u, v) => mod(v, .2) < .07 ? '#f3e6c4' : h.cushions[0], { solid: false });
  K.door('x', 6.6, 'living'); K.plant(.6, 3.5, 0, 1.0, '#5b9a4b', '#c4623a', 9); K.plant(6.9, .5, 0, 1.1, '#4c8a49', '#e8dcc4', 10);
  for (const [x, c] of [[4.6, '#c9405f'], [4.95, '#34407f']]) for (const k of [0, .14]) { obj(); soft(x + k, 3.7, 0, .11, .27, .07, { r: .05, puff: .02 }, c, { solid: false }); }
  lamps.push({ x: 3.4, y: 3.2, z: 3.0, r: 9.5, i: .7 }, { x: .5, y: 5.2, z: 1.7, r: 3.4, i: .4, shadow: false }, { x: 6.6, y: 2.4, z: 2.0, r: 4, i: .45, shadow: false }, { x: 5.8, y: 6.0, z: 2.8, r: 7, i: .35, shadow: false });
  K.seats = [{ x: 3.3, y: 2.7, z: hz + .1, pose: 'sit' }, { x: 6.9, y: 2.55, z: .42, pose: 'sit' }, { x: 2.2, y: 4.4, pose: 'sit' }, { x: 4.9, y: 3.0 }, { x: 1.4, y: 5.9, dir: 'right' }]; K.you = { x: 1.45, y: 4.5 }; K.dog = { x: 3.0, y: 4.8 }; for (const [q, [dx, dy]] of [[K.seats[0], bedAt], [K.seats[1], deskAt]]) { q.x += dx; q.y += dy; } return K;
}
QUIRKS.shoes = 'Count the chappals and you’ll know who’s home.';
QUIRKS['q-razai'] = 'The razai has seen four winters and every cousin’s sleepover.';
// Indoors, every room is finished at the top as well. The balcony and the courtyard are open to the sky.
const indoors = (room, fn) => (b, h, R, more) => { const K = fn(b, h, R, more); ceiling(b, K, h, room, R); if (more?.prank) cousins(b, room, more.prank); return K; };
export const ROOMS = { living: indoors('living', living), chai, kitchen: indoors('kitchen', kitchen), archive: indoors('archive', archive), pets, bedroom: indoors('bedroom', bedroom) };
// The rooms in a row, the way you walk through them. After the last comes the first.
export const WALK = ['pets', 'kitchen', 'living', 'chai', 'archive', 'bedroom'];
export const beside = (room, by) => WALK[(WALK.indexOf(room) + by + WALK.length) % WALK.length];
export const ROOM_NAMES = { living: 'Living room', chai: 'Evening chai', kitchen: 'Kitchen', archive: 'Memories', pets: 'Sultan’s courtyard', bedroom: 'Bedroom' };
export const LABELS = { tv: 'Watch the family news', phone: 'Share a picture', radio: 'Listen to the news', photos: 'Family pictures', diya: 'Light a diya', cups: 'Pour chai', chair: 'Sit here', clock: 'Time at home and there', voicenote: 'Voice notes', stove: 'Cook together', plate: 'Set a plate', 'jar-pickle': 'Pickle jar', 'jar-dabba': 'Steel dabba', 'jar-biscuit': 'Biscuit tin', 'jar-laddoo': 'Laddoo box', 'jar-chai': 'Chai tin', paper: 'Family newspaper', moti: 'Sultan', bowl: 'Feed Sultan', ball: 'Throw the ball', petphoto: 'Sultan’s album', tulsi: 'Tulsi', shoes: 'Count the chappals', 'q-razai': 'The bed', 'q-carrom': 'Carrom board', 'q-peas': 'Shell the peas', 'q-prints': 'Old photos', 'q-doily': 'TV cover', 'q-remote': 'The remote', 'q-lizard': 'A lizard', 'q-nimbu': 'Lemon and chillies', 'q-bag': 'The bag of bags', 'q-cooker': 'Pressure cooker', 'q-cylinder': 'Gas cylinder', 'q-ants': 'Ants', 'q-barni': 'Pickle jars', 'q-crow': 'A crow', 'q-papad': 'Papads', 'q-cassette': 'Cassettes', 'q-top': 'Wooden top', 'q-kite': 'A stuck kite', 'q-chappal': 'One chappal', 'q-alarm': 'Plan a call home', almirah: 'The almirah', trunk: 'Old letters and recipes', 'q-cat': 'Mishti the cat' };
