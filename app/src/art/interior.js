// The living room seen from inside: a box in one-point perspective, painted pixel by pixel.
// A back wall, two side walls angling in, a red floor whose tiles recede and a beamed ceiling.
import { canvas, brush } from './draw.js';
import { C } from './palette.js';
import { prop } from './props.js';

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
// Ordered dithering keeps every gradient in pixels.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const step = (v, x, y, levels = 9) => Math.floor(v * levels + BAYER[(y & 3) * 4 + (x & 3)] / 16) / levels;

const COL = {
  wall: rgb('#f3dfb6'), wallShade: rgb('#c59a6e'), dado: rgb('#b4553a'), dadoDark: rgb('#7d3426'), trim: rgb('#d9a02e'),
  tileA: rgb('#a8432f'), tileB: rgb('#983a2b'), grout: rgb('#5f2319'), sheen: rgb('#e8936a'),
  ceil: rgb('#c99c6c'), beam: rgb('#6b3f24'), dusk: rgb('#3a2236'), glow: rgb('#ffcf6a'),
};

// Where everything goes, from the size of the picture and the part of it no card covers.
export function layout(W, H, free) {
  const phone = W < 340;
  const sw = Math.round(Math.max(150, Math.min(free.w * (phone ? .84 : .6), (free.h - (phone ? 150 : 130)) * 1.55, 380)) / 2) * 2;
  const sh = Math.round(sw * .6);
  const cx = Math.round(free.x + free.w / 2);
  const screen = { x: cx - sw / 2, y: free.y + (phone ? 22 : 26), w: sw, h: sh };
  const floor = screen.y + sh + 42;
  const left = phone ? 6 : Math.round(Math.max(free.x + free.w * .06, 34));
  const right = phone ? W - 6 : Math.round(Math.min(free.x + free.w * .96, W - 34));
  const ceil = screen.y - 20;
  return { W, H, free, phone, screen, cx, floor, ceil, left, right, vx: cx, vy: Math.round(ceil + (floor - ceil) * .5) };
}

