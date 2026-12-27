// A tiny pixel-art room drawer. Shapes write colour, place and facing for every pixel; light is worked out after.
export const A = 48, B = 24, Z = 58; // one metre on screen
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
const rgbCache = new Map();
export const rgb = c => { if (Array.isArray(c)) return c; let v = rgbCache.get(c); if (!v) { const n = parseInt(c.slice(1), 16); rgbCache.set(c, v = [n >> 16, n >> 8 & 255, n & 255]); } return v; };
export const mix = (a, b, k) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
export const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// `view` is how the floor lies on the screen: one metre along x goes (a, b) pixels, one along y goes (c, d).
export const CORNER = { a: A, b: B, c: -A, d: B };
// Facing the back wall, with the side wall going off a little to the left.
export const FRONT = { a: A * 1.35, b: 0, c: -A * .55, d: A * .75 };
// A wide screen opens facing the wall. A tall one opens from the corner, where everything in a room can be reached.
export const firstView = () => (globalThis.innerHeight > globalThis.innerWidth ? 'corner' : 'front');

export function buffer(W, H, ox, oy, view = CORNER) {
  const n = W * H, b = { W, H, ox, oy, view, front: view !== CORNER, n, col: new Float32Array(n * 3), pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), dep: new Float32Array(n).fill(-1e9), id: new Uint16Array(n), glow: new Float32Array(n), occ: [], next: 1, names: {}, dx: 0, dy: 0 };
  const { a: va, b: vb, c: vc, d: vd } = view, det = va * vd - vc * vb;
  const at = (x, y, z) => [ox + x * va + y * vc, oy + x * vb + y * vd - z * Z];
  // Which point of the floor, at height z, is under a pixel.
  const under = (px, py, z) => { const u = px + .5 - ox, v = py + .5 - oy + z * Z; return [(u * vd - v * vc) / det, (v * va - u * vb) / det]; };
  const near = view === CORNER ? (x, y, z) => (x + y) * .612 + z * .5 : (x, y, z) => y * .612 + z * .5;
  let id = 1;
  const put = (px, py, x, y, z, nx, ny, nz, c, glow = 0) => {
    if (px < 0 || py < 0 || px >= W || py >= H || !c) return; const i = py * W + px, d = near(x, y, z); if (d < b.dep[i] - 1e-4) return;
    c = rgb(c); b.dep[i] = d; b.id[i] = id; b.glow[i] = glow; const j = i * 3; b.col[j] = c[0]; b.col[j + 1] = c[1]; b.col[j + 2] = c[2]; b.pos[j] = x; b.pos[j + 1] = y; b.pos[j + 2] = z; b.nor[j] = nx; b.nor[j + 1] = ny; b.nor[j + 2] = nz;
  };
  const paint = (m, ...where) => typeof m === 'function' ? m(...where) : m;
  const bounds = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.max(0, Math.floor(Math.min(...xs))), Math.min(W - 1, Math.ceil(Math.max(...xs))), Math.max(0, Math.floor(Math.min(...ys))), Math.min(H - 1, Math.ceil(Math.max(...ys)))]; };
  Object.assign(b, {
    at, near, obj(name) { id = ++b.next; if (name) b.names[id] = name; return id; },
    top(x0, y0, w, d, z, m, glow) { x0 += b.dx; y0 += b.dy; const [a, e, c, f] = bounds([at(x0, y0, z), at(x0 + w, y0, z), at(x0, y0 + d, z), at(x0 + w, y0 + d, z)]);
      for (let py = c; py <= f; py++) for (let px = a; px <= e; px++) { const [x, y] = under(px, py, z); if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + d) put(px, py, x, y, z, 0, 0, 1, paint(m, x - x0, y - y0, 't'), glow); } },
    // A flat face looking along +x (its own left-right is y).
    sideX(x, y0, d, z0, h, m, glow) { x += b.dx; y0 += b.dy; const [a, e, c, f] = bounds([at(x, y0, z0), at(x, y0 + d, z0), at(x, y0, z0 + h), at(x, y0 + d, z0 + h)]);
      if (!vc) return; for (let px = a; px <= e; px++) { const y = (px + .5 - ox - x * va) / vc; if (y < y0 || y >= y0 + d) continue; for (let py = c; py <= f; py++) { const z = (oy + x * vb + y * vd - py - .5) / Z; if (z >= z0 && z < z0 + h) put(px, py, x, y, z, 1, 0, 0, paint(m, y - y0, z - z0, 'x'), glow); } } },
    sideY(y, x0, w, z0, h, m, glow) { y += b.dy; x0 += b.dx; const [a, e, c, f] = bounds([at(x0, y, z0), at(x0 + w, y, z0), at(x0, y, z0 + h), at(x0 + w, y, z0 + h)]);
      for (let px = a; px <= e; px++) { const x = (px + .5 - ox - y * vc) / va; if (x < x0 || x >= x0 + w) continue; for (let py = c; py <= f; py++) { const z = (oy + x * vb + y * vd - py - .5) / Z; if (z >= z0 && z < z0 + h) put(px, py, x, y, z, 0, 1, 0, paint(m, x - x0, z - z0, 'y'), glow); } } },
    box(x, y, z, w, d, h, m, { solid = true, glow } = {}) { b.top(x, y, w, d, z + h, m, glow); b.sideX(x + w, y, d, z, h, m, glow); b.sideY(y + d, x, w, z, h, m, glow); if (solid) b.occ.push([x + b.dx, y + b.dy, z, x + b.dx + w, y + b.dy + d, z + h]); },
    // Anything soft or round: thin slices of a rounded footprint. `inset(t)` shapes it from bottom (0) to top (1).
    soft(x, y, z, w, d, h, { r = Math.min(w, d) / 2, inset, puff = 0 } = {}, m, { solid = true, glow } = {}) {
      x += b.dx; y += b.dy; const cx = x + w / 2, cy = y + d / 2, steps = Math.max(1, Math.round(h * Z)); const ins = inset ?? (t => puff ? puff * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .55) / .45) ** 2))) + (t < .12 ? puff * .3 : 0) : 0);
      for (let s = 0; s <= steps; s++) { const t = s / steps, zz = z + h * t, i = ins(t), hw = w / 2 - i, hd = d / 2 - i; if (hw <= .01 || hd <= .01) continue; const rr = Math.min(r, hw, hd), slope = (ins(Math.min(1, t + .06)) - i) / (.06 * h), last = s === steps, inner = -.05 - Math.abs(ins(Math.min(1, t + .1)) - i) * 2;
        const [a, e, c, f] = bounds([at(cx - hw, cy - hd, zz), at(cx + hw, cy - hd, zz), at(cx - hw, cy + hd, zz), at(cx + hw, cy + hd, zz)]);
        for (let py = c; py <= f; py++) for (let px = a; px <= e; px++) { const [ux, uy] = under(px, py, zz), X = ux - cx, Y = uy - cy, qx = Math.abs(X) - hw + rr, qy = Math.abs(Y) - hd + rr; const dist = (qx > 0 && qy > 0 ? Math.sqrt(qx * qx + qy * qy) : Math.max(qx, qy)) - rr; if (dist > 0 || (!last && dist < inner)) continue;
          if (px < 0 || py < 0 || px >= W || py >= H || near(cx + X, cy + Y, zz) < b.dep[py * W + px] - 1e-4) continue;
          let nx, ny, nz = Math.max(0, slope); if (last && dist < -.035) { nx = ny = 0; nz = 1; } else if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = qx / l * Math.sign(X); ny = qy / l * Math.sign(Y); } else if (qx > qy) { nx = Math.sign(X); ny = 0; } else { nx = 0; ny = Math.sign(Y); }
          if (last && !nz) nz = 1; const l = Math.hypot(nx, ny, nz); put(px, py, cx + X, cy + Y, zz, nx / l, ny / l, nz / l, paint(m, X, Y, last && nz === 1 ? 't' : 's', t, nx, ny), glow); } }
      if (solid) b.occ.push([x + w * .12, y + d * .12, z, x + w * .88, y + d * .88, z + h]); },
    sprite(c, x, y, z, { flip = false, glow = 0, lift = 0 } = {}) { const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height).data, [sx, sy] = at(x, y, z), X = Math.round(sx - c.width / 2), Y = Math.round(sy - c.height + 2 - lift);
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const k = (j * c.width + (flip ? c.width - 1 - i : i)) * 4; if (im[k + 3] > 120) { const zz = z + (c.height - j) / Z; put(X + i, Y + j, x + .15, y + .15, zz, .45, .45, .77, [im[k], im[k + 1], im[k + 2]], glow); } } },
  });
  return b;
}

