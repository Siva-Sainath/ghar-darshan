// What happened at home, drawn into the room over the furniture: the torn sofa, the broken cup, the power cut, a new
// plant, the guests' chappals. Small pixel drawings placed with the room's own projection, so they sit where the
// thing is, wherever the furniture was moved to. Which events there are comes from core/homeevents.js.
import { EVENTS, inRoom } from '../core/homeevents.js';
import { QUIRKS } from './quirks.js';

for (const [kind, e] of Object.entries(EVENTS)) QUIRKS[`ev-${kind}`] = e.says;

const piece = (K, id) => K.pieces?.find(p => p.id === id) ?? { dx: 0, dy: 0 };
// A round blob of pixels with a darker underside, the way everything else in the house is drawn.
function blob(g, x, y, r, c, dark) { const R = Math.max(1, Math.round(r)); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R + 1) { g.fillStyle = dark && j > R * .35 ? dark : c; g.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1); } }
const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
// How many pixels one metre along the floor takes here, so drawings keep their size on every screen.
const metre = b => { const [x0, y0] = b.at(0, 0, 0), [x1, y1] = b.at(1, 0, 0); return Math.hypot(x1 - x0, y1 - y0); };

const STUFF = '#e3d6bd', STUFF_DARK = '#a99a80';
function sofa(g, b, K) {
  const { dx, dy } = piece(K, 'sofa'), m = metre(b) / 40, at = (x, y, z) => b.at(x + dx, y + dy, z);
  // A long rip across the backrest, with stuffing coming out of it.
  const [ax, ay] = at(.3, 1.3, .84), [zx, zy] = at(.3, 3.4, .84);
  for (let i = 0; i <= 48; i++) { const k = i / 48; px(g, ax + (zx - ax) * k, ay + (zy - ay) * k + Math.sin(i * 1.1) * 2.6 * m, Math.max(2, 2 * m), Math.max(3, 4 * m), '#2a1614'); }
  const gx = (ax + zx) / 2, gy = (ay + zy) / 2;
  for (const [u, v, r] of [[-20, 6, 3.2], [-13, 1, 4.2], [-5, -3, 5.2], [3, -5, 5], [11, -9, 4.2], [19, -13, 3.2]]) blob(g, gx + u * m, gy + v * m, r * m, STUFF, STUFF_DARK);
  // And a great hole in the seat front, pale stuffing against the red, facing whoever walks in.
  const face = (y, z) => at(1.14, y, z), shape = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([y, z], i) => g[i ? 'lineTo' : 'moveTo'](...face(y, z))); g.closePath(); g.fill(); };
  shape([[1.25, .5], [1.6, .38], [1.85, .52], [2.3, .4], [2.75, .55], [3.25, .46], [3.0, .24], [3.15, .06], [2.6, .16], [2.25, .03], [1.9, .18], [1.5, .06], [1.55, .26]], '#2a1614');
  shape([[1.45, .45], [1.62, .42], [1.87, .46], [2.3, .36], [2.73, .48], [3.05, .43], [2.85, .24], [2.9, .14], [2.55, .22], [2.25, .11], [1.92, .24], [1.65, .15], [1.7, .28]], '#f4ead2');
  for (const [y, z, r] of [[1.75, .34, 4.5], [2.15, .24, 5.5], [2.5, .36, 5], [2.8, .3, 3.5], [2.05, .42, 3.5]]) { const [x, sy] = face(y, z); blob(g, x, sy, r * m, '#fdf8ec', STUFF); }
  // Bits of it all over the floor, out to where the dog is.
  const [fx, fy] = at(1.35, 2.1, 0), [dxp, dyp] = b.at(K.dog?.x ?? 3.7, K.dog?.y ?? 4, 0);
  for (let k = 0; k < 9; k++) { const t = k / 8; blob(g, fx + (dxp - fx) * t * .85 + Math.sin(k * 2.7) * 7 * m, fy + (dyp - fy) * t * .85 + Math.cos(k * 1.9) * 3 * m, (1.6 + (k % 3) * .6) * m, STUFF, STUFF_DARK); }
  // The cushion he ran off with, next to him.
  const [cx, cy] = b.at((K.dog?.x ?? 3.7) - .55, (K.dog?.y ?? 4) + .35, 0);
  for (let j = 0; j < 7 * m; j++) px(g, cx - 9 * m + j * .4, cy - 4 * m + j, 18 * m - j * .8, 1, j < 2 * m ? '#e9a23a' : '#c9772c');
  blob(g, cx + 6 * m, cy - 3 * m, 3 * m, STUFF, STUFF_DARK); blob(g, cx + 9 * m, cy - 6 * m, 2 * m, STUFF, STUFF_DARK);
  return [at(.1, .8, 1.05), at(1.2, 3.6, 1.05), at(1.3, .8, 0), at(1.3, 3.8, 0), [cx + 12 * m, cy + 4 * m]];
}

