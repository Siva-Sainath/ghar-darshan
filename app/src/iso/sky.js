// What is outside: evening sky, moon, clouds, and the family's own city in three depths. Worked out once per room.
import { mix, noise, rgb } from './draw.js';

const mod = (v, m) => ((v % m) + m) % m;
const EVENING = [[0, '#12275a'], [.3, '#2d4a8c'], [.55, '#8a5a9e'], [.76, '#ef8a6a'], [1, '#ffd48a']];
const SUNSET = [[0, '#3c3f80'], [.28, '#7d5296'], [.52, '#d76a80'], [.76, '#f59d6c'], [1, '#ffd792']];
const grade = (stops, k) => { for (let i = 1; i < stops.length; i++) if (k <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (k - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return rgb(stops.at(-1)[1]); };
// The same noise for a pair of whole numbers, kept: the sky asks for the same few thousand again and again.
const kept = new Map(), lattice = (i, j) => { const k = i * 65536 + j; let v = kept.get(k); if (v === undefined) kept.set(k, v = noise(i, j)); return v; };
// Slow, joined-up noise for clouds.
const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = lattice(i, j), b = lattice(i + 1, j), c = lattice(i, j + 1), d = lattice(i + 1, j + 1); return (a + (b - a) * s) * (1 - t) + (c + (d - c) * s) * t; };

const dome = (x, y, r) => Math.abs(x) < r && y < 0 && (x / r) ** 2 + (y / (r * 1.15)) ** 2 < 1;
const onion = (x, y, r) => dome(x, y, r) || (Math.abs(x) < 1 && y < 0 && y > -r * 1.15 - 6);
// Palms and trees are asked about for every pixel of sky, so the ones too far off to matter are passed over first.
const palm = (x, y, h) => { if (x >= 17 || x <= -17 || y + h < -20 || (y >= 0 && y + h > 20)) return false; if (Math.abs(x - Math.sin(y / 14) * 2) < 1.4 && y < 0 && y > -h) return true; const q = y + h, a = Math.abs(x); return a < 17 && Math.abs(q - (a * a) / 22 + 3 + (Math.floor(a / 3) % 2)) < 2.2 - a * .06 + .6 || (a < 12 && Math.abs(q + 4 + a * .35 - (a * a) / 30) < 1.6); };
const blob = (x, y, r) => x * x + y * y < r * r;
const tree = (x, y, h) => x < 19 && x > -19 && y > -h - 14 && (y < 0 || y < 14 - h) && ((Math.abs(x) < 1.5 && y < 0 && y > -h) || blob(x, y + h, 11) || blob(x + 9, y + h - 5, 8) || blob(x - 9, y + h - 4, 9) || blob(x - 3, y + h + 6, 7));
// The one shape that says which city this is, standing on the skyline. x from its middle, y above the ground (minus is up).
const MARK = {
  Delhi: (x, y) => { const h = -y; if (h < 0 || h > 72) return false; return Math.abs(x) < 8 - h * .075 || (mod(h, 18) < 2.2 && Math.abs(x) < 9.6 - h * .075); },
  Mumbai: (x, y) => { const h = -y; if (h >= 10 && h < 13) return Math.abs(x) < 90; if (h < 0 || h > 66) return false; const a = Math.abs(Math.abs(x) - 3 - (66 - h) * .1); return a < 1.6 || (h > 13 && Math.abs(x) < 66 - h && mod(Math.abs(x) + h, 8) < 1); },
  Jaipur: (x, y) => { const h = -y, a = Math.abs(x), top = 48 - Math.floor(a / 11) * 8; if (h < 0 || a > 44) return false; if (h < top) return !(mod(x, 11) > 3 && mod(x, 11) < 8 && mod(h, 9) > 3 && mod(h, 9) < 7); return onion(mod(x + 5.5, 11) - 5.5, -(h - top), 4); },
  Kochi: (x, y) => palm(x, y, 58) || palm(x + 26, y, 44) || palm(x - 30, y, 48),
  Bengaluru: (x, y) => { const h = -y; return (Math.abs(x) < 26 && h > 0 && h < 26 && !(mod(x, 7) > 2 && mod(x, 7) < 5 && h > 4 && h < 19)) || onion(x, y + 26, 13) || onion(x + 21, y + 26, 5) || onion(x - 21, y + 26, 5) || tree(x + 48, y, 24) || tree(x - 48, y, 21); },
};
// Far roofs are pale with haze and near ones dark, with fewer windows lit, so the home stands out in front.
const LAYERS = [{ w: 21, lift: 36, vary: 24, col: '#8a6a9c', seed: 3, lit: .93 }, { w: 27, lift: 18, vary: 22, col: '#4f4a78', seed: 11, lit: .86 }, { w: 37, lift: 1, vary: 19, col: '#262a52', seed: 23, lit: .78 }];
const KITES = [[-196, -112, 7, '#ff5a4a', '#ffd23f'], [-64, -138, 5, '#3fd0c4', '#fff1cd'], [92, -124, 6, '#ffc648', '#e8517a'], [214, -90, 5, '#8fd06a', '#fff1cd']];
const LANTERNS = Array.from({ length: 9 }, (_, i) => [(noise(i, 41) - .5) * 520, noise(i, 43) * 96]);
// A paper kite and its string, and sky lanterns going up.
const flying = (px, py, mid, ground) => {
  for (const [dx, dy, r, a, b] of KITES) {
    const x = px - mid - dx, y = py - ground - dy;
    if (Math.abs(x) + Math.abs(y) * .8 <= r) return x * y > 0 ? a : b;
    if (y > r && y < r + 34 && Math.abs(x - Math.sin(y / 7) * 3 - (y - r) * .35) < .6) return '#e9d9ee';
  }
  for (const [across, up] of LANTERNS) {
    const x = px - mid - across, y = py - ground + 34 + up;
    if (Math.abs(x) < 2.5 && Math.abs(y) < 3.5) return y > 1.5 ? '#fff0b0' : '#ff9d4a';
  }
  return null;
};

const flat = (px, a, b, k) => soft(px / a + k, k * 1.7) * .65 + soft(px / b, k) * .35;
// Everything that is not a city. Each answers with a colour, or null for sky. `d` is how far below the horizon line.
const PLACES = {
  fields: (px, d, mid) => {
    if (d < -14 + flat(px, 60, 24, 3) * -14) { const n = Math.floor(px / 74), tx = px - n * 74 - 37; return lattice(n, 5) > .35 && tree(tx, d + 4, 30 + lattice(n, 2) * 10) ? '#3a4a46' : null; }
    if (d < 0) return lattice(Math.floor(px / 3), Math.floor(d / 3)) > .55 ? '#4a5a4a' : '#3f4f46';
    const hut = px - mid - (px < mid ? -118 : 134), hy = d - 14;
    if (Math.abs(hut) < 25 && hy < 0 && hy > -26 + Math.abs(hut) * .62) { if (hy < -11) return mix('#b0552f', '#5a2a24', mod(hut, 4) < 1 ? .5 : 0); if (Math.abs(hut) < 18) return Math.abs(hut - 5) < 3.5 && hy > -9 ? '#ffd27a' : '#b98658'; }
    const k = Math.floor(Math.sqrt(d + 1) * 1.6), row = mod(px + (px - mid) * d * .03, 7);
    return k % 3 === 0 ? (row < 5 ? '#e2b53c' : '#b98a34') : k % 3 === 1 ? (row < 3 ? '#7f9a48' : '#66843f') : row < 4 ? '#93a852' : '#7b9244';
  },
  palms: (px, d, mid) => {
    for (const [gap, h, c, s, drop] of [[41, 40, '#4a4a6a', 3, -8], [57, 52, '#2f4650', 8, 4], [83, 66, '#1f3840', 5, 18]]) { const n = Math.floor(px / gap), tx = px - (n + .2 + lattice(n, s) * .6) * gap; if (palm(tx, d - drop, h * (.75 + lattice(n, s + 1) * .4))) return c; }
    if (d < -6 - flat(px, 40, 12, 6) * 12) return null;
    if (d < 4) return '#33505a';
    const boat = px - mid - (px < mid ? -112 : 140);
    if (Math.abs(boat) < 26 - Math.max(0, d - 12) * 2 && d > 11 && d < 16) return '#4a2c1e'; if (Math.abs(boat) < 16 && d <= 11 && d > 2 + (boat / 16) ** 2 * 5) return mod(boat, 5) < 1 ? '#a87a3c' : '#d2a457';
    return lattice(Math.floor(px / 9 + d), Math.floor(d / 2)) > .74 ? '#f7b98a' : mod(Math.floor(d / 2), 3) ? '#7f6a94' : '#94739a';
  },
  mountains: (px, d) => {
    const far = -52 - flat(px, 58, 17, 2) * 62 + Math.abs(mod(px, 46) - 23) * .5, mid = -20 - flat(px, 47, 15, 9) * 42, near = 4 - flat(px, 60, 20, 4) * 26;
    if (d > near) { const n = Math.floor(px / 53), hx = px - n * 53 - 26; if (lattice(n, 6) > .3 && Math.abs(hx) < 9 && d < near + 20 && d > near + 6) return d < near + 12 ? '#4c5563' : Math.abs(hx - 3) < 2 || Math.abs(hx + 4) < 2 ? '#ffd98c' : '#8a5636'; return mod(px + Math.floor(d / 6) * 4, 8) > mod(d, 6) ? '#24443f' : '#2e5248'; }
    const w = 7, t = mod(px, w) - w / 2, tip = near - 9 - lattice(Math.floor(px / w), 3) * 9; if (d > tip && Math.abs(t) < (d - tip) * .32 + .5) return '#24443f';
    if (d > mid) return lattice(Math.floor(px / 2), Math.floor(d / 3)) > .6 ? '#4a5f7a' : '#41546e';
    if (d > far) { const lit = soft(px / 9, d / 13) > .5; return d < far + 15 + flat(px, 11, 5, 1) * 17 ? (lit ? '#fff0e6' : '#c3b7d8') : lit ? '#8a7aa6' : '#75679a'; }
    return null;
  },
  tea: (px, d) => {
    const a = -34 - flat(px, 80, 40, 3) * 34, b = -10 - flat(px, 66, 30, 7) * 32, c = 12 - flat(px, 90, 44, 11) * 24;
    if (d > c) { const n = Math.floor(px / 71), tx = px - n * 71 - 30; if (lattice(n, 4) > .6 && Math.abs(tx) < 1 && d < c + 3) return '#4a2c1e'; return mod(d - c + Math.sin(px / 30) * 3, 7) < 2.4 ? '#2c5238' : lattice(Math.floor(px / 3), Math.floor(d / 2)) > .5 ? '#5f9a4e' : '#4f8746'; }
    const n = Math.floor(px / 71), tx = px - n * 71 - 30; if (lattice(n, 4) > .35 && ((tx) ** 2 + (d - c + 21) ** 2 < 130 || (Math.abs(tx) < 1.3 && d > c - 12))) return '#33584a';
    if (d > b) return mod(d - b + Math.sin(px / 24) * 3, 6) < 2 ? '#3f6656' : '#58805f';
    return d > a ? (d < a + 5 ? '#8f86ac' : '#776f9c') : null;
  },
  // Across the bay: towers standing on the far shore, and the lights of the sea road.
  sea: (px, d, mid) => {
    const n = Math.floor(px / 19), x = px - n * 19, top = -18 - lattice(n, 8) * 52;
    if (d < -4) return lattice(n, 9) > .3 && x > 3 && x < 16 && d > top ? (mod(d, 7) < 3 && mod(x, 4) < 2 && lattice(n * 7 + Math.floor(x / 4), Math.floor(d / 7)) > .7 ? '#ffd48a' : '#41406a') : null;
    if (d < 2) return mod(px, 11) < 2 ? '#ffe2a0' : '#2c2c4e';
    return lattice(Math.floor(px / 8 + d), Math.floor(d / 2)) > .76 ? '#e79a9a' : mod(Math.floor(d / 2), 3) ? '#55608c' : '#68729c';
  },
  // Sandstone forts on low dry hills.
  forts: (px, d, mid) => {
    const hill = -14 - flat(px, 90, 40, 4) * 30, x = mod(px - mid, 190) - 95, wall = -48;
    if (d > hill) return lattice(Math.floor(px / 3), Math.floor(d / 3)) > .8 ? '#8a6a5a' : d > -4 ? '#b98a6a' : '#a5786a';
    if (Math.abs(x) < 46 && d > wall && !(mod(x, 9) < 3 && d < wall + 4)) return mod(x, 23) < 4 && d > wall + 10 && d < wall + 18 ? '#ffd48a' : '#c98a6a';
    return (dome(x + 38, d - wall + 2, 7) || dome(x, d - wall + 2, 11) || dome(x - 38, d - wall + 2, 7)) ? '#d9a07a' : null;
  },
  // The building across the lane: long corridors, doors left open, washing out.
  lane: (px, d, mid) => {
    const x = px - mid; if (d < -74) return Math.abs(mod(x, 92) - 46) < 9 && d > -88 ? '#3a2c4c' : null; if (d < -70) return '#a5786a';
    const f = mod(d + 70, 31), n = Math.floor((d + 70) / 31), bay = Math.floor(x / 29), u = x - bay * 29; if (u < 2.5) return '#6a4258'; if (f > 28) return '#b98a76'; if (f > 18) return mod(x, 3) < 1 || f < 19.5 ? '#4a2f44' : '#5f3c50';
    const q = lattice(bay * 5 + n, 3); if (f > 4 && f < 14 && u > 15 && mod(bay + n, 3)) { const p = Math.floor((u - 15) / 4.5); if (mod(u - 15, 4.5) < 3.8 && f < 9 + lattice(bay * 7 + p, n) * 6) return ['#c9566a', '#e9d9b4', '#5a7ab0', '#e0a040', '#6aa39a'][Math.floor(lattice(bay * 3 + p, n + 2) * 5)]; }
    if (Math.abs(f - 4) < .6) return '#d8c6a4'; if (u > 5 && u < 12) return q > .35 ? (f < 3 ? '#8a5a4a' : '#ffcf7e') : '#3a4a5c'; return '#8f6272';
  },
};

// `ground` is where the rooftops meet the sky; `mid` the middle of the picture.
export function skyOver({ mid, ground, place = 'city', city, sunset, high }) {
  const out = PLACES[place], stops = sunset ? SUNSET : EVENING, mark = MARK[city] ?? MARK.Bengaluru, leafy = city === 'Kochi', moon = { x: mid - 128, y: ground - 78 };
  const deep = v => (px, py) => { const c = v(px, py), d = py - ground - 6; return d > 0 ? mix(c, '#120d26', Math.min(.97, (d / 78) ** .8)) : c; };
  return deep((px, py) => {
    const k = Math.max(0, Math.min(1, py / Math.max(1, ground + 8))), step = k + (noise(px, py) - .5) * .02;
    let c = grade(stops, step);
    const md = Math.hypot(px - moon.x, py - moon.y);
    if (!sunset && md < 10.5) c = Math.hypot(px - moon.x - 5, py - moon.y + 3) < 9 ? mix(c, '#fff4d6', .14) : rgb('#fff1cd');
    else if (!sunset && md < 27) c = mix(c, '#ffe2b0', (27 - md) / 27 * .3);
    if (k < .5 && md > 13 && noise(Math.floor(px * 1.4) * 3.1, Math.floor(py * 1.4) * 1.7) > .9972) c = rgb('#fff2cc');
    // Long flat clouds, lit from underneath.
    const cl = k > .12 && k < .9 ? soft(px / 46 + 5, py / 9) * .65 + soft(px / 17, py / 4) * .35 : 0;
    if (cl > .6) c = mix(c, soft(px / 46 + 5, (py + 2) / 9) * .65 + soft(px / 17, (py + 2) / 4) * .35 < .6 ? '#ffd3a4' : '#b96a92', .3 + Math.min(.3, (cl - .6) * 2));
    const fly = flying(px, py, mid, ground);
    if (out) { const o = out(px, py - ground, mid); return o ? mix(o, sunset ? '#e8906a' : '#4a3a7a', py < ground - 30 ? .2 : .1) : fly ? rgb(fly) : c; }
    if (fly) c = rgb(fly);
    for (const s of [-1, 1]) if (mark(px - mid - s * 158, py - ground + 24)) c = mix('#6a4680', '#e0786f', .12);
    for (const l of LAYERS) {
      const n = Math.floor(px / l.w), x = px - n * l.w, r = lattice(n, l.seed), top = ground - l.lift - (leafy ? .35 : 1) * l.vary * r, tank = lattice(n, l.seed + 1);
      const roof = (tank > .62 && x > 4 && x < 12 && py > top - 6) || (tank < .2 && Math.abs(x - l.w / 2) < 1 && py > top - 11) || (tank > .3 && tank < .42 && py > top - 3 && mod(x, 4) < 1);
      if (py > top || roof) {
        c = mix(l.col, '#e0786f', Math.max(0, .14 - (py - top) * .004));
        const fy = mod(py - top, 9), wx = mod(x, 7);
        if (py > top + 4 && fy > 3 && fy < 7 && wx > 2 && wx < 6 && x < l.w - 3) { const q = lattice(n * 31 + Math.floor(x / 7), Math.floor((py - top) / 9) + l.seed); c = q > l.lit ? rgb(q > .93 ? '#ffe9b0' : '#f3ac5c') : mix(l.col, '#171233', .4); }
      }
      // Trees between the houses.
      const g = l.w * 2.7, m = Math.floor(px / g), tx = px - (m + .5) * g;
      if (lattice(m, l.seed + 7) > (leafy ? .1 : .45) && (leafy && l.lift > 5 ? palm(tx, py - ground + l.lift - 14, 30 + 12 * lattice(m, 4)) : tree(tx, py - ground + l.lift - 10, 14))) c = mix(l.col, '#1f4a4a', .5);
    }
    // One line of festival bulbs strung across the near roofs.
    const sag = ground - 30 + Math.abs(Math.sin(px / 31)) * 8; if (Math.abs(py - sag) < .6) c = rgb('#2a1f40'); if (mod(px, 9) < 2 && py > sag && py < sag + 2.4) c = rgb(mod(Math.floor(px / 9), 3) ? '#ffd66b' : '#ff8d5c');
    return high ? mix(c, '#ffffff', .02) : c;
  });
}