// Does anything stand between a point and a lamp? A box the line cannot even come near is passed over before any
// dividing, and the box that blocked the last pixel is tried first, because it usually blocks this one too.
const crosses = (q, x, y, z, dx, dy, dz) => {
  let a = .02, e = .97, t0, t1;
  if (dx > -1e-6 && dx < 1e-6) { if (x < q[0] || x > q[3]) return false; } else { t0 = (q[0] - x) / dx; t1 = (q[3] - x) / dx; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < e) e = t1; if (a > e) return false; }
  if (dy > -1e-6 && dy < 1e-6) { if (y < q[1] || y > q[4]) return false; } else { t0 = (q[1] - y) / dy; t1 = (q[4] - y) / dy; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < e) e = t1; if (a > e) return false; }
  if (dz > -1e-6 && dz < 1e-6) { if (z < q[2] || z > q[5]) return false; } else { t0 = (q[2] - z) / dz; t1 = (q[5] - z) / dz; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < e) e = t1; }
  return a <= e;
};
const blocked = (o, last, li, x, y, z, lx, ly, lz) => {
  const dx = lx - x, dy = ly - y, dz = lz - z;
  if (last[li] && crosses(last[li], x, y, z, dx, dy, dz)) return true;
  const ax = Math.min(x, lx), bx = Math.max(x, lx), ay = Math.min(y, ly), by = Math.max(y, ly), az = Math.min(z, lz), bz = Math.max(z, lz);
  for (let i = 0; i < o.length; i++) { const q = o[i]; if (q[0] > bx || q[3] < ax || q[1] > by || q[4] < ay || q[2] > bz || q[5] < az) continue; if (crosses(q, x, y, z, dx, dy, dz)) { last[li] = q; return true; } }
  return false;
};

