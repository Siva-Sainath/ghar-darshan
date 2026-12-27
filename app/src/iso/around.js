// The rest of the home round the room: the walls carry on to the edges of the screen with cupboards, shelves and
// small things on them, and behind the walls there are trees and the neighbours. Seen from the same angle as the room.
import { mix, noise, mod, HT, TH } from './kit.js';

const BOOKS = ['#b8315f', '#34407f', '#e0a030', '#4f7d3a', '#f0e2c4', '#c4623a', '#3e7f97'];

export function around(b, K, h, room, R) {
  const { box, soft, top, sideX, sideY, obj } = b, { lamps, live } = K, solids = b.occ.length;
  const yard = room === 'pets', open = yard || room === 'chai', END = R + 8, wood = h.wood, dark = '#2a1622';
  // Where a point of the picture is on the ground, so things behind the walls can be put where they will be seen.
  const spot = (dx, dy) => b.front ? [R * .6 + dx / 62, -2.4 + Math.min(0, dy) / 110] : [(dy / 24 + dx / 48) / 2, (dy / 24 - dx / 48) / 2];
  // Metres along a wall (p) and out from it (d), for either wall.
  const slab = (wall, p, d, z, w, deep, hh, m, o) => wall === 'x' ? box(d, p, z, deep, w, hh, m, o) : box(p, d, z, w, deep, hh, m, o);
  const face = (wall, p, w, z, hh, m, out = .04, glow) => wall === 'x' ? sideX(out, p, w, z, hh, m, glow) : sideY(out, p, w, z, hh, m, glow);
  const round = (wall, p, d, z, w, deep, hh, o, m) => wall === 'x' ? soft(d, p, z, deep, w, hh, o, m, { solid: false }) : soft(p, d, z, w, deep, hh, o, m, { solid: false });
  const at = (wall, p, d) => wall === 'x' ? [d, p] : [p, d];
  const lamp = (wall, p, d, z, r = 2.6, i = .55) => { const [x, y] = at(wall, p, d); lamps.push({ x, y, z, r, i, shadow: false }); };

  // ---- the ground under everything, up to where the sky begins
  const back = -(Math.min(b.oy - 60, 100) + 24) / 24, front = b.front;
  const grass = (x, y) => { const n = noise(Math.floor(x * 11), Math.floor(y * 11)); return n > .97 ? '#ffd9a0' : n > .84 ? '#54783f' : mix('#3f6038', '#4b6d3d', noise(Math.floor(x), Math.floor(y))); };
  // In front, the floor of the room simply carries on; behind the walls is the garden.
  const floor = typeof K.floor === 'function' ? K.floor : () => K.floor;
  // What the ground behind the house is depends on where the house stands.
  const setting = h.setting ?? 'garden', speck = (x, y, a, c, n = 9) => mix(a, c, noise(Math.floor(x * n), Math.floor(y * n)));
  const GROUND = {
    garden: (x, y) => mod(x + y, 9) < 1.3 ? '#5a4458' : grass(x, y),
    towers: (x, y) => mod(x + y, 7) < 1.6 ? (Math.abs(mod(x + y, 7) - .8) < .05 && mod(x - y, 1.2) < .6 ? '#d9c48a' : '#2c2a3c') : speck(x, y, '#4a4660', '#56526c'),
    lane: (x, y) => mod(x, .9) < .05 || mod(y, .9) < .05 ? '#4a3a4a' : speck(Math.floor(x / .9), Math.floor(y / .9), '#76606a', '#8a7070', 1),
    palms: (x, y) => mod(x + y, 8) < 2.2 ? speck(x, y, '#d9b98a', '#c9a878') : grass(x, y),
    fields: (x, y) => { const k = mod(Math.floor((x + y) / 2.6), 3); return mod(x - y, .5) < .14 ? '#7a5a34' : k === 0 ? speck(x, y, '#e2b53c', '#c99a30', 12) : k === 1 ? speck(x, y, '#7f9a48', '#66843f', 12) : speck(x, y, '#93a852', '#7b9244', 12); },
    tea: (x, y) => mod(x + y, .9) < .28 ? '#7a6a4a' : speck(x, y, '#2c6238', '#5f9a4e', 8),
    pines: (x, y) => noise(Math.floor(x * 1.6), Math.floor(y * 1.6)) > .82 ? speck(x, y, '#8d8a90', '#a5a2a8') : speck(x, y, '#2f4e40', '#3f6048', 6),
    desert: (x, y) => mix(speck(x, y, '#d9a870', '#c99660', 10), '#e8c08a', Math.sin((x - y) * 2.2 + Math.sin(x + y)) > .8 ? .6 : 0),
  };
  obj(); top(-12, -12, 40, 40, 0, (u, v) => { const x = u - 12, y = v - 12; if (front ? y < -5.4 : x + y < back) return null; if (x >= -TH && x < R && y >= -TH && y < R) return null;
    if (x < -TH || y < -TH) return (GROUND[setting] ?? GROUND.garden)(x, y);
    return floor(x, y); });

  // ---- the walls carry on, left and right
  const wallAt = (wall, tone, height) => {
    const c = (u, v) => v < .13 ? wood : v > height - .1 ? mix(tone, '#ffffff', .4) : h.art && height > 2 ? h.art(u, v, tone) : tone;
    obj(); face(wall, R, END - R, 0, height, c, 0); obj(); const cap = mix(tone, '#3b2418', .55); slab(wall, R, -TH, height - .02, END - R, TH, .02, cap, { solid: false });
    if (height > 2 && h.eave) K.eave(wall, height, R + TH, END - R);
    // a pillar marks where the room ends and the next part of the house begins
    obj(); slab(wall, R - .02, -.06, 0, .3, .3, height + .06, (u, v) => v < .2 || v > height - .14 ? mix(wood, dark, .35) : mix(wood, '#ffffff', mod(u, .15) < .05 ? .16 : .05), { solid: false });
  };
  const tall = yard ? 1.3 : HT;
  wallAt('x', yard ? h.wallY : h.wallX, tall);
  if (room !== 'chai') wallAt('y', yard ? h.wallY : h.wallY, tall);
  else { obj(); slab('y', R, 0, 0, END - R, .14, .32, mix(h.wallY, '#c9a98a', .35)); obj(); for (let x = R + .15; x < END; x += .26) box(x, .05, .32, .05, .05, .6, '#4a3444', { solid: false }); obj(); box(R, 0, .92, END - R, .15, .08, wood, { solid: false }); }

  // ---- furniture that stands against a wall
  const cupboard = (wall, p, w = 1.5, hh = 2.15) => { obj(); slab(wall, p, .04, 0, w, .5, hh, (u, v, f) => {
    if (f !== wall) return mix(wood, dark, .2); const edge = u < .09 || u > w - .09 || v > hh - .1 || v < .08 || Math.abs(u - w / 2) < .035;
    if (edge) return mix(wood, '#ffffff', .08);
    if (v < .75) return Math.abs(Math.abs(u - w / 2) - .13) < .03 && Math.abs(v - .5) < .07 ? '#f0c25a' : mod(u, w / 2) < .15 || v < .18 || v > .65 ? mix(wood, dark, .12) : mix(wood, '#c78a58', .25);
    const r = mod(v - .75, .45), row = Math.floor((v - .75) / .45); if (r < .05) return mix(wood, '#ffffff', .2);
    const k = Math.floor(u / .11), q = noise(k + p * 7, row);
    if (row === 0 && r < .1 + q * .22 && mod(u, .11) > .018) return BOOKS[Math.floor(q * 41) % 7];
    if (row === 1) { const x = mod(u, .34) - .17; if (Math.hypot(x, r - .2) < .11) return Math.hypot(x, r - .2) < .06 ? '#f6efe0' : '#4f8f96'; }
    if (row === 2) { const x = mod(u, .3) - .15; if (Math.abs(x) < .06 && r < .3) return q > .5 ? '#cf952f' : '#dfe7ea'; if (Math.hypot(x, r - .34) < .05) return '#dd9e70'; }
    return (u + v) % .9 < .06 ? '#8fa9b0' : '#3a2b3c'; });
    // what lives on top of it
    obj(); slab(wall, p + .1, .1, hh, w * .55, .36, .22, (u, v, f) => f === wall && Math.abs(u - w * .27) < .06 ? '#e7c26a' : '#7d4a2c', { solid: false }); K.brass(...at(wall, p + w - .25, .3), hh, .14, .34); };
  const shelves = (wall, p, w = 1.5) => { for (const [i, z] of [.95, 1.5, 2.05].entries()) { obj(); slab(wall, p, .02, z, w, .3, .06, mix(wood, '#ffffff', .1), { solid: false }); let q = p + .08;
    for (let k = 0; q < p + w - .2; k++) { const n = noise(k + i * 9, p * 3), c = BOOKS[Math.floor(n * 37) % 7];
      if (i === 0) { K.jar(...at(wall, q + .11, .16), z + .06, .1, .2 + n * .08, ['#d9a02e', '#c4623a', '#e9e2d2', '#7b9244'][k % 4], '#b5563f'); q += .27; }
      else if (i === 1 && n > .55) { obj(); slab(wall, q, .06, z + .06, .09, .2, .24 + n * .1, c, { solid: false }); q += .1; }
      else if (i === 1) { K.brass(...at(wall, q + .11, .16), z + .06, .09, .22); q += .28; }
      else { obj(); round(wall, q, .06, z + .06, .26, .2, .14 + n * .1, { r: .06 }, () => c); q += .34; } } }
    obj(); face(wall, p, w, .3, .5, (u, v) => u < .04 || u > w - .04 || v > .45 || v < .05 ? wood : mod(u, .3) < .03 ? dark : mix(h.curtain, dark, mod(u, .1) < .05 ? .28 : .08), .26); obj(); slab(wall, p, .02, .8, w, .3, .05, wood, { solid: false }); };
  const window_ = (wall, p, w = 1.5) => { obj(); face(wall, p, w, .8, 1.35, (u, v) => { if (u < .08 || u > w - .08 || v < .08 || v > 1.27 || Math.abs(u - w / 2) < .03) return wood; if (mod(u, .24) < .025 || mod(v, .42) < .025) return '#3b2a3c'; return v > .8 ? '#8a5a9e' : v > .45 ? '#ef8a6a' : mod(u, .5) < .34 && v < .34 + noise(Math.floor(u * 4), p) * .1 ? '#2a2a52' : '#ffd48a'; }, .03, 1);
    obj(); for (const q of [p - .14, p + w - .12]) round(wall, q, .03, .66, .28, .12, 1.6, { r: .05 }, u => mix(h.curtain, dark, mod(u, .09) < .04 ? .2 : 0)); obj(); slab(wall, p - .2, .03, 2.26, w + .4, .08, .05, '#c99a3c', { solid: false }); lamp(wall, p + w / 2, .8, 1.5, 2.4, .5); };
  const calendar = (wall, p, z = 1.3) => { obj(); face(wall, p, .5, z, .72, (u, v) => v > .66 ? '#8a4a3a' : v > .3 ? (Math.hypot(u - .25, v - .48) < .12 ? '#f0961e' : '#ffe2a0') : mod(u, .085) < .042 && mod(v, .07) < .035 ? '#b8453a' : '#fdf6e4'); };
  const trunk = (wall, p, w = 1.05) => { for (const [i, c, ww] of [[0, '#3e6f72', w], [1, '#8a3f34', w * .78]]) { obj(); slab(wall, p + (w - ww) / 2, .08, i * .42, ww, .55, .4, (u, v, f) => f === wall && (Math.abs(u - ww / 2) < .06 && v > .2 && v < .34) ? '#f0c25a' : v > .34 || mod(u, .34) < .035 ? mix(c, dark, .3) : c, { solid: false }); } obj(); round(wall, p + .2, .12, .83, w * .55, .45, .16, { r: .12, puff: .07 }, u => mod(u, .18) < .08 ? '#f3e6c4' : h.cushions[0]); };
  const diwan = (wall, p, w = 2.2) => { obj(); for (const q of [p + .05, p + w - .15]) slab(wall, q, .06, 0, .1, .1, .34, wood, { solid: false }), slab(wall, q, .82, 0, .1, .1, .34, wood, { solid: false }); obj(); slab(wall, p, .04, .28, w, .92, .12, wood, { solid: false }); obj(); round(wall, p + .03, .06, .4, w - .06, .86, .16, { r: .1, puff: .06 }, (u, v) => mod(u + v, .3) < .05 ? h.cushions[2] : h.sofaLite);
    K.cushion(...at(wall, p + .2, .1), .56, h.cushions[1]); obj(); for (const [i, c] of [[0, h.cushions[0]], [1, '#f3e6c4'], [2, h.cushions[1]]]) round(wall, p + w - .75, .14, .56 + i * .12, .6, .6, .13, { r: .1, puff: .05 }, () => c); };
  const mandir = (wall, p) => { obj(); slab(wall, p, .04, .9, 1.0, .42, .08, '#f3e6c4', { solid: false }); obj(); face(wall, p + .08, .84, .98, .9, (u, v) => { const x = u - .42, arch = .62 + .24 * Math.sqrt(Math.max(0, 1 - (x / .42) ** 2)); if (v > arch) return null; if (v > arch - .07 || Math.abs(x) > .35) return '#f0c25a'; if (Math.hypot(x, v - .5) < .1) return '#dd9e70'; if (Math.abs(x) < .14 && v < .42) return '#e8743b'; if (Math.hypot(x, v - .5) < .2) return '#ffd66b'; return '#7d2418'; }, .06, 1); obj(); slab(wall, p + .02, .06, 0, .96, .4, .9, (u, v, f) => f === wall && Math.abs(u - .48) < .02 ? dark : wood, { solid: false });
    for (const q of [.22, .72]) { const [x, y] = at(wall, p + q, .34); K.diya(x, y, .98); } K.brass(...at(wall, p + .48, .34), .98, .08, .16); };
  const bicycle = (wall, p) => { obj(); const wheel = q => face(wall, q, .72, .0, .72, (u, v) => { const d = Math.hypot(u - .36, v - .36), a = Math.atan2(v - .36, u - .36); return d > .36 ? null : d > .3 ? '#241c28' : d > .27 ? '#c9d2d6' : d < .05 || mod(a, .524) < .06 ? '#aebcc2' : null; }, .34); wheel(p); wheel(p + 1.0);
    obj(); face(wall, p + .3, 1.15, .3, .7, (u, v) => { const on = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy))); return Math.hypot(u - x0 - dx * t, v - y0 - dy * t) < .033; }; return on(.06, .06, .5, .06) || on(.06, .06, .34, .45) || on(.5, .06, .34, .45) || on(.34, .45, .88, .42) || on(.5, .06, .88, .42) || on(.88, .42, 1.05, .06) ? '#c4382e' : on(.24, .5, .44, .5) || on(.82, .55, 1.0, .58) || on(.88, .42, .9, .55) || on(.34, .45, .33, .5) ? '#241c28' : null; }, .36); };
  const shoerack = (wall, p, w = 1.2) => { for (const z of [.08, .4]) { obj(); slab(wall, p, .04, z, w, .42, .05, wood, { solid: false }); for (let i = 0; i < 4; i++) for (const k of [0, .13]) { obj(); round(wall, p + .07 + i * .28 + k, .1, z + .05, .11, .3, .09, { r: .05, puff: .02 }, () => BOOKS[(i * 2 + Math.round(z * 9)) % 7]); } } obj(); for (const q of [p, p + w - .06]) slab(wall, q, .04, 0, .06, .42, .6, wood, { solid: false }); };
  const sacks = (wall, p) => { for (const [q, d, s] of [[0, .08, .62], [.62, .12, .54], [.28, .5, .46]]) { obj(); round(wall, p + q, d, 0, s, s, s * 1.25, { r: s / 2, inset: t => t > .72 ? (t - .72) * s * .9 : .03 * Math.abs(t - .4) }, (u, v, f, t) => t > .9 ? '#e9dcb4' : Math.abs(t - .55) < .06 ? '#b04a3c' : mix('#c9a869', '#b08a52', noise(Math.floor(u * 30), Math.floor(t * 30)))); } };
  const pots = (wall, p) => { obj(); K.brass(...at(wall, p + .25, .35), 0, .24, .6); K.brass(...at(wall, p + .7, .35), 0, .18, .46); K.brass(...at(wall, p + .25, .35), .6, .17, .36); K.matka(...at(wall, p + 1.0, .1)); };
  const frames = (wall, p) => K.pictures(wall, [[p, 1.3, .55, .7], [p + .65, 1.55, .5, .45], [p + .66, 1.02, .46, .42], [p + 1.25, 1.35, .62, .55]], 'photos');
  const garland = (wall, p, w) => K.marigolds(wall, p, w, 2.5, Math.max(1, Math.round(w)));

  const fridge = (wall, p) => { obj(); slab(wall, p, .04, 0, .85, .65, 1.75, (u, v, f) => f !== wall ? '#b9c4ca' : Math.abs(v - 1.15) < .02 ? '#7f8f98' : Math.abs(u - .7) < .03 && (Math.abs(v - 1.4) < .16 || Math.abs(v - .8) < .2) ? '#5a6a74' : Math.hypot(u - .25, v - 1.45) < .07 ? '#e8517a' : Math.hypot(u - .42, v - 1.3) < .06 ? '#f0b030' : '#dfe7ea', { solid: false }); };
  const aquarium = (wall, p) => { obj(); slab(wall, p, .08, 0, 1.3, .5, .7, wood, { solid: false }); obj(); slab(wall, p + .05, .12, .7, 1.2, .42, .65, (u, v, f) => { if (v > .6 || v < .05 || u < .03) return '#2a2a34'; const fish = (a, b) => ((u - a) / .09) ** 2 + ((v - b) / .045) ** 2 < 1; return fish(.3, .42) || fish(.8, .25) ? '#f0961e' : fish(.62, .48) ? '#e8517a' : v < .16 ? '#c9a869' : mod(u + v * 2, .5) < .04 && v < .3 ? '#4f8f52' : '#3f8fb0'; }, { solid: false }); lamp(wall, p + .65, .7, 1.2, 1.8, .45); };
  // The one thing on the wall that says where this home is from. `w` metres wide, standing at `p` along the wall.
  const SIGNATURE = {
    jaipur: (u, v) => { const x = u - .8, arch = 1.05 + .42 * Math.sqrt(Math.max(0, 1 - (x / .62) ** 2)) + .05 * Math.abs(Math.sin(x * 16)); if (Math.abs(x) > .75 || v > arch + .14) return null; if (v < .12 || v > arch || Math.abs(x) > .62) return '#fbe9d8'; if (v < .5) return mod(u, .16) < .05 ? '#fbe9d8' : '#b4485a'; return (mod(u + v, .2) < .045 || mod(u - v, .2) < .045) ? '#fbe9d8' : '#3d2a52'; },
    delhi: (u, v) => { if (u < .06 || u > 1.54) return v % .1 < .05 ? '#f0c25a' : null; const d = Math.abs(mod(u, .36) - .18) + Math.abs(mod(v, .36) - .18); return v < .1 || v > 1.3 ? '#f0b030' : d < .06 ? '#fbf0d6' : d < .12 ? '#e8517a' : d < .17 ? '#f0961e' : '#8a1f34'; },
    mumbai: (u, v) => { if (u < .05 || u > 1.55 || v < .05 || v > 1.35) return '#2a2028'; if (Math.hypot(u - 1.1, v - .95) < .25) return '#e8a23a'; if (v < .55 + .18 * Math.sin(u * 3)) return '#1f4a63'; return v < .8 + .1 * Math.sin(u * 5) ? '#c4604a' : '#f1e9da'; },
    modern: (u, v) => { if (u < .05 || u > 1.55 || v < .05 || v > 1.35) return '#4a3428'; return Math.hypot(u - .55, v - .75) < .34 ? '#c4604a' : Math.abs(u - 1.05) < .22 && v < .95 && v > .25 ? '#3f6f78' : '#efe6d4'; },
    south: (u, v) => { const e = Math.min(u, 1.6 - u, v, 1.4 - v); if (e < .09) return '#6d3b22'; if (e < .15) return '#e7c26a'; const d = Math.hypot((u - .8) * 1.1, v - .9); if (d < .17) return '#e8b23a'; if (d < .25) return '#a72f3c'; return Math.hypot(u - .8, v - .1) < .55 ? '#2e7a54' : '#c4602f'; },
    goa: (u, v) => { for (const [a, c, r] of [[.42, .92, .34], [1.1, 1.05, .25], [1.0, .42, .29]]) { const d = Math.hypot(u - a, v - c); if (d < r) return d > r - .06 ? '#2b4f8c' : d < r * .28 ? '#2b4f8c' : d < r * .6 && mod(Math.atan2(v - c, u - a), .8) < .35 ? '#3f6fb5' : '#f6f3ea'; } return null; },
    kolkata: (u, v) => { const x = mod(u, .54), y = mod(v, .66); if (x < .08 || y < .08 || u > 1.62 || v > 1.32) return null; const d = Math.hypot(x - .31, y - .37); return x < .13 || x > .49 || y < .13 || y > .61 ? '#8a3f2a' : d < .07 ? '#e08a5a' : d < .15 && mod(Math.atan2(y - .37, x - .31), 1.05) < .5 ? '#d9764a' : '#b4573a'; },
    village: (u, v) => { if (u < .05 || u > 1.55 || v < .05 || v > 1.35) return '#f6ead2'; for (const [a, c] of [[.3, .5], [.62, .55], [.94, .5], [1.26, .55]]) { const x = u - a, y = v - c; if (Math.hypot(x, y - .34) < .07 || (Math.abs(x) < (.3 - Math.abs(y)) * .5 && Math.abs(y) < .26) || (y < -.2 && y > -.38 && Math.abs(Math.abs(x) - .06) < .025)) return '#fbf1da'; } return Math.hypot(u - .8, v - 1.12) < .11 ? '#fbf1da' : '#8c3b26'; },
    hills: (u, v) => { if (v > 1.3) return '#4a2c1e'; if (v < .1) return mod(u, .09) < .045 ? '#8e2f3a' : null; return mod(v, .36) < .09 ? '#e08a3a' : mod(v, .36) < .13 ? '#f2dfba' : Math.abs(mod(u, .2) - .1) + Math.abs(mod(v, .36) - .24) < .06 ? '#f2dfba' : '#8e2f3a'; },
    assam: (u, v) => { const d = Math.hypot(u - .8, v - .72); if (d > .66) return null; const a = Math.atan2(v - .72, u - .8); return d < .1 ? '#c4342e' : d < .2 ? '#4f7d3a' : d > .6 ? '#c4342e' : d > .4 && d < .5 ? (mod(a, .52) < .26 ? '#c4342e' : '#f6efe0') : mod(a, .39) < .05 ? '#a8844a' : '#e4c688'; },
  };
  const signature = (wall, p) => { const paint = SIGNATURE[h.key]; if (!paint) { frames(wall, p); return; } obj(); face(wall, p, 1.64, .95, 1.55, paint, .05); lamp(wall, p + .8, .9, 2.4, 2.2, .55);
    // a brass plate each side of it
    for (const q of [p - .42, p + 1.76]) { obj(); face(wall, q, .34, 1.72, .34, (u, v) => { const d = Math.hypot(u - .17, v - .17); return d > .17 ? null : d > .13 || d < .045 ? '#f0c25a' : mod(Math.atan2(v - .17, u - .17), .8) < .3 ? '#e7b84a' : '#b9832c'; }, .05); } };
  // A tall brass lamp with its flame, and a wide brass bowl of water and flowers.
  const samai = (x, y) => { K.brass(x, y, 0, .2, .12); obj(); soft(x - .035, y - .035, .1, .07, .07, .8, {}, '#cf952f', { solid: false }); K.brass(x, y, .88, .14, .1); K.diya(x, y, .98); };
  const urli = (x, y, z) => { obj(); soft(x - .34, y - .34, z, .68, .68, .17, { inset: t => .1 * (1 - t) }, (u, v, f) => { if (f !== 't') return '#b9832c'; const d = Math.hypot(u, v); return d > .27 ? '#f0c25a' : '#3f7d8a'; }, { solid: false }); obj(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .06 + .15 * noise(i, 4); soft(x + Math.cos(a) * r - .05, y + Math.sin(a) * r - .05, z + .15, .1, .1, .05, { r: .05 }, ['#f0961e', '#fff0c4', '#e8517a'][i % 3], { solid: false }); } };

  // ---- what stands where, different in each room
  const L = R + .45;
  const set = {
    living: () => { cupboard('x', L + .2, 1.6); diwan('x', L + 2.6, 2.1); window_('x', L + 5.2);
      signature('y', L + .5); diwan('y', L + .3, 2.0); mandir('y', L + 3.0); window_('y', L + 5.2); },
    kitchen: () => { sacks('x', L + .2); cupboard('x', L + 2.2, 1.4, 1.8); window_('x', L + 4.6);
      shelves('y', L + .3, 1.8); pots('y', L + .3); window_('y', L + 3.0); },
    archive: () => { cupboard('x', L + .2, 1.7); trunk('x', L + 2.8); window_('x', L + 5);
      frames('y', L + .5); trunk('y', L + .4); cupboard('y', L + 2.8, 1.5); },
    bedroom: () => { cupboard('x', L + .2, 1.6); window_('x', L + 2.8);
      signature('y', L + .5); trunk('y', L + .7); window_('y', L + 3.2); },
    chai: () => { window_('x', L + .3, 1.6); diwan('x', L + 2.8, 2); window_('x', L + 5.4); },
    pets: () => { pots('x', L + .2); bicycle('x', L + 2.6); },
  };
  // The big house: marble columns along the walls, the family portrait, a staircase going up, and a red carpet.
  const column = (wall, p) => { obj(); round(wall, p - .04, .02, 0, .42, .42, .26, { r: .05 }, () => '#8e2238'); obj(); round(wall, p + .03, .09, .26, .28, .28, HT - .5, { r: .14 }, (u, v, f, t, nx) => nx > .25 && nx < .7 ? '#fffaf0' : mod(Math.atan2(v, u), .7) < .18 ? '#d9ccb4' : '#f1e8d6'); obj(); round(wall, p - .05, 0, HT - .26, .44, .44, .26, { r: .06 }, (u, v, f, t) => t > .5 ? '#f0c25a' : '#c99a3c'); };
  const portrait = (wall, p, w = 1.9) => { obj(); face(wall, p - .12, w + .24, .98, 1.56, (u, v) => u < .05 || u > w + .19 || v < .05 || v > 1.51 ? '#8a5a1c' : '#e7b84a', .035); K.pictures(wall, [[p, 1.1, w, 1.32]], 'photos'); lamp(wall, p + w / 2, .9, 2.3, 2.2, .7); };
  const urn = (wall, p) => { obj(); slab(wall, p, .1, 0, .34, .34, .55, '#f1e8d6', { solid: false }); K.brass(...at(wall, p + .17, .27), .55, .18, .46); obj(); for (let i = 0; i < 9; i++) round(wall, p + .05 + noise(i, 2) * .2, .15 + noise(i, 3) * .2, .96 + noise(i, 4) * .22, .1, .1, .09, { r: .05 }, () => ['#c4334a', '#e8517a', '#f6e3b4'][i % 3]); };
  const stairs = (wall, p, n = 8) => { for (let i = 0; i < n; i++) { const q = p + i * .3, hh = (i + 1) * .2; obj(); slab(wall, q, .04, 0, .3, 1.0, hh, (u, v, f) => { if (f === 't') { const d = wall === 'y' ? v : u; return d > .28 && d < .87 ? (d < .34 || d > .81 ? '#e9b948' : '#8e2238') : '#f1e6d2'; } return v > hh - .06 ? '#fffaf0' : f === wall ? (v > hh - .2 ? '#e7d5b2' : mod(u + v, .5) < .05 ? '#c99a3c' : '#8a4a3a') : '#6e2a32'; }, { solid: false }); if (i % 2 === 0) { obj(); slab(wall, q + .12, .97, hh, .05, .05, .55, '#e9b948', { solid: false }); } obj(); slab(wall, q, .95, hh + .53, .32, .09, .08, '#6e3b22', { solid: false }); } };
  const runner = () => { obj(); top(R + .02, 3.0, 6.5, 1.5, .012, (u, v) => { const e = Math.min(v, 1.5 - v); return e < .07 ? '#e9b948' : e < .2 ? '#6f1830' : e < .24 ? '#e9b948' : mod(u, .8) < .05 ? '#8e2238' : '#a8283e'; }); };
  // The living room says most about the home, so each kind furnishes it its own way.
  const LIVING = {
    towers: () => { aquarium('x', L + .3); diwan('x', L + 2.4, 2.1); window_('x', L + 5.2, 2);
      signature('y', L + .5); shelves('y', L + 2.7, 1.5); window_('y', L + 4.9, 2); },
    fields: () => { sacks('x', L + .2); window_('x', L + 2.2, 1.1); diwan('x', L + 4, 2.1);
      signature('y', L + .5); pots('y', L + 2.6); mandir('y', L + 4.2); },
    lane: () => { trunk('x', L + .2); diwan('x', L + 2, 2.1); window_('x', L + 5);
      signature('y', L + .5); diwan('y', L + .3, 2.0); mandir('y', L + 3.0); },
    pines: () => { trunk('x', L + .2); window_('x', L + 2, 2); diwan('x', L + 4.8, 2.1);
      signature('y', L + .5); trunk('y', L + .7); window_('y', L + 3.2, 2); },
  };
  if (!open && LIVING[setting]) set.living = LIVING[setting];
  if (h.grand && !open) {
    set.living = () => { portrait('x', L + .35); mandir('x', L + 2.7); window_('x', L + 5.2);
      portrait('y', L + .5, 1.6); diwan('y', L + 2.6, 2.0); stairs('y', L + 4.6); };
    for (const wall of ['x', 'y']) for (const p of [R + .05, R + 3.2, R + 6.3]) if (!(wall === 'y' && room === 'living' && p === R + 3.2)) column(wall, p);
    runner();
  }
  set[room]?.();
  if (!open) { garland('x', R + .4, 4); garland('y', R + .4, 4); }
  if (!yard) { K.photo(R + .5, -.02, 2.2); }

  // ---- in front of the walls: what a lived-in floor has on it
  // The family's own little temple of carved wood: a plinth, four posts, a tiered roof with a brass pot on top.
  const temple = (x, y) => { const w = 1.45, d = .75, wood = '#8a4a26', dark = '#5a2e18', gold = '#f0c25a';
    obj(); box(x, y, 0, w, d, .5, (u, v, f) => (f === 't' ? '#b9783e' : v > .42 ? gold : f === 'y' && Math.abs(mod(u, w / 2) - w / 4) < .2 && v > .1 && v < .34 ? dark : wood));
    obj(); box(x + .06, y + .02, .5, w - .12, .08, 1.0, (u, v, f) => { if (f !== 'y') return wood; const c = u - (w - .12) / 2, arch = .68 + .24 * Math.sqrt(Math.max(0, 1 - (c / .55) ** 2)); if (v > arch || Math.abs(c) > .55) return v > arch + .03 ? wood : gold;
      const halo = Math.hypot(c, v - .48); if (Math.hypot(c, v - .55) < .1 || (Math.abs(c) < .2 - (v - .1) * .3 && v > .08 && v < .48)) return '#ffd86a'; return halo < .3 ? '#d9652e' : '#8e2238'; }, { solid: false });
    for (const px of [x + .03, x + w - .13]) { obj(); soft(px, y + d - .14, .5, .1, .1, 1.0, { inset: t => (t < .08 || t > .9 ? 0 : .018 + .012 * Math.sin(t * 24)) }, wood, { solid: false }); }
    obj(); box(x - .06, y - .03, 1.5, w + .12, d + .06, .14, (u, v, f) => (f === 't' ? '#a86434' : v < .045 ? (mod(u, .12) < .06 ? gold : dark) : wood), { solid: false });
    for (const [k, z] of [[.2, 1.64], [.38, 1.8], [.54, 1.96]]) { obj(); box(x + k, y + k * .4, z, w - 2 * k, d - k * .8, .16, (u, v, f) => (f === 't' ? '#a86434' : v > .11 ? gold : wood), { solid: false }); }
    K.brass(x + w / 2, y + d / 2, 2.12, .11, .26); for (const q of [.24, w - .24]) K.diya(x + q, y + d - .16, .5); urli(x + w / 2, y + d + .45, 0); };
  const things = () => {
    if (open) { for (const [x, y, s, c] of [[1.0, R + 1.0, 1.1, '#4c8a49'], [.7, R + 3.4, 1.35, '#5b9a4b'], [R + 1.0, 1.0, 1.0, '#6aa552'], [R + 3.2, .7, 1.3, '#4c8a49'], [R + 5.6, .8, 1.1, '#5b9a4b']]) K.plant(x, y, 0, s, c, '#c4623a', 10);
      K.washing(R + 2.6, .4, 4.2, 1.7); obj(); for (const x of [.4, 4.3]) box(x, R + 2.6, 0, .07, .07, 1.75, '#4a3444', { solid: false }); K.tulsi(R + 1.6, 2.4, 0); return; }
    // Beside the room: one rug, one low table with the brass bowl, a lamp at its side and a plant in the corner.
    K.rug(R + .6, 1.7, 2.4, 2.2, h.rug);
    if (h.grand && room === 'living') temple(R + 1.05, 2.0); else { K.table(R + 1.3, 2.35, 1.0, 1.0, .36, .3); urli(R + 1.8, 2.85, .36); }
    if (h.kin !== 'flat') samai(R + 3.3, 1.0); else K.lamp(R + 3.3, 1.0, .7);
    K.plant(R + 3.4, 4.2, 0, 1.25, '#5b9a4b', h.kin === 'flat' ? '#e8e4da' : '#b9832c', 11);
    // In front: the way in, with flowers drawn at it where that is the custom, and two plants to frame it.
    K.plant(.6, R + 1.0, 0, 1.25, '#4c8a49', '#c4623a', 10); K.plant(R - .2, R + 1.3, 0, 1.1, '#6aa552', '#c4623a', 9);
    K.rug(2.6, R + 1.1, 2.8, 1.3, h.rug);
    for (let i = 0; i < 3; i++) for (const k of [0, .14]) { obj(); soft(5.9 + i * .34 + k, R + .5, 0, .11, .27, .07, { r: .05, puff: .02 }, ['#7a4a2c', '#c9405f', '#34407f'][i], { solid: false }); }
  };
  things();
  // a garden wall's worth of flowers close behind the house
  obj(); for (let i = 0; i < (front ? 0 : 150); i++) { const dx = -590 + noise(i, 61) * 1180, dy = -150 + noise(i, 62) * 190; if (dy > Math.abs(dx) / 2 - 172) continue; const [x, y] = spot(dx, dy), big = .14 + noise(i, 63) * .2; soft(x, y, 0, big, big, big * .9, { puff: big * .3 }, i % 5 ? '#3f6e48' : '#4f8150', { solid: false }); if (i % 3 === 0) soft(x + big * .35, y + big * .35, big * .85, .07, .07, .06, {}, ['#f0961e', '#e8517a', '#fff0c4'][i % 9 / 3 | 0], { solid: false }); }

  // ---- behind the walls: the garden, the neighbours and the tank on the roof next door
  const tree = (dx, dy, s) => { const [x, y] = spot(dx, dy); obj(); soft(x - .14, y - .14, 0, .28, .28, 2.2 * s, {}, '#4a2c24', { solid: false }); obj(); for (const [a, e, z, r, c] of [[0, 0, 2.3, 1.0, '#2f5a42'], [.7, -.4, 1.9, .7, '#3a6a46'], [-.5, .6, 2.0, .75, '#2a4f3e'], [.1, .1, 3.0, .66, '#48784a'], [-.7, -.2, 2.6, .55, '#3f6e48']]) soft(x + (a - r) * s, y + (e - r) * s, z * s, 2 * r * s, 2 * r * s, r * 1.3 * s, { puff: r * .55 * s }, (u, v) => noise(Math.floor(u * 9), Math.floor(v * 9)) > .8 ? mix(c, '#ffd48a', .24) : c, { solid: false }); };
  const house = (dx, dy, w, d, hh, c) => { const [x, y] = spot(dx, dy); obj(); box(x - w / 2, y - d / 2, 0, w, d, hh, (u, v, f) => { const a = mod(u, .8), lit = noise(Math.floor(u / .8) + dx, Math.floor(v / .9) + (f === 'x' ? 5 : 0)); if (a > .24 && a < .56 && mod(v, .9) > .3 && mod(v, .9) < .68 && v < hh - .2) return lit > .55 ? '#ffc96a' : '#2a2448'; return v > hh - .12 ? mix(c, '#ffffff', .2) : f === 'x' ? c : mix(c, dark, .18); }, { solid: false }); obj(); for (let i = 0; i < 4; i++) box(x - w / 2 - .12 + i * w * .1, y - d / 2 - .12 + i * d * .1, hh + i * .13, w + .24 - i * w * .2, d + .24 - i * d * .2, .13, (u, v) => mod(u + v, .24) < .07 ? '#6a2c2a' : '#a8483a', { solid: false }); };
  const tank = (dx, dy) => { const [x, y] = spot(dx, dy); obj(); for (const [a, e] of [[0, 0], [.8, 0], [0, .8], [.8, .8]]) box(x + a, y + e, 0, .09, .09, 2.6, '#4a3a4a', { solid: false }); obj(); soft(x - .05, y - .05, 2.6, 1.0, 1.0, 1.0, { inset: t => t > .86 ? (t - .86) * 1.6 : 0 }, (u, v, f, t) => mod(t, .25) < .03 ? '#1c1a24' : '#34303e', { solid: false }); };
  const palm = (dx, dy, s) => { const [x, y] = spot(dx, dy); obj(); for (let i = 0; i < 14; i++) soft(x - .1 + Math.sin(i / 7) * .12, y - .1, i * .24 * s, .2, .2, .26 * s, {}, i % 2 ? '#7a5236' : '#66432c', { solid: false }); obj(); for (let i = 0; i < 8; i++) K.leaf(x, y, 3.4 * s, 1.7 * s, .42 * s, i * .82 + dx, .8 * s, i % 2 ? '#3f7a44' : '#54914c'); obj(); for (const [a, e] of [[.15, .1], [-.1, .15], [.05, -.12]]) soft(x + a - .12, y + e - .12, 3.15 * s, .24, .24, .24, { r: .12 }, '#8a5a30', { solid: false }); };
  const pine = (dx, dy, s) => { const [x, y] = spot(dx, dy); obj(); soft(x - .1, y - .1, 0, .2, .2, .8 * s, {}, '#4a2c24', { solid: false }); for (let i = 0; i < 4; i++) { const r = (1.0 - i * .22) * s; obj(); soft(x - r, y - r, (.6 + i * .8) * s, 2 * r, 2 * r, 1.1 * s, { inset: t => r * .92 * t }, (u, v, f, t) => t < .1 ? '#1f4038' : i % 2 ? '#2f5a48' : '#376650', { solid: false }); } };
  const tower = (dx, dy, hh, c) => { const [x, y] = spot(dx, dy); obj(); box(x - .9, y - .9, 0, 1.8, 1.8, hh, (u, v, f) => { const a = mod(u, .45), lit = noise(Math.floor(u / .45) + dx, Math.floor(v / .5) + (f === 'x' ? 3 : 0)); if (v > hh - .14) return '#c9d2d6'; if (a > .1 && a < .34 && mod(v, .5) > .16 && mod(v, .5) < .38) return lit > .6 ? '#ffd48a' : '#27284a'; return mod(v, .5) < .06 ? mix(c, '#ffffff', .22) : f === 'x' ? c : mix(c, dark, .18); }, { solid: false }); obj(); box(x - .2, y - .2, hh, .4, .4, .35, '#3e5f7a', { solid: false }); };
  const stack = (dx, dy, s) => { const [x, y] = spot(dx, dy); obj(); soft(x - .8 * s, y - .8 * s, 0, 1.6 * s, 1.6 * s, 1.7 * s, { inset: t => t > .45 ? (t - .45) * 1.3 * s : .05 * (1 - t) }, (u, v, f, t) => noise(Math.floor(u * 14), Math.floor(t * 30)) > .6 ? '#e8c468' : t > .86 ? '#a87a34' : '#c9a048', { solid: false }); };
  const chhatri = (dx, dy, s) => { const [x, y] = spot(dx, dy); obj(); box(x - .7 * s, y - .7 * s, 0, 1.4 * s, 1.4 * s, .7 * s, '#c97a5a', { solid: false }); for (const [a, e] of [[-.55, -.55], [.4, -.55], [-.55, .4], [.4, .4]]) { obj(); box(x + a * s, y + e * s, .7 * s, .15 * s, .15 * s, 1.0 * s, '#e8b090', { solid: false }); } obj(); box(x - .75 * s, y - .75 * s, 1.7 * s, 1.5 * s, 1.5 * s, .14 * s, '#f0c8a8', { solid: false }); obj(); soft(x - .6 * s, y - .6 * s, 1.84 * s, 1.2 * s, 1.2 * s, .9 * s, { inset: t => .6 * s * t * t }, (u, v, f, t, nx) => nx > .2 && nx < .7 ? '#f6d8bc' : '#d99a7a', { solid: false }); };
  const spots = [[-395, -44, .8], [-250, -84, .55], [-140, -110, .4], [170, -104, .45], [262, -76, .55], [448, -30, .75]];
  if (!yard) {
    const BEHIND = {
      garden: () => { house(-520, -20, 2.2, 1.8, 2.4, '#8a5a6a'); house(540, -10, 2.0, 2.2, 2.7, '#5a5a86'); tank(360, 6); for (const q of spots) tree(...q); },
      towers: () => { for (const [dx, dy, hh, c] of [[-470, -14, 5.2, '#6a6a94'], [-300, -60, 3.6, '#8a6a80'], [-150, -100, 2.6, '#5a6a8a'], [170, -96, 3.0, '#7a6a90'], [330, -46, 4.4, '#56688c'], [500, -4, 5.6, '#8a6070']]) tower(dx, dy, hh, c); },
      lane: () => { for (const [dx, dy, w, hh, c] of [[-500, -4, 2.4, 3.2, '#b0705a'], [-340, -46, 2.0, 2.6, '#5a7a86'], [-190, -90, 1.6, 2.2, '#a58a5a'], [190, -92, 1.6, 2.4, '#8a5a6a'], [350, -40, 2.0, 3.0, '#6a8a6a'], [520, 4, 2.4, 3.4, '#9a6a80']]) house(dx, dy, w, w, hh, c); tank(420, -22); tank(-420, -20); },
      palms: () => { house(-520, -20, 2.2, 1.8, 2.0, '#c9b48a'); for (const [dx, dy, s] of spots) palm(dx, dy + 14, s + .25); palm(540, 6, 1.0); },
      pines: () => { for (const [dx, dy, s] of spots) pine(dx, dy, s + .35); for (const q of [[-520, 0, 1.2], [-320, -40, .9], [350, -30, 1.0], [540, 0, 1.2]]) pine(...q); },
      fields: () => { stack(-440, -20, 1.0); stack(-300, -62, .7); stack(380, -34, .9); house(540, -6, 2.0, 2.0, 1.6, '#b98658'); tree(-520, -10, .9); tree(200, -96, .5); tree(-150, -106, .4); },
      tea: () => { house(-500, -16, 2.2, 1.8, 1.8, '#e6dfce'); for (const q of spots) tree(...q); },
      desert: () => { chhatri(-450, -16, 1.2); chhatri(-200, -92, .7); chhatri(330, -44, 1.0); house(540, -6, 2.0, 2.2, 2.6, '#d98a6a'); tree(200, -96, .45); },
    };
    (BEHIND[setting] ?? BEHIND.garden)();
  } else {
    for (const q of spots) (setting === 'palms' ? palm : setting === 'pines' ? pine : tree)(...q);
    for (const [dx, dy, s] of [[-500, 40, 1], [-330, -20, .8], [380, -10, .9], [520, 50, 1]]) (setting === 'palms' ? palm : setting === 'pines' ? pine : tree)(dx, dy, s);
  }
  b.occ.length = solids;
}
