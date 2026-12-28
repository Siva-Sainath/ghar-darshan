// Small things every Indian home has. Tap one and it has something to say.
import { mix, noise, mod } from './kit.js';

export const QUIRKS = {
  'q-carrom': 'Carrom. The queen has been missing since 2009.',
  'q-peas': 'Peas to shell. Whoever walks past gets a handful to do.',
  'q-prints': 'Old photos, all over the floor. Somebody only came to look for one.',
  'q-cat': 'Mishti, the cat. She lives on the wall and comes down only for milk. She and Sultan pretend not to see each other.',
  'q-doily': 'The TV wears a crochet cover. The TV did not ask for this.',
  'q-remote': 'The remote is still in its plastic cover. It’ll stay fresh for years.',
  'q-lizard': 'He was here first. He pays no rent.',
  'q-nimbu': 'Lemon and chillies, for the evil eye. So far, so good.',
  'q-bag': 'The bag that holds all the other bags. Never throw one away.',
  'q-cooker': 'Three whistles for dal. Nobody remembers how many so far.',
  'q-cylinder': 'The gas cylinder. It only ever finishes when guests are here.',
  'q-ants': 'The ants have found the sugar. They told their friends.',
  'q-barni': 'Pickle, taking its sunbath. Don’t touch it with wet hands.',
  'q-crow': 'A crow on the railing. Someone’s coming home, they say.',
  'q-papad': 'Papads, drying. Three are missing already.',
  'q-cassette': 'A cassette and a pencil. If you know, you know.',
  'q-top': 'A wooden top. It still spins, if you still can.',
  'q-kite': 'Last January’s kite. The tree won.',
  'q-chappal': 'One chappal. Sultan knows where the other one is.',
  'q-sheru': 'Sheru. Guards the house from the postman and nobody else.',
  'q-laddoo': 'Laddoo, the youngest. Named after what he ate first.',
};
export function quirks(b, K, h, room) {
  const { box, soft, top, sideX, sideY, obj } = b;
  if (room === 'living') {
    obj('q-doily'); sideY(.175, 2.6, 1.2, 1.9, .27, (u, v) => { const edge = .07 + .05 * Math.abs(Math.sin(u * Math.PI / .2)); if (v < edge) return null; return mod(u, .1) < .03 && mod(v, .09) < .035 ? null : v > .24 || v < edge + .025 ? '#fffaf0' : '#efe2c8'; });
    if (!h.kolam) {
      const X = 3.15, Y = 5.35; obj('q-carrom'); box(X, Y, .02, 1.15, 1.15, .1, (u, v, f) => { if (f !== 't') return '#5a3220'; const e = Math.min(u, 1.15 - u, v, 1.15 - v); if (e < .08) return '#6b3d26'; for (const [a, c] of [[.12, .12], [1.03, .12], [.12, 1.03], [1.03, 1.03]]) if (Math.hypot(u - a, v - c) < .055) return '#1c1218'; if (e > .2 && e < .215) return '#8a3b2c'; const d = Math.hypot(u - .575, v - .575); return Math.abs(d - .17) < .012 ? '#8a3b2c' : d < .03 ? '#c4342e' : '#e3bd84'; });
      for (const [a, c, k] of [[.5, .52, 0], [.62, .5, 1], [.55, .64, 1], [.72, .7, 0], [.4, .7, 0], [.8, .38, 1], [.33, .36, 1], [.66, .84, 2]]) { obj('q-carrom'); soft(X + a - .04, Y + c - .04, .12, k === 2 ? .11 : .08, k === 2 ? .11 : .08, .025, {}, ['#2b2028', '#f6e6c4', '#d9503f'][k], { solid: false }); }
      for (const [x, y, c] of [[2.35, 5.7, h.cushions[0]], [3.5, 6.75, h.cushions[1]]]) { obj(); soft(x, y, 0, .62, .62, .17, { r: .2, puff: .1 }, (u, v) => Math.min(Math.abs(u), Math.abs(v)) < .025 ? '#fbf0d6' : c); }
    }
    obj(); top(5.6, 5.55, .85, .6, .012, (u, v) => Math.abs(u - .42) < .012 ? '#c9bda4' : v < .13 ? (u > .48 && mod(u, .07) < .045 && v > .04 ? '#2b2028' : '#f4ead2') : u > .5 && u < .76 && v > .17 && v < .36 ? '#8a9ca4' : mod(v, .05) < .016 && mod(u, .42) > .05 && mod(u, .42) < .37 ? '#a89c86' : '#f4ead2');
    obj('q-remote'); box(2.55, .22, .525, .34, .12, .05, (u, v, f) => f === 't' ? (u > .3 ? '#d6eaf0' : mod(u, .06) < .03 && mod(v, .05) < .028 ? (u < .06 ? '#e8434a' : '#e9e2d2') : '#2b2733') : '#bcd6df', { solid: false });
    obj('q-lizard'); const bits = [[0, 0], [.05, .015], [.1, .03], [.15, .035], [.2, .03], [.245, .02], [.28, .0], [.31, -.03], [.335, -.07]]; bits.forEach(([a, z], i) => sideY(.032, 5.05 + a, i > 5 ? .035 : .06, 2.32 + z, i > 5 ? .03 : i === 0 ? .075 : .06, i === 0 ? '#c9a878' : '#b8946a')); for (const [a, z] of [[.06, .07], [.06, -.035], [.19, .085], [.19, -.02]]) sideY(.031, 5.05 + a, .025, 2.32 + z, .05, '#a07e58'); sideY(.034, 5.06, .015, 2.36, .017, '#1a1218');
    obj('q-nimbu'); for (let i = 0; i < 26; i++) soft(.06, 7.28, 2.1 - i * .03, .02, .02, .03, {}, '#f3e6c4', { solid: false }); for (let i = 0; i < 6; i++) soft(.04, 7.2 + (i % 2) * .08, 1.98 - i * .07, .05, .13, .045, {}, i === 5 ? '#4f8a3f' : '#5fa04a', { solid: false }); soft(.0, 7.2, 1.4, .17, .17, .17, { puff: .05 }, '#ffe04a', { solid: false });
  }
  if (room === 'kitchen') {
    obj('q-peas'); top(2.35, 5.35, 1.5, 1.1, .01, (u, v) => mod(v, .06) < .018 && mod(u, .5) > .05 && mod(u, .5) < .44 ? '#b0a58e' : '#eee3ca'); for (let i = 0; i < 46; i++) { const a = noise(i, 1) * 6.3, r = noise(i, 2) * .3; soft(2.85 + Math.cos(a) * r, 5.8 + Math.sin(a) * r * .8, .01 + noise(i, 3) * .07, .15, .05, .045, {}, i % 3 ? '#6fae4a' : '#8cc65a', { solid: false }); } obj('q-peas'); soft(3.4, 5.75, .01, .5, .5, .2, { inset: t => .12 * (1 - t) }, (u, v, f) => f === 't' ? (Math.hypot(u, v) > .21 ? '#e7edef' : noise(Math.floor(u * 26), Math.floor(v * 26)) > .45 ? '#8fd05c' : '#5f9f3e') : '#b9c6cb');
    obj(); soft(1.25, 6.35, 0, .72, .72, .85, { r: .3, inset: t => t > .82 ? .1 + (t - .82) * .5 : .06 * Math.abs(t - .4) }, (u, v, f, t) => f === 't' ? '#f6eeda' : t > .4 && t < .62 ? '#c4342e' : (Math.floor(v * 24) + Math.floor(t * 30)) % 2 ? '#d6b988' : '#c9a976');
    for (const [x, y, c] of [[2.02, 6.95, '#b0743c'], [2.2, 7.15, '#c08048'], [1.95, 7.2, '#a86a38'], [2.35, 6.9, '#a8485a']]) { obj(); soft(x, y, 0, .18, .16, .14, { puff: .05 }, c, { solid: false }); }
    obj('q-bag'); soft(.03, 6.05, .95, .34, .52, .62, { r: .16, inset: t => t > .8 ? .1 + (t - .8) * .4 : .07 * Math.abs(t - .4) }, (u, v, f, t) => ['#f4f0ea', '#f4f0ea', '#c4e0ea', '#f3c1c9'][Math.floor(mod(v * 5 + t * 6 + noise(Math.floor(t * 9), Math.floor(v * 9)) * 2, 4))], { solid: false }); for (const y of [6.2, 6.4]) soft(.05, y, 1.52, .04, .03, .24, {}, '#e4ded2', { solid: false });
    obj('q-cooker'); soft(6.0, .2, .925, .42, .42, .3, { inset: t => t > .85 ? .02 : 0 }, (u, v, f, t, nx) => nx > .2 && nx < .65 ? '#f2f5f4' : '#aebbc0', { solid: false }); soft(6.04, .24, 1.225, .34, .34, .06, { puff: .06 }, '#c3ced3', { solid: false }); soft(6.17, .37, 1.285, .08, .08, .12, {}, '#2b2733', { solid: false }); box(6.36, .38, 1.13, .28, .07, .06, '#2b2733', { solid: false }); K.live.push({ steam: [6.21, .41, 1.44] });
    if (!h.chulha) { obj('q-cylinder'); soft(7.05, 1.15, 0, .5, .5, .8, { inset: t => t > .82 ? (t - .82) * .5 : t < .08 ? .04 : 0 }, (u, v, f, t, nx) => mod(t, .5) < .02 ? '#8f1f1c' : nx > .2 && nx < .6 ? '#e65a4c' : '#c4342e'); soft(7.12, 1.22, .8, .36, .36, .12, {}, (u, v, f) => Math.hypot(u, v) < .13 ? '#8f1f1c' : '#d8483a', { solid: false }); }
    obj('q-ants'); for (let i = 0; i < 26; i++) { const t = i / 26, x = 5.4 + t * 1.5 + Math.sin(t * 9) * .1, y = 5.0 + t * 1.7; top(x, y, .035, .03, .006, '#2a1518'); }
  }
  if (room === 'chai') {
    for (const [x, y, r] of [[6.05, 2.35, .22], [6.6, 2.2, .17]]) { obj('q-barni'); soft(x - r, y - r, 0, 2 * r, 2 * r, r * 2.5, { inset: t => t > .84 ? r * .35 : r * .12 * Math.abs(t - .4) }, (u, v, f, t) => t > .52 ? '#8a4a24' : '#f1e6cc'); soft(x - r * .7, y - r * .7, r * 2.5, r * 1.4, r * 1.4, .06, { puff: .03 }, '#fff6e4', { solid: false }); }
    obj('q-crow'); soft(3.3, -.02, h.rail === 'mud' ? .74 : 1.02, .34, .17, .2, { r: .08, puff: .07 }, '#2c2a3c', { solid: false }); soft(3.56, 0, (h.rail === 'mud' ? .74 : 1.02) + .15, .16, .14, .14, { puff: .04 }, '#3a3850', { solid: false }); soft(3.7, .04, (h.rail === 'mud' ? .74 : 1.02) + .2, .12, .05, .04, {}, '#15131d', { solid: false }); soft(3.14, .04, (h.rail === 'mud' ? .74 : 1.02) + .08, .2, .1, .04, {}, '#1f1d2b', { solid: false });
    obj('q-papad'); top(4.2, 5.7, 1.7, 1.2, .012, (u, v) => { const e = Math.min(u, 1.7 - u, v, 1.2 - v); if (e < .06) return '#c9405f'; const a = mod(u - .06, .39) - .195, c = mod(v - .06, .36) - .18, n = Math.floor((u - .06) / .39) + Math.floor((v - .06) / .36) * 4; if ([2, 5, 11].includes(n)) return '#f6efe0'; const d = Math.hypot(a, c); return d < .15 ? (noise(Math.floor(u * 40), Math.floor(v * 40)) > .86 ? '#7a5030' : d > .13 ? '#d9b468' : '#efd291') : '#f6efe0'; });
  }
  if (room === 'archive') {
    // A durrie under the old photos, so they sit in a corner of their own and not on bare floor.
    obj('q-prints'); top(3.0, 4.35, 3.55, 2.65, .008, (u, v) => { const e = Math.min(u, 3.55 - u, v, 2.65 - v); if (e < .06) return '#e9d8bd'; if (e < .16) return mod(u + v, .2) < .1 ? '#c4623a' : '#e9d8bd'; return mod(v, .36) < .18 ? '#7a3350' : '#8e4060'; });
    [[4.35, 5.55, .78, .56], [5.35, 5.2, .62, .82], [5.0, 6.35, .82, .6], [3.45, 6.1, .6, .78]].forEach(([x, y, w, d], i) => { const id = obj('q-prints'); K.prints.push({ id, x, y, w, d }); top(x, y, w, d, .014 + i * .001, (u, v) => { const e = Math.min(u, w - u, v, d - v); return e < .05 ? '#fbf6ea' : ['#8fb0ae', '#d9a878', '#a88fae', '#c9b078'][i]; }); });
    // The corner where people sit with the photos: two floor cushions, a lantern, and its warm pool of light.
    for (const [x, y, c] of [[3.15, 4.5, '#c4623a'], [5.85, 5.75, '#2f6f78'], [3.2, 6.25, '#d9a02e']]) { obj('q-prints'); soft(x, y, 0, .72, .72, .24, { r: .26, puff: .07 }, (u, v) => mod(Math.atan2(v - .31, u - .31), 1.05) < .1 ? '#f0c25a' : c); }
    obj('q-prints'); soft(5.9, 4.6, 0, .26, .26, .06, {}, '#5a3a24'); soft(5.94, 4.64, .06, .18, .18, .3, { inset: t => .03 * t }, () => '#ffd88a', { solid: false, glow: 1 }); soft(5.92, 4.62, .36, .22, .22, .05, {}, '#8a5a2a', { solid: false });
    K.lamps.push({ x: 5.4, y: 5.2, z: .7, r: 2.6, i: .65, c: [1.15, .85, .6], shadow: false }); K.lantern = [6.03, 4.73, .25];
    obj('q-prints'); box(3.2, 5.2, 0, .85, .62, .07, (u, v, f) => f !== 't' ? '#f4ead6' : Math.abs(u - .425) < .015 ? '#7a2c3c' : Math.min(mod(u, .425), .425 - mod(u, .425), v, .62 - v) < .035 ? '#8a2c44' : '#2e2430');
    obj('q-cassette'); for (const [x, y, z, c] of [[5.0, 3.55, 0, '#e8743b'], [5.05, 3.6, .07, '#3e7f97'], [4.98, 3.57, .14, '#f0c25a']]) box(x, y, z, .42, .28, .065, (u, v, f) => f !== 't' ? '#2b2733' : u > .06 && u < .36 && v > .05 && v < .2 ? (Math.min(Math.hypot(u - .14, v - .125), Math.hypot(u - .28, v - .125)) < .04 ? '#fdf6e4' : c) : '#2b2733', { solid: z === 0 }); for (let i = 0; i < 12; i++) soft(5.5 + i * .035, 3.75 - i * .012, .01, .04, .04, .04, {}, i > 10 ? '#2b2733' : i < 1 ? '#e8517a' : '#f0b030', { solid: false });
    obj('q-top'); soft(6.2, 3.3, .1, .26, .26, .2, { inset: t => t < .5 ? .1 * (1 - t * 2) : .02 + (t - .5) * .16 }, (u, v, f, t) => mod(t, .34) < .14 ? '#f0b030' : mod(t, .34) < .2 ? '#fdf6e4' : '#c4342e', { solid: false }); soft(6.31, 3.41, 0, .04, .04, .1, {}, '#c9d2d6', { solid: false });
  }
  if (room === 'pets') {
    obj('q-kite'); for (let i = 0; i < 40; i++) { const t = i / 40, w = .62 * (1 - Math.abs(t - .45) * 1.7); if (w > 0) soft(5.95 - w / 2, 2.32, 2.05 + t * .75, w, .03, .03, {}, u => (u > 0) === (t > .45) ? '#e8517a' : '#ffd04a', { solid: false }); } for (let i = 0; i < 22; i++) soft(5.95 + Math.sin(i / 3) * .06, 2.34, 2.0 - i * .045, .03, .03, .04, {}, i % 5 ? '#fdf6e4' : '#3e97b0', { solid: false });
    obj('q-chappal'); soft(1.75, 2.75, 0, .2, .46, .06, { r: .09 }, (u, v, f) => f === 't' ? (Math.abs(Math.abs(u) - (.2 + v) * .3) < .025 && v < .06 ? '#f4efe4' : '#4f8fc0') : '#2c5f86', { solid: false });
  }
}