const WARM = [1, .8, .56], COOL = [.78, .74, 1.08];
// Coloured light from every lamp over a cool evening shade, soft-edged shadows, dark corners and contact shadows,
// a thin dark line round each thing and a bright one along its top edge.
export function shade(b, img, { lights, sky, ambient = .4 }) {
  const { W, H, n } = b, out = img.data, lit = b.lit = new Float32Array(n * 3), low = b.occ.filter(q => q[2] < .2 && q[5] - q[2] > .05);
  // A shadow ray between a lamp and a point it reaches stays inside the lamp's reach, so only what is in reach can block it.
  const inReach = lights.map(q => b.occ.filter(o => o[0] < q.x + q.r + 1 && o[3] > q.x - q.r - 1 && o[1] < q.y + q.r + 1 && o[4] > q.y - q.r - 1 && o[2] < q.z + q.r + 1 && o[5] > q.z - q.r - 1));
  const last = [], around = [1, -1, W, -W];
  for (let i = 0; i < n; i++) {
    const j = i * 3; if (!b.id[i]) continue; if (b.glow[i]) { lit[j] = lit[j + 1] = lit[j + 2] = 1; continue; }
    const x = b.pos[j], y = b.pos[j + 1], z = b.pos[j + 2], nx = b.nor[j], ny = b.nor[j + 1], nz = b.nor[j + 2], px = i % W, py = (i / W) | 0, k = BAYER[(py & 3) * 4 + (px & 3)], k2 = BAYER[(px & 3) * 4 + (py & 3)];
    let a = ambient * (.74 + .34 * nz + .14 * ny - .02 * nx);
    if (x >= 0 && y >= 0 && z >= 0) { a *= 1 - (nx > .5 ? 0 : .3 * Math.exp(-x * 4.5)) - (ny > .5 ? 0 : .3 * Math.exp(-y * 4.5)) - (nz > .5 ? 0 : .26 * Math.exp(-z * 5)); }
    if (z < .04 && nz > .5) { let near = .3; for (const q of low) { const dx = Math.max(q[0] - x, 0, x - q[3]), dy = Math.max(q[1] - y, 0, y - q[4]); if (dx < near && dy < near) near = Math.min(near, Math.hypot(dx, dy)); } a *= .58 + 1.4 * near; }
    let r = a * COOL[0], g = a * COOL[1], e = a * COOL[2];
    // Out past the room nothing casts a shadow: it is dim there, and looking for one doubles the time to light a house.
    const past = b.around && (x > b.around || y > b.around || x < -.4 || y < -.4);
    for (let li = 0; li < lights.length; li++) {
      const q = lights[li];
      const dx = q.x - x, dy = q.y - y, dz = q.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > q.r * q.r) continue;
      const d = Math.sqrt(d2) || .001, c = (dx * nx + dy * ny + dz * nz) / d; if (c <= 0) continue;
      const reach = 1 - d / q.r; let f = q.i * (.2 + .8 * c) * reach * Math.sqrt(reach); if (f < .012) continue;
      if (q.shadow !== false && !past && blocked(inReach[li], last, li, x + nx * .02, y + ny * .02, z + nz * .02, q.x + k * .5, q.y + k2 * .5, q.z)) f *= .16;
      const t = q.c ?? WARM; r += f * t[0]; g += f * t[1]; e += f * t[2];
    }
    lit[j] = r; lit[j + 1] = g; lit[j + 2] = e;
  }
  const roll = v => (v < .8 ? v : .8 + (1 - Math.exp(-(v - .8) * 2)) * .32);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const i = py * W + px, k = i * 4, j = i * 3; if (!b.id[i]) { if (sky) { const c = sky(px, py); out[k] = c[0]; out[k + 1] = c[1]; out[k + 2] = c[2]; out[k + 3] = 255; } continue; }
    let r = b.col[j], g = b.col[j + 1], e = b.col[j + 2];
    // The rest of the house sits a little in the shade, so the eye stays in the room.
    if (b.around && !b.glow[i]) { const x = b.pos[j], y = b.pos[j + 1], d = Math.max(x - b.around, y - b.around, -x - .4, -y - .4); if (d > 0) { const f = 1 - Math.min(.3, .06 + d * .05); r *= f * 1.02; g *= f; e *= f; } }
    if (!b.glow[i]) { const q = BAYER[(py & 3) * 4 + (px & 3)] * .018; r *= roll(lit[j] + q); g *= roll(lit[j + 1] + q); e *= roll(lit[j + 2] + q); }
    const D = b.dep[i], I = b.id[i]; let line = 0; for (let a = 0; a < 4; a++) { const o = around[a]; const v = i + o; if (v < 0 || v >= n) continue; if (b.id[v] !== I && b.dep[v] < D - .05 && I > 1) line = Math.max(line, b.glow[i] ? .2 : .46); }
    if (line) { r = r * (1 - line) + 22 * line; g = g * (1 - line) + 12 * line; e = e * (1 - line) + 26 * line; }
    else if (!b.glow[i] && i + W < n && b.nor[j + 2] > .8 && b.id[i + W] === I && b.nor[(i + W) * 3 + 2] < .5) { r = r * 1.28 + 8; g = g * 1.24 + 6; e = e * 1.18 + 4; }
    out[k] = r; out[k + 1] = g; out[k + 2] = e; out[k + 3] = 255;
  }
  return img;
}

// Where each named thing ended up on the picture: { name: [x0, y0, x1, y1] }.
export function boxes(b) { const out = {}; for (let i = 0; i < b.n; i++) { const name = b.names[b.id[i]]; if (!name) continue; const x = i % b.W, y = (i / b.W) | 0, q = out[name] ??= [x, y, x, y]; if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x > q[2]) q[2] = x; if (y > q[3]) q[3] = y; } return out; }