function cup(g, b, K) {
  // On the floor in front of everybody, where a phone sees it without moving.
  const m = metre(b) / 40, [x, y] = b.at(5.3, 5.5, 0);
  // A little pool of chai first, then the pieces on top of it.
  for (let j = -5; j <= 5; j++) px(g, x - 20 * m + Math.abs(j) * 3 * m, y + j * m, 40 * m - Math.abs(j) * 6 * m, Math.max(1, m), j < -3 ? '#a06a3a' : '#7e4e2a');
  for (const [u, v, w, h] of [[-15, -8, 7, 3], [-5, -11, 5, 4], [6, -9, 8, 3], [15, -3, 5, 3], [-10, 3, 6, 3], [3, 5, 5, 3], [12, 6, 4, 3], [-18, 0, 4, 2]]) { px(g, x + u * m, y + v * m, w * m, h * m, '#f6f0e4'); px(g, x + u * m, y + (v + h - 1) * m, w * m, m, '#3e6fa8'); px(g, x + u * m, y + v * m, w * m, 1, '#ffffff'); }
  // The handle, which always survives.
  const hx = x + 21 * m, hy = y - 6 * m; px(g, hx, hy, 6 * m, 1.6 * m, '#f6f0e4'); px(g, hx + 4.4 * m, hy, 1.6 * m, 6 * m, '#f6f0e4'); px(g, hx, hy + 4.4 * m, 6 * m, 1.6 * m, '#f6f0e4');
  return [[x - 22 * m, y - 13 * m], [x + 28 * m, y + 10 * m]];
}

function plant(g, b, t, still) {
  const m = metre(b) / 30, [x, y] = b.at(PLANT[0], PLANT[1], 0), sway = still ? 0 : Math.sin(t * 1.4) * .8;
  g.fillStyle = 'rgba(40,20,15,.35)'; g.beginPath(); g.ellipse(x, y, 14 * m, 5 * m, 0, 0, 7); g.fill();
  // A clay pot with a red bow, still on it from the shop, dark-edged so it stands clear of the floor.
  for (let j = -1; j <= 13 * m; j++) { const w = (14 + Math.max(0, j) * .5) * m, l = x - (7 + Math.max(0, j) * .25) * m; px(g, l - 1, y - 13 * m + j, w + 2, 1, '#2a1614'); if (j >= 0 && j < 13 * m) px(g, l, y - 13 * m + j, w, 1, j < 3 * m ? '#e08a58' : '#b5563f'); }
  px(g, x - 9 * m, y - 8 * m, 18 * m, 3 * m, '#d9323c'); blob(g, x + 8 * m, y - 7 * m, 2.4 * m, '#e84a4a', '#a8262c');
  const leaves = [[0, -22, 6], [-7, -18, 5], [7, -18, 5], [-3, -28, 5], [4, -27, 4.5], [-9, -25, 4], [9, -23, 4]], put = (grow, c, dark) => { for (const [u, v, r] of leaves) blob(g, x + (u + sway * (-v / 20)) * m, y + v * m, r * m + grow, c, dark); };
  put(1.5, '#1f3d1c'); put(0, '#6db352', '#3f7a3a');
  // A sparkle: it's new.
  if (!still && Math.sin(t * 2.2) > .2) { const s = Math.round(3 * m), sx = x + 13 * m, sy = y - 33 * m; px(g, sx - s, sy, 2 * s + 1, 1, '#fff3c4'); px(g, sx, sy - s, 1, 2 * s + 1, '#fff3c4'); }
  return [[x - 14 * m, y - 34 * m], [x + 14 * m, y + 4]];
}

// In the open floor at the front, where a phone sees it without moving.
const PLANT = [6.3, 6.4];
const SOLES = ['#7a4a2c', '#2f5f86', '#b8455f', '#3a3a44', '#c99a3c', '#4f7d3a', '#8a2c44', '#e8743b'];
function guests(g, b) {
  const m = metre(b) / 40;
  // Chappals and shoes, every which way, the way guests leave them at the door.
  const pts = [];
  for (const [i, [X, Y]] of [[5.3, 6.1], [6.2, 5.7], [6.0, 6.7], [6.9, 6.3]].entries()) {
    const [x, y] = b.at(X, Y, 0), c = SOLES[i * 2 % SOLES.length];
    // A pair of chappals: rounded soles, each with its V strap.
    for (const k of [0, 1]) {
      const cx = x + k * 13 * m + 5 * m, cy = y + k * 5 * m + (i % 2) * 3 * m + 8 * m, sole = (rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(cx, cy, rx, ry, (i % 2 ? .35 : -.35), 0, 7); g.fill(); };
      sole(5.6 * m + 1.5, 10 * m + 1.5, '#2a1614'); sole(5.6 * m, 10 * m, c);
      g.strokeStyle = '#fff3dc'; g.lineWidth = Math.max(1.5, 1.8 * m); g.beginPath(); g.moveTo(cx - 4.5 * m, cy + m); g.lineTo(cx, cy - 6 * m); g.lineTo(cx + 4.5 * m, cy + m); g.stroke();
    }
    pts.push([x - 2, y - 2], [x + 23 * m, y + 26 * m]);
  }
  return pts;
}