function shell(g, L) {
  const { W, H, left, right, ceil, floor, vx, vy } = L;
  const img = g.createImageData(W, H), d = img.data;
  const put = (i, c, x, y) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  // Lamp light from the right, evening light from the left.
  const light = (x, y) => Math.max(0, 1 - Math.hypot((x - right + 40) / 130, (y - floor + 60) / 110));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const side = x < left ? (vx - x) / (vx - left) : x >= right ? (x - vx) / (right - vx) : 1;
    const top = vy + (ceil - vy) * side, bottom = vy + (floor - vy) * side;
    let c;
    if (y < top) {
      // Ceiling: teak beams running across, closer together further away.
      const z = (vy - ceil) / Math.max(1, vy - y);
      const beam = ((z * 5.2) % 1) < .26;
      c = beam ? mix(COL.beam, COL.dusk, step(z * .3, x, y)) : mix(COL.ceil, COL.beam, step(.12 + (1 - z) * .5, x, y));
      if (top - y < 4) c = top - y < 2 ? COL.beam : COL.trim;
    } else if (y >= bottom) {
      // Floor: square red-oxide tiles going away from you.
      const z = (floor - vy) / (y - vy), X = (x - vx) * z / 34, Z = (1 - z) * 9;
      const col = Math.floor(X + 100), row = Math.floor(Z);
      c = (col + row) & 1 ? COL.tileA : COL.tileB;
      const zUp = (floor - vy) / (y - 1 - vy);
      const seam = Math.floor((x - 1 - vx) * z / 34 + 100) !== col || Math.floor((1 - zUp) * 9) !== row;
      if (seam) c = COL.grout;
      else if (noise(x, y) > .93) c = mix(c, COL.sheen, .28);
      else if (noise(y, x) > .94) c = mix(c, COL.grout, .3);
      // A soft sheen down the middle, shadow along the foot of the walls.
      c = mix(c, COL.sheen, step(Math.max(0, 1 - Math.hypot((x - vx) / 150, (y - floor - 56) / 46)) * .42, x, y));
      c = mix(c, COL.grout, step(Math.max(0, 1 - (y - bottom) / 14) * .6, x, y));
    } else {
      // Walls: limewash above, a painted dado below. Side walls turn away from the light.
      const v = (y - top) / (bottom - top), back = side === 1;
      const speck = noise(x, y) > .9 ? .08 : noise(y * 3, x) > .97 ? -.1 : 0;
      if (v > .74) {
        c = mix(COL.dado, COL.dadoDark, step((v - .74) * 1.6, x, y));
        if (v > .95) c = COL.dadoDark;
        const u = back ? x : Math.round(side * 140);
        const k = (v - .83) * (bottom - top);
        if (Math.abs(k) < 4 && Math.abs((u % 20) - 10) <= 4 - Math.abs(k)) c = Math.abs(k) < 1.5 ? rgb(C.marigoldLight) : COL.trim;
      } else if (v > .715) c = v > .73 ? COL.trim : rgb(C.lime);
      else {
        c = mix(COL.wall, COL.wallShade, step(Math.max(0, .34 - v) * 1.1 + (back ? Math.abs(x - vx) / W * .34 : 0), x, y));
        if (speck) c = mix(c, speck > 0 ? [255, 250, 232] : COL.wallShade, Math.abs(speck) * 3);
      }
      if (!back) c = mix(c, COL.dusk, step(Math.min(.55, .16 + (side - 1) * .5), x, y));
      if (back && (x - left < 3 || right - x <= 3)) c = mix(c, COL.wallShade, .6);
      if (y - top < 5) c = mix(c, COL.dusk, .32);
    }
    const l = light(x, y);
    if (l > 0) c = mix(c, COL.glow, step(l * .34, x, y));
    put(i, c, x, y);
  }
  g.putImageData(img, 0, 0);
}

// A rug lying flat on that floor, narrow end away from you.
function rug(b, L) {
  const { floor, vx, vy, phone } = L, y0 = floor + 16, y1 = floor + (phone ? 80 : 96), half = (phone ? 78 : 104);
  const k = y => (y - vy) / (y0 - vy);
  const band = (from, to, inset, colour) => { for (let y = from; y < to; y++) { const w = Math.round((half - inset) * k(y)); b.r(vx - w, y, w * 2, 1, colour); } };
  for (let y = y0 - 2; y < y1 + 3; y++) { const w = Math.round(half * k(y)) + 2; b.r(vx - w, y, w * 2, 1, 'rgba(59,36,24,.35)'); }
  band(y0, y1, 0, 'marigold'); band(y0 + 3, y1 - 4, 5, 'indigoDark'); band(y0 + 6, y1 - 8, 11, 'lime2'); band(y0 + 8, y1 - 11, 14, 'indigo');
  const mid = Math.round((y0 + y1) / 2) - 2;
  for (let n = -2; n <= 2; n++) for (let j = -14; j <= 14; j++) {
    const w = Math.round((1 - Math.abs(j) / 15) * 13 * k(mid + j)), x = vx + Math.round(n * 34 * k(mid + j));
    b.r(x - w, mid + j, w * 2, 1, Math.abs(j) < 5 ? 'marigoldLight' : Math.abs(j) < 9 ? 'rani' : 'terracottaLight');
  }
  for (let x = vx - Math.round(half * k(y1)); x < vx + half * k(y1); x += 5) b.r(x, y1, 2, 4, 'lime2');
}

