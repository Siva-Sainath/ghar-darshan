// The top of the house: a painted frieze under the roof, lamps hanging from it, and art high on the bare corners.
import { mix } from './draw.js';
import { HT, mod } from './kit.js';

export function ceiling(b, K, h, room, R) {
  const { soft, sideX, sideY, obj } = b, [deep, gold, second, cream] = h.rug, wood = h.wood;
  // Scallops and dots, hanging a little below the roof along both walls.
  const frieze = (u, v) => { const x = mod(u, .42) - .21, low = .07 + .06 * Math.abs(x) / .21; if (v < low - .05) return null; if (v > .25) return wood; if (v > .22) return gold; if (v < low) return gold;
    const d = Math.hypot(x, v - .155); return d < .03 ? cream : d < .062 ? second : mod(u + .21, .42) < .03 ? gold : deep; };
  obj(); sideY(.05, .02, R - .04, HT - .3, .3, frieze); obj(); sideX(.05, .02, R - .04, HT - .3, .3, frieze);
  // A lantern on a chain, lit.
  const lantern = (x, y, drop, c) => { obj(); for (let z = HT - .2; z > HT - drop; z -= .07) soft(x - .012, y - .012, z, .025, .025, .05, {}, '#c99a3c', { solid: false });
    const z = HT - drop - .3; soft(x - .07, y - .07, z + .26, .14, .14, .07, { r: .05 }, wood, { solid: false }); soft(x - .13, y - .13, z, .26, .26, .26, { r: .1, puff: .05 }, (u, v, f, t) => (mod(u + v, .12) < .025 ? '#c99a3c' : t > .5 ? c : mix(c, '#ffe9a8', .55)), { solid: false }); soft(x - .03, y - .03, z - .09, .06, .06, .09, {}, '#f0c25a', { solid: false });
    K.lamps.push({ x: x + .2, y: y + .2, z: z + .1, r: 1.7, i: .34, shadow: false }); };
  lantern(.55, 6.2, .5, h.cushions[0]); lantern(7.55, .5, .5, h.cushions[0]);
  // A round piece of mirror work high in the corner, on each wall.
  const roundel = (u, v) => { const d = Math.hypot(u - .3, v - .3), a = Math.atan2(v - .3, u - .3); if (d > .3) return null; if (d > .26) return gold; if (d > .17) return mod(a, .63) < .32 ? second : cream; if (d > .12) return gold; return d < .06 ? '#dff1f4' : mod(a, 1.05) < .5 ? deep : second; };
  if (!(h.grand && room === 'living')) { obj(); sideY(.045, .18, .6, 1.72, .6, roundel); obj(); sideX(.045, .18, .6, 1.72, .6, roundel); }
  // The Raichands' own house has a chandelier over the sitting corner: three tiers of crystal on a brass stem.
  if (h.grand && room === 'living') { const x = 1.15, y = 1.15; obj(); for (let z = HT + .12; z > 2.34; z -= .06) soft(x - .016, y - .016, z, .032, .032, .05, {}, '#f0c25a', { solid: false });
    for (const [r, z, n] of [[.2, 2.3, 6], [.42, 2.06, 10], [.24, 1.86, 7]]) { obj(); soft(x - r * .55, y - r * .55, z, r * 1.1, r * 1.1, .05, { r: r * .5 }, '#c99a3c', { solid: false });
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; soft(px - .025, py - .025, z - .14, .05, .05, .13, {}, i % 2 ? '#e8f6fa' : '#bfe0ea', { solid: false }); soft(px - .03, py - .03, z + .03, .06, .06, .08, { r: .03 }, '#ffe08a', { solid: false }); } }
    soft(x - .05, y - .05, 1.62, .1, .1, .14, { r: .05 }, '#e8f6fa', { solid: false }); K.lamps.push({ x: 1.5, y: 1.5, z: 2.0, r: 3.4, i: .5, shadow: false }); }
}