// Before the people: what lies on the furniture and the floor. Each draw says the box it covers, for a button.
export function drawUnder(g, { b, K, room, events = [], t = 0, still = false }) {
  const boxes = [];
  for (const e of inRoom(events, room)) {
    if (e.kind === 'sofa' && room === 'living' && K.pieces?.some(p => p.id === 'sofa')) boxes.push([e.kind, sofa(g, b, K)]);
    else if (e.kind === 'cup' && room === 'living') boxes.push([e.kind, cup(g, b, K)]);
    else if (e.kind === 'plant' && room === 'living') boxes.push([e.kind, plant(g, b, t, still)]);
    else if (e.kind === 'guests' && room === 'living') boxes.push([e.kind, guests(g, b)]);
  }
  return boxes;
}

// The dog who did it: a little worried drop over his head.
function guilty(g, b, K, t, still) {
  const m = metre(b) / 40, [x, y] = b.at(K.dog.x, K.dog.y, 0), top = y - (K.dog.big ? 78 : 50) * m + (still ? 0 : Math.round(Math.sin(t * 3) * 1.5));
  px(g, x + 6 * m, top - 2, 22 * m, 18 * m, '#3b2418'); px(g, x + 6 * m + 1, top - 1, 22 * m - 2, 18 * m - 2, '#fff6e2'); px(g, x + 9 * m, top + 16 * m - 2, 3 * m, 3 * m, '#fff6e2');
  // A strip of the red cover, still in his mouth.
  const big = K.dog.big ? 1.5 : 1, mx = x - 4 * m * big, my = y - 20 * m * big;
  for (let j = 0; j < 20 * m; j++) px(g, mx - 6 * m + Math.sin(j / (3 * m)) * 2 * m, my + j, 9 * m - j * .2, 1, j % Math.ceil(5 * m) < 2 ? '#e8b23a' : '#a5232f');
  const cx = x + 17 * m, cy = top + 8 * m; for (let j = -5; j <= 4; j++) { const w = j < 0 ? (j + 6) * .45 : Math.sqrt(Math.max(0, 16 - j * j)) * .9; px(g, cx - w * m, cy + j * m, Math.max(1, 2 * w * m), Math.max(1, m), j > 1 ? '#2f6fb8' : '#5aa8e8'); }
}

// After everything: the dog's worried look, and the dark of a power cut with its candles.
export function drawOver(g, { b, K, room, events = [], t = 0, still = false, W, H }) {
  const here = inRoom(events, room);
  if (here.some(e => e.kind === 'sofa') && room === 'living' && K.dog) guilty(g, b, K, t, still);
  if (!here.some(e => e.kind === 'power')) return;
  g.save(); g.fillStyle = 'rgba(10,6,30,.6)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  const table = K.pieces?.find(p => ['table', 'dining', 'reading', 'chairs', 'desk'].includes(p.id)), spots = [table ? [table.at[0], table.at[1], Math.max(.45, table.at[2] - .1)] : [3.5, 3.5, 0], [K.you?.x ?? 4, (K.you?.y ?? 3.5) + .6, 0]];
  for (const [x, y, z] of spots) { const [sx, sy] = b.at(x, y, z), flick = still ? 1 : .85 + .15 * Math.sin(t * 13 + x), r = g.createRadialGradient(sx, sy - 6, 0, sx, sy - 6, 150 * flick); r.addColorStop(0, 'rgba(255,170,80,.42)'); r.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = r; g.fillRect(sx - 160, sy - 166, 320, 320); }
  g.restore();
  for (const [x, y, z] of spots) { const m = metre(b) / 40, [sx, sy] = b.at(x, y, z).map(Math.round), q = still ? 0 : Math.round(Math.sin(t * 11 + x) * 1.2); px(g, sx - 2 * m, sy - 12 * m, 4 * m, 12 * m, '#f4ecd8'); px(g, sx - 2, sy - 12 * m - 5 - q, 4, 5, '#ff9a2c'); px(g, sx - 1, sy - 12 * m - 4 - q, 2, 3, '#fff3c4'); }
}

// One button over each thing drawn, so it can be tapped like anything else in the room.
export const eventSpots = boxes => boxes.map(([kind, pts]) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { id: `ev-${kind}`, kind: 'thing', label: EVENTS[kind].label, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; });