// The big wooden television: the thing this room is about. The picture is laid over its glass.
function television(b, L) {
  const { x, y, w, h } = L.screen, side = L.phone ? 10 : 30, floor = L.floor;
  const X = x - 12, Y = y - 12, W = w + 24 + side, bottom = y + h + 14;
  b.r(X + 6, floor + 4, W - 4, 7, 'rgba(59,36,24,.4)');
  // Stand with two drawers and turned legs.
  b.r(X + 8, bottom, W - 16, floor - bottom - 6, 'teak').r(X + 8, bottom, W - 16, 3, 'teakDark').r(X + 8, floor - 9, W - 16, 3, 'teakDark');
  for (const dx of [X + 18, X + W / 2 + 6]) b.r(dx, bottom + 6, W / 2 - 24, floor - bottom - 18, 'teakDark').r(dx + 1, bottom + 7, W / 2 - 26, floor - bottom - 20, 'teak').r(dx + 1, bottom + 7, W / 2 - 26, 1, 'teakLight').r(dx + W / 4 - 18, bottom + 11, 12, 3, 'brassLight');
  for (const lx of [X + 12, X + W - 20]) b.r(lx, floor - 6, 8, 12, 'teakDark').r(lx + 2, floor - 6, 2, 12, 'teakLight');
  // Cabinet, with stepped corners.
  b.r(X + 3, Y, W - 6, bottom - Y, 'ink').r(X, Y + 3, W, bottom - Y - 6, 'ink');
  b.r(X + 4, Y + 2, W - 8, bottom - Y - 4, 'teak').r(X + 2, Y + 4, W - 4, bottom - Y - 8, 'teak');
  b.r(X + 4, Y + 2, W - 8, 3, 'teakLight').r(X + 2, Y + 4, 3, bottom - Y - 8, 'teakLight').r(X + 4, bottom - 5, W - 8, 3, 'teakDark').r(X + W - 5, Y + 4, 3, bottom - Y - 8, 'teakDark');
  for (let j = Y + 8; j < bottom - 8; j += 7) b.r(X + 6 + (j % 13), j, 14, 1, 'teakDark').r(X + W - 30 - (j % 11), j + 3, 12, 1, 'teakLight');
  b.r(x - 5, y - 5, w + 10, h + 10, 'brassDark').r(x - 4, y - 4, w + 8, h + 8, 'brass').r(x - 2, y - 2, w + 4, h + 4, 'ink').r(x, y, w, h, 'indigoDark');
  // Speaker cloth and two brass knobs.
  if (!L.phone) {
    const sx = x + w + 9;
    b.r(sx, y - 4, side - 5, h * .52, 'teakDark');
    for (let j = y - 1; j < y - 6 + h * .52; j += 4) b.r(sx + 3, j, side - 11, 2, 'lime3');
    for (const ky of [y + h * .68, y + h * .88]) b.o(sx + 11, Math.round(ky), 7, 7, 'ink').o(sx + 11, Math.round(ky), 6, 6, 'brass').o(sx + 9, Math.round(ky) - 2, 2, 2, 'brassLight').r(sx + 11, Math.round(ky) - 6, 2, 6, 'ink');
  }
  // Crochet runner over the top, a vase of marigolds and the two rods of the aerial.
  const rx = x + w * .12, rw = w * .5;
  b.r(rx, Y - 1, rw, 5, 'white');
  for (let i = 0; i < rw - 7; i += 8) b.r(rx + i, Y + 4, 7, 2, 'white').r(rx + i + 2, Y + 6, 3, 2, 'white').p(rx + i + 3, Y + 2, 'lime3');
  const vx = x + w * .8;
  b.r(vx - 5, Y - 11, 10, 11, 'brass').r(vx - 7, Y - 13, 14, 3, 'brassLight').r(vx - 4, Y - 9, 2, 8, 'brassLight').r(vx - 7, Y - 1, 14, 2, 'brassDark');
  for (const [dx, dy] of [[-7, -18], [0, -23], [6, -17], [-1, -16]]) b.o(vx + dx, Y + dy, 4, 4, 'marigold').o(vx + dx - 1, Y + dy - 1, 2, 2, 'marigoldLight');
}

