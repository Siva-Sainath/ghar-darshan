import { mix, noise } from './draw.js';
// One flat, four families' taste. Colours, floor, wall and the pieces that make it theirs.
const step = (v, m) => ((v % m) + m) % m;
const marble = (a, b) => (x, y) => { const gx = step(x, 1.2), gy = step(y, 1.2); if (gx < .035 || gy < .035) return mix(a, b, .8); const v = Math.sin(x * 2.1 + Math.sin(y * 3.3) * 1.3 + Math.floor(x / 1.2) * 9); return v > .965 ? mix(a, b, .5) : mix(a, b, noise(Math.floor(x / 1.2), Math.floor(y / 1.2)) * .16); };
const oxide = (x, y) => { const e = step(x, 2.4) < .04 || step(y, 2.4) < .04; return e ? '#7b2c22' : mix('#b34a35', '#a8412f', noise(Math.floor(x * 5), Math.floor(y * 5)) * .6); };
const patterned = (x, y) => { const s = .8, u = step(x, s) / s - .5, v = step(y, s) / s - .5, d = Math.abs(u) + Math.abs(v), q = Math.hypot(u, v); if (q < .12) return '#d8703c'; if (q < .2) return '#f4ead6'; if (d > .62) return q > .62 ? '#d8703c' : '#5d9c9f'; if (Math.abs(d - .45) < .05) return '#5d9c9f'; return '#efe0c6'; };
const terrazzo = (x, y) => { if (step(x, 1.5) < .03 || step(y, 1.5) < .03) return '#a88c56'; const n = noise(Math.floor(x * 24), Math.floor(y * 24)); return n > .975 ? '#cf9480' : n > .95 ? '#a3b5a2' : n > .92 ? '#b9a78f' : n > .8 ? '#f2e9d6' : '#e6dbc4'; };
export const HOMES = {
  modern: { label: 'City flat', wallX: '#eadfce', wallY: '#e4d6c2', floor: marble('#efe5d6', '#cdbda6'), feature: 'slats', wood: '#8a5636', sofa: '#3f6f78', sofaLite: '#548b92', cushions: ['#ee9a2b', '#c9405f', '#f3e5c6'], rug: ['#c8553d', '#f2dfba', '#274b5c', '#e79a35'], table: '#6b4128', curtain: '#d8a24c', led: true, seat: 'swing', shelf: true },
  south: { label: 'South Indian home', wallX: '#f6eed9', wallY: '#f3e8ce', floor: oxide, feature: 'pillars', wood: '#6d3b22', sofa: '#7c4627', sofaLite: '#f0dcae', cushions: ['#2e7a54', '#e8b23a', '#a72f3c'], rug: ['#e9d7a5', '#2e7a54', '#a72f3c', '#e8b23a'], table: '#6d3b22', curtain: '#f4ecd6', led: false, seat: 'swing', shelf: true, lampTall: true, kolam: true, banana: true },
  north: { label: 'North Indian home', wallX: '#f0b9a0', wallY: '#eba98f', floor: patterned, feature: 'arches', wood: '#7a4a2c', sofa: '#a83a4a', sofaLite: '#c9566a', cushions: ['#f0b030', '#2f7d86', '#f4ead6'], rug: ['#7e2340', '#f0b030', '#d95a7d', '#2f7d86'], table: '#7a4a2c', curtain: '#2f7d86', led: true, seat: 'charpai', shelf: true },
  joint: { label: 'Big joint family', wallX: '#bcd6bd', wallY: '#b0ccb4', floor: terrazzo, feature: 'photos', wood: '#94603a', sofa: '#8a5a36', sofaLite: '#e6c98f', cushions: ['#d9503f', '#3e62a8', '#efb13a'], rug: ['#3e62a8', '#f3e6c8', '#d9503f', '#efb13a'], table: '#94603a', curtain: '#e88f5a', led: false, seat: 'charpai', almirah: true, shelf: false, many: true },
};
for (const k in HOMES) HOMES[k].key = k;
