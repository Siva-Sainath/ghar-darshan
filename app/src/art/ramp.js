// Tone ramps with hue shifting: highlights lean warm, shadows lean cool.
import { C } from './palette.js';

const toHsl = h => {
  const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, s, l];
};
const toHex = (h, s, l) => {
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return `#${[f(0), f(8), f(4)].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
};
// Turn a hue part of the way towards another, the short way round.
const towards = (h, target, by) => { const d = ((target - h + 540) % 360) - 180; return (h + Math.sign(d) * Math.min(Math.abs(d), by) + 360) % 360; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const cache = new Map();
// Skin keeps to warm browns, so hands and faces never turn pink-red in shadow.
export function skinRamp(colour) {
  const base = C[colour] ?? colour, [h, s, l] = toHsl(base);
  const tone = dl => toHex(h - (dl < 0 ? 2 : -3), clamp(s + dl * .5, 0, 1), clamp(l + dl, .07, .97));
  return [tone(.06), base, tone(-.08), tone(-.14), tone(-.3)];
}
// [highlight, base, shade, deep, line]
export function ramp(colour) {
  const base = C[colour] ?? colour;
  let hit = cache.get(base);
  if (!hit) {
    const [h, s, l] = toHsl(base);
    const tone = (dl, target, turn) => toHex(s < .05 ? h : towards(h, target, turn), s, clamp(l + dl, .07, .97));
    hit = [tone(.09 * (1.2 - l * .6), 50, 14), base, tone(-.1, 280, 10), tone(-.18, 285, 18), tone(-.29, 300, 24)];
    cache.set(base, hit);
  }
  return hit;
}