function toran(b, L) {
  const { left, right, ceil } = L;
  for (let x = left + 4; x < right - 6; x += 10) {
    const sag = Math.round(Math.sin(((x - left) % 60) / 60 * Math.PI) * 5), y = ceil + 2 + sag;
    b.r(x - 4, y - 2, 10, 1, 'neemDark').o(x, y, 3, 3, (x / 10 | 0) % 2 ? 'marigold' : 'marigoldLight').p(x - 1, y - 1, 'lime').r(x + 4, y, 3, 6, 'neem').r(x + 5, y + 6, 1, 2, 'neemDark');
  }
}

// An evening window with its curtains, and the light it lays across the floor.
function eveningWindow(b, L, x, y, w, h) {
  b.r(x - 5, y - 5, w + 10, h + 10, 'ink').r(x - 4, y - 4, w + 8, h + 8, 'teak').r(x - 4, y - 4, w + 8, 2, 'teakLight');
  const sky = ['#2b2a63', '#3f3a7d', '#6a4a86', '#a85b7c', '#e0805a', '#f6ab52'];
  sky.forEach((c, i) => b.r(x, y + (h / 6) * i, w, h / 6 + 1, c));
  b.o(x + w - 12, y + 11, 5, 5, 'lime').o(x + w - 10, y + 9, 4, 4, '#2b2a63');
  for (const [sx, sy] of [[8, 7], [20, 14], [31, 5]]) if (sx < w - 4) b.p(x + sx, y + sy, 'lime');
  // Rooftops of the lane.
  for (let i = 0; i < w; i += 9) { const t = 6 + ((i * 7) % 11); b.r(x + i, y + h - t, 9, t, '#4a2a3a').r(x + i + 3, y + h - t + 3, 2, 2, 'brassLight'); }
  for (let i = 1; i < 3; i++) b.r(x + (w / 3) * i - 1, y, 2, h, 'teakDark');
  b.r(x, y + h / 2 - 1, w, 2, 'teakDark').r(x - 8, y - 9, w + 16, 3, 'brassDark');
  for (const [cx, dir] of [[x - 8, 1], [x + w - 4, -1]]) for (let j = 0; j < h + 14; j++) { const cw = Math.round(12 - 5 * Math.sin(Math.min(1, j / h) * Math.PI * .9)); b.r(dir > 0 ? cx : cx + 12 - cw, y - 6 + j, cw, 1, 'rani').r(dir > 0 ? cx + 3 : cx + 12 - cw + 3, y - 6 + j, 2, 1, 'raniDark'); }
}

// Everything that never moves, painted once.
export function backdrop(L) {
  const c = canvas(L.W, L.H), g = c.getContext('2d', { willReadFrequently: true });
  shell(g, L);
  const b = brush(g), { screen, floor, left, right, ceil, phone } = L;
  const at = (name, x, y, k = 1) => { const s = prop(name); g.drawImage(s, Math.round(x), Math.round(y), s.width * k, s.height * k); };
  const gapL = screen.x - 14 - left, gapR = right - (screen.x + screen.w + (phone ? 24 : 44));
  if (gapL > 62) {
    const w = Math.min(52, gapL - 24);
    eveningWindow(b, L, left + (gapL - w) / 2, ceil + 32, w, Math.min(58, floor - ceil - 100));
    g.fillStyle = 'rgba(255,190,110,.13)'; g.beginPath(); g.moveTo(left + 10, floor); g.lineTo(left + 62, floor); g.lineTo(left + 130, floor + 90); g.lineTo(left + 20, floor + 90); g.fill();
  }
  if (gapR > 44) {
    const x = screen.x + screen.w + (phone ? 24 : 44);
    at('dadaPhoto', x + (gapR - 44) / 2, ceil + 22);
    if (gapR > 96) at('clock', x + gapR - 40, ceil + 26);
  }
  toran(b, L);
  rug(b, L);
  television(b, L);
  if (gapR > 70) { b.r(right - 70, floor + 2, 66, 6, 'rgba(59,36,24,.3)'); at('showcase', right - 72, floor - 78); }
  return c;
}
