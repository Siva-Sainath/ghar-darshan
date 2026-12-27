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
  // ---- what stands where, different in each room
  const L = R + .45;
  const set = {
    living: () => { cupboard('x', L, 1.6); frames('x', L + 1.85); diwan('x', L + 1.75, 2.1); window_('x', L + 4.4); trunk('x', L + 6.2);
      mandir('y', L); calendar('y', L + 1.2, 1.4); shelves('y', L + 1.95, 1.6); shoerack('y', L + 1.9); bicycle('y', L + 3.8); K.clock('y', L + 3.9, 1.6, undefined, 8, .24); window_('y', L + 5.6); },
    kitchen: () => { shelves('x', L, 1.8); sacks('x', L + .2); cupboard('x', L + 2.2, 1.4, 1.8); window_('x', L + 4.1); pots('x', L + 4.2); calendar('x', L + 6, 1.3);
      shelves('y', L + .1, 1.7); pots('y', L); window_('y', L + 2.2); sacks('y', L + 2.4); cupboard('y', L + 4.1, 1.5); shelves('y', L + 5.9, 1.4); },
    archive: () => { cupboard('x', L, 1.7); trunk('x', L + 2); frames('x', L + 1.95); shelves('x', L + 3.9, 1.6); window_('x', L + 5.8);
      shelves('y', L, 1.6); trunk('y', L + .3); cupboard('y', L + 1.9, 1.5); frames('y', L + 3.6); diwan('y', L + 3.6, 2); trunk('y', L + 6); },
    chai: () => { window_('x', L + .3, 1.6); calendar('x', L + 2.2); diwan('x', L + 2.8, 2); shoerack('x', L + 1.1); window_('x', L + 5.4); },
    bedroom: () => { cupboard('x', L, 1.6); window_('x', L + 2.2); trunk('x', L + 4.2); frames('y', L); shelves('y', L + 2.0, 1.6); cupboard('y', L + 4.0, 1.5); window_('y', L + 6); },
    pets: () => { pots('x', L + .2); bicycle('x', L + 2.2); sacks('x', L + 4.4); pots('y', L + 3.4); },
  };
  // The big house: marble columns along the walls, the family portrait, a staircase going up, and a red carpet.
  const column = (wall, p) => { obj(); round(wall, p - .04, .02, 0, .42, .42, .26, { r: .05 }, () => '#8e2238'); obj(); round(wall, p + .03, .09, .26, .28, .28, HT - .5, { r: .14 }, (u, v, f, t, nx) => nx > .25 && nx < .7 ? '#fffaf0' : mod(Math.atan2(v, u), .7) < .18 ? '#d9ccb4' : '#f1e8d6'); obj(); round(wall, p - .05, 0, HT - .26, .44, .44, .26, { r: .06 }, (u, v, f, t) => t > .5 ? '#f0c25a' : '#c99a3c'); };
  const portrait = (wall, p, w = 1.9) => { obj(); face(wall, p - .12, w + .24, .98, 1.56, (u, v) => u < .05 || u > w + .19 || v < .05 || v > 1.51 ? '#8a5a1c' : '#e7b84a', .035); K.pictures(wall, [[p, 1.1, w, 1.32]], 'photos'); lamp(wall, p + w / 2, .9, 2.3, 2.2, .7); };
  const urn = (wall, p) => { obj(); slab(wall, p, .1, 0, .34, .34, .55, '#f1e8d6', { solid: false }); K.brass(...at(wall, p + .17, .27), .55, .18, .46); obj(); for (let i = 0; i < 9; i++) round(wall, p + .05 + noise(i, 2) * .2, .15 + noise(i, 3) * .2, .96 + noise(i, 4) * .22, .1, .1, .09, { r: .05 }, () => ['#c4334a', '#e8517a', '#f6e3b4'][i % 3]); };
  const stairs = (wall, p, n = 8) => { for (let i = 0; i < n; i++) { const q = p + i * .3, hh = (i + 1) * .2; obj(); slab(wall, q, .04, 0, .3, 1.0, hh, (u, v, f) => { if (f === 't') { const d = wall === 'y' ? v : u; return d > .28 && d < .87 ? (d < .34 || d > .81 ? '#e9b948' : '#8e2238') : '#f1e6d2'; } return v > hh - .06 ? '#fffaf0' : f === wall ? (v > hh - .2 ? '#e7d5b2' : mod(u + v, .5) < .05 ? '#c99a3c' : '#8a4a3a') : '#6e2a32'; }, { solid: false }); if (i % 2 === 0) { obj(); slab(wall, q + .12, .97, hh, .05, .05, .55, '#e9b948', { solid: false }); } obj(); slab(wall, q, .95, hh + .53, .32, .09, .08, '#6e3b22', { solid: false }); } };
  const runner = () => { obj(); top(R + .02, 3.0, 6.5, 1.5, .012, (u, v) => { const e = Math.min(v, 1.5 - v); return e < .07 ? '#e9b948' : e < .2 ? '#6f1830' : e < .24 ? '#e9b948' : mod(u, .8) < .05 ? '#8e2238' : '#a8283e'; }); };
  // The living room says most about the home, so each kind furnishes it its own way.
  const LIVING = {
    towers: () => { aquarium('x', L + .1); diwan('x', L + 1.75, 2.1); window_('x', L + 4.4, 2.2); fridge('y', L + .1); mandir('y', L + 1.3); shelves('y', L + 2.6, 1.6); frames('y', L + 4.4); window_('y', L + 6.1, 2); },
    fields: () => { sacks('x', L); window_('x', L + 1.7, 1.1); diwan('x', L + 3.1, 2.1); pots('x', L + 5.6); mandir('y', L); pots('y', L + 1.3); window_('y', L + 3, 1.1); sacks('y', L + 4.4); bicycle('y', L + 5.8); },
    lane: () => { trunk('x', L); diwan('x', L + 1.45, 2.1); window_('x', L + 4.1); fridge('x', L + 6.2); mandir('y', L); cupboard('y', L + 1.3, 1.4); calendar('y', L + 2.95, 1.4); shoerack('y', L + 3.6); window_('y', L + 5.4); },
    pines: () => { trunk('x', L); window_('x', L + 1.5, 2); diwan('x', L + 4, 2.1); mandir('y', L); shelves('y', L + 1.3, 1.6); trunk('y', L + 1.6); window_('y', L + 3.6, 2); cupboard('y', L + 6, 1.4); },
  };
  if (!open && LIVING[setting]) set.living = LIVING[setting];
  if (h.grand && !open) {
    set.living = () => { portrait('x', L + .35); urn('x', L + 2.55); diwan('x', L + 3.15, 2.1); window_('x', L + 5.7);
      mandir('y', L + .15); stairs('y', L + 1.35); portrait('y', L + 4.1, 1.5); };
    for (const wall of ['x', 'y']) for (const p of [R + .05, R + 3.2, R + 6.3]) if (!(wall === 'y' && room === 'living' && p === R + 3.2)) column(wall, p);
    runner();
  }
  set[room]?.();
  if (!open) { garland('x', R + .4, 4); garland('y', R + .4, 4); }
  if (!yard) { K.photo(R + .5, -.02, 2.2); }

  // ---- in front of the walls: what a lived-in floor has on it
  const things = () => {
    if (open) { for (const [x, y, s, c] of [[1.0, R + 1.0, 1.1, '#4c8a49'], [.7, R + 3.4, 1.35, '#5b9a4b'], [R + 1.0, 1.0, 1.0, '#6aa552'], [R + 3.2, .7, 1.3, '#4c8a49'], [R + 5.6, .8, 1.1, '#5b9a4b']]) K.plant(x, y, 0, s, c, '#c4623a', 10);
      K.washing(R + 2.6, .4, 4.2, 1.7); obj(); for (const x of [.4, 4.3]) box(x, R + 2.6, 0, .07, .07, 1.75, '#4a3444', { solid: false }); K.tulsi(R + 1.6, 2.4, 0); return; }
    K.rug(1.5, R + .9, 2.6, 1.9, h.rug); K.rug(R + .9, 1.4, 1.9, 2.6, h.rug);
    K.table(2.15, R + 1.35, 1.1, .8, .4, .3); K.cup(2.5, R + 1.7, .41, undefined, false); obj(); soft(2.75, R + 1.55, .41, .3, .3, .22, { r: .1 }, (u, v, f, t) => mod(t, .33) < .05 ? '#6f7c80' : '#d6dee2', { solid: false });
    // a school bag, a bat and ball, newspapers: somebody was just here
    obj(); soft(4.6, R + .6, 0, .5, .34, .55, { r: .14, inset: t => t > .7 ? (t - .7) * .3 : 0 }, (u, v, f, t) => Math.abs(t - .4) < .05 ? '#f0c25a' : '#3e62a8', { solid: false });
    obj(); for (let i = 0; i < 14; i++) soft(4.0 + i * .075, R + 1.9 + i * .02, 0, .14, .1, .05, { r: .04 }, i < 4 ? '#3b2418' : '#d6a468', { solid: false }); obj(); soft(5.0, R + 2.4, 0, .17, .17, .15, { r: .085, puff: .04 }, '#c4382e', { solid: false });
    obj(); for (let i = 0; i < 4; i++) box(R + 1.4 + i * .03, 4.4 - i * .02, i * .025, .7, .5, .022, (u, v, f) => f === 't' && mod(v, .09) < .03 && u > .06 && u < .64 ? '#6b5a50' : '#ece4d2', { solid: false });
    K.plant(.6, R + .9, 0, 1.2, '#4c8a49', '#c4623a', 10); K.plant(R + .8, .8, 0, 1.3, '#5b9a4b', '#2f6f78', 11); K.plant(.6, R + 5.2, 0, 1.3, '#5b9a4b', '#8d8279', 10); K.plant(R + 5.2, .7, 0, 1.1, '#6aa552', '#e0a030', 9);
    K.lamp(R + 3.3, 2.2, .6); K.chair(R + 2.2, 3.0, h.cushions[1], 1); K.table(R + 3.1, 3.0, .7, .7, .5, .3); K.cup(R + 3.4, 3.35, .51, undefined, true);
    for (let i = 0; i < 2; i++) { obj(); soft(3.6 + i * .2, R + .35, 0, .13, .3, .06, { r: .06, puff: .02 }, '#c9405f', { solid: false }); }
  };
  things();
  function cooler(x, y) { obj(); box(x, y, .08, .8, .6, .95, (u, v, f) => u < .06 || u > (f === 'x' ? .54 : .74) || v > .86 || v < .1 ? '#c9d2d6' : mod(v, .11) < .04 ? '#5a7a86' : '#8fb0bb', { solid: false }); obj(); for (const [a, c] of [[.05, .05], [.65, .05], [.05, .45], [.65, .45]]) box(x + a, y + c, 0, .1, .1, .08, '#241c28', { solid: false }); }
  function sewing(x, y) { K.table(x, y, 1.0, .55, .52, .08); obj(); box(x + .22, y + .16, .52, .56, .2, .08, '#1f1a26', { solid: false }); box(x + .66, y + .18, .6, .12, .16, .26, '#1f1a26', { solid: false }); box(x + .24, y + .18, .82, .54, .16, .11, (u, v) => Math.abs(v - .05) < .02 ? '#e7bd55' : '#1f1a26', { solid: false }); box(x + .26, y + .2, .62, .06, .1, .2, '#2b2534', { solid: false }); obj(); top(x + .03, y + .2, .3, .32, .525, (u, v) => mod(u + v, .12) < .05 ? '#f3e6c4' : h.cushions[0]); }
  function toys(x, y) { obj(); box(x, y, 0, .75, .5, .34, (u, v) => mod(u, .25) < .03 || v > .28 ? mix(wood, dark, .2) : mix(wood, '#c78a58', .35), { solid: false }); obj(); for (let i = 0; i < 6; i++) box(x + .08 + noise(i, 3) * .5, y + .06 + noise(i, 5) * .28, .3 + noise(i, 7) * .08, .14, .14, .14, BOOKS[i], { solid: false }); obj(); for (let i = 0; i < 4; i++) { const tx = x + .95 + i * .34; box(tx, y + .2, .06, .28, .2, .16, BOOKS[(i + 1) % 7], { solid: false }); box(tx + .02, y + .22, 0, .07, .16, .07, '#241c28', { solid: false }); box(tx + .2, y + .22, 0, .07, .16, .07, '#241c28', { solid: false }); } }
  // Facing the wall, everything is placed by where it stands in the house.
  if (front) {
    if (!open) { cooler(R + 1.7, 3.4); sewing(R + .8, 5.6); toys(1.2, R + .7); }
    else { K.plant(R + 1.2, 1.2, 0, 1.3, '#4c8a49', '#c4623a', 10); K.plant(R + 2.6, 3.2, 0, 1.1, '#6aa552', '#e0a030', 9); }
  } else {
  // At the front, placed by where they show on the screen: a cooler, the sewing machine, a toy box.
  if (!open) { cooler(...spot(-480, 322)); sewing(...spot(420, 345)); toys(...spot(-260, 372)); }
  }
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
