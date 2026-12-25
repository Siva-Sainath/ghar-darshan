// A tiny pixel-art room drawer. Shapes write colour, place and facing for every pixel; light is worked out after, in a few flat steps.
export const A = 24, B = 12, Z = 29; // one metre on screen
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
const rgbCache = new Map();
export const rgb = c => { if (Array.isArray(c)) return c; let v = rgbCache.get(c); if (!v) { const n = parseInt(c.slice(1), 16); rgbCache.set(c, v = [n >> 16, n >> 8 & 255, n & 255]); } return v; };
export const mix = (a, b, k) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
export const noise = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

export function buffer(W, H, ox, oy) {
  const n = W * H, b = { W, H, ox, oy, n, col: new Float32Array(n * 3), pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), dep: new Float32Array(n).fill(-1e9), id: new Uint16Array(n), glow: new Float32Array(n), occ: [], next: 1, names: {} };
  const at = (x, y, z) => [ox + (x - y) * A, oy + (x + y) * B - z * Z];
  const near = (x, y, z) => (x + y) * .612 + z * .5;
  let id = 1;
  const put = (px, py, x, y, z, nx, ny, nz, c, glow = 0) => {
    if (px < 0 || py < 0 || px >= W || py >= H || !c) return; const i = py * W + px, d = near(x, y, z); if (d < b.dep[i] - 1e-4) return;
    c = rgb(c); b.dep[i] = d; b.id[i] = id; b.glow[i] = glow; const j = i * 3; b.col.set(c, j); b.pos[j] = x; b.pos[j + 1] = y; b.pos[j + 2] = z; b.nor[j] = nx; b.nor[j + 1] = ny; b.nor[j + 2] = nz;
  };
  const paint = (m, u, v, f) => typeof m === 'function' ? m(u, v, f) : m;
  const bounds = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.max(0, Math.floor(Math.min(...xs))), Math.min(W - 1, Math.ceil(Math.max(...xs))), Math.max(0, Math.floor(Math.min(...ys))), Math.min(H - 1, Math.ceil(Math.max(...ys)))]; };
  Object.assign(b, {
    at, near, obj(name) { id = ++b.next; if (name) b.names[id] = name; return id; },
    top(x0, y0, w, d, z, m, glow) { const [a, e, c, f] = bounds([at(x0, y0, z), at(x0 + w, y0, z), at(x0, y0 + d, z), at(x0 + w, y0 + d, z)]);
      for (let py = c; py <= f; py++) for (let px = a; px <= e; px++) { const p = (px + .5 - ox) / A, q = (py + .5 - oy + z * Z) / B, x = (p + q) / 2, y = (q - p) / 2; if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + d) put(px, py, x, y, z, 0, 0, 1, paint(m, x - x0, y - y0, 't'), glow); } },
    // A flat face looking along +x (its own left-right is y).
    sideX(x, y0, d, z0, h, m, glow) { const [a, e, c, f] = bounds([at(x, y0, z0), at(x, y0 + d, z0), at(x, y0, z0 + h), at(x, y0 + d, z0 + h)]);
      for (let px = a; px <= e; px++) { const y = x - (px + .5 - ox) / A; if (y < y0 || y >= y0 + d) continue; for (let py = c; py <= f; py++) { const z = (oy + (x + y) * B - py - .5) / Z; if (z >= z0 && z < z0 + h) put(px, py, x, y, z, 1, 0, 0, paint(m, y - y0, z - z0, 'x'), glow); } } },
    sideY(y, x0, w, z0, h, m, glow) { const [a, e, c, f] = bounds([at(x0, y, z0), at(x0 + w, y, z0), at(x0, y, z0 + h), at(x0 + w, y, z0 + h)]);
      for (let px = a; px <= e; px++) { const x = y + (px + .5 - ox) / A; if (x < x0 || x >= x0 + w) continue; for (let py = c; py <= f; py++) { const z = (oy + (x + y) * B - py - .5) / Z; if (z >= z0 && z < z0 + h) put(px, py, x, y, z, 0, 1, 0, paint(m, x - x0, z - z0, 'y'), glow); } } },
    box(x, y, z, w, d, h, m, { solid = true, glow } = {}) { b.top(x, y, w, d, z + h, m, glow); b.sideX(x + w, y, d, z, h, m, glow); b.sideY(y + d, x, w, z, h, m, glow); if (solid) b.occ.push([x, y, z, x + w, y + d, z + h]); },
    // Anything soft or round: thin slices of a rounded footprint. `inset(t)` shapes it from bottom (0) to top (1).
    soft(x, y, z, w, d, h, { r = Math.min(w, d) / 2, inset, puff = 0 } = {}, m, { solid = true, glow } = {}) {
      const cx = x + w / 2, cy = y + d / 2, steps = Math.max(1, Math.round(h * Z)); const ins = inset ?? (t => puff ? puff * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .55) / .45) ** 2))) + (t < .12 ? puff * .3 : 0) : 0);
      for (let s = 0; s <= steps; s++) { const t = s / steps, zz = z + h * t, i = ins(t), hw = w / 2 - i, hd = d / 2 - i; if (hw <= .01 || hd <= .01) continue; const rr = Math.min(r, hw, hd), slope = (ins(Math.min(1, t + .06)) - i) / (.06 * h), last = s === steps;
        const [a, e, c, f] = bounds([at(cx - hw, cy - hd, zz), at(cx + hw, cy - hd, zz), at(cx - hw, cy + hd, zz), at(cx + hw, cy + hd, zz)]);
        for (let py = c; py <= f; py++) for (let px = a; px <= e; px++) { const p = (px + .5 - ox) / A, q = (py + .5 - oy + zz * Z) / B, X = (p + q) / 2 - cx, Y = (q - p) / 2 - cy, qx = Math.abs(X) - hw + rr, qy = Math.abs(Y) - hd + rr; const dist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr; if (dist > 0) continue;
          let nx, ny, nz = Math.max(0, slope); if (last && dist < -.035) { nx = ny = 0; nz = 1; } else if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = qx / l * Math.sign(X); ny = qy / l * Math.sign(Y); } else if (qx > qy) { nx = Math.sign(X); ny = 0; } else { nx = 0; ny = Math.sign(Y); }
          if (last && !nz) nz = 1; const l = Math.hypot(nx, ny, nz); put(px, py, cx + X, cy + Y, zz, nx / l, ny / l, nz / l, paint(m, X, Y, last && nz === 1 ? 't' : 's', t, nx, ny), glow); } }
      if (solid) b.occ.push([x + w * .12, y + d * .12, z, x + w * .88, y + d * .88, z + h]); },
    sprite(c, x, y, z, { flip = false, glow = 0, lift = 0 } = {}) { const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height).data, [sx, sy] = at(x, y, z), X = Math.round(sx - c.width / 2), Y = Math.round(sy - c.height + 2 - lift);
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const k = (j * c.width + (flip ? c.width - 1 - i : i)) * 4; if (im[k + 3] > 120) { const zz = z + (c.height - j) / Z; put(X + i, Y + j, x + .15, y + .15, zz, .45, .45, .77, [im[k], im[k + 1], im[k + 2]], glow); } } },
  });
  return b;
}

const blocked = (o, x, y, z, lx, ly, lz) => { const dx = lx - x, dy = ly - y, dz = lz - z; for (const q of o) { let a = .02, e = .97; for (let k = 0; k < 3; k++) { const s = k === 0 ? x : k === 1 ? y : z, d = k === 0 ? dx : k === 1 ? dy : dz, lo = q[k], hi = q[k + 3]; if (Math.abs(d) < 1e-6) { if (s < lo || s > hi) { a = 2; break; } continue; } let t0 = (lo - s) / d, t1 = (hi - s) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); e = Math.min(e, t1); if (a > e) break; } if (a <= e) return true; } return false; };

// Light in flat steps, with a little hand-placed dither where two steps meet; then a dark line round each thing.
export function shade(b, img, { lights, sky, warm = [1.05, .99, .9], cool = [.88, .82, .95], ambient = .6, steps = 7 }) {
  const { W, H, n } = b, out = img.data, lum = new Float32Array(n);
  for (let i = 0; i < n; i++) { if (!b.id[i] || b.glow[i]) { lum[i] = 1; continue; } const j = i * 3, x = b.pos[j], y = b.pos[j + 1], z = b.pos[j + 2], nx = b.nor[j], ny = b.nor[j + 1], nz = b.nor[j + 2]; let l = ambient * (.72 + .36 * nz + .12 * ny - .04 * nx);
    for (const q of lights) { const dx = q.x - x, dy = q.y - y, dz = q.z - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d; if (d > q.r || c <= 0) continue; const f = q.i * (.25 + .75 * c) * (1 - d / q.r) ** 1.4; if (f < .02) continue; l += (q.shadow !== false && blocked(b.occ, x + nx * .02, y + ny * .02, z + nz * .02, q.x, q.y, q.z)) ? f * .3 : f; }
    lum[i] = l; }
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const i = py * W + px, k = i * 4, j = i * 3; if (!b.id[i]) { const c = sky(px, py); out[k] = c[0]; out[k + 1] = c[1]; out[k + 2] = c[2]; out[k + 3] = 255; continue; }
    let r = b.col[j], g = b.col[j + 1], e = b.col[j + 2]; if (!b.glow[i]) { const q = Math.max(1, Math.min(steps, Math.round(lum[i] * steps + BAYER[(py & 3) * 4 + (px & 3)] * .3))) / steps, t = Math.min(1, Math.max(0, (q - .3) / .75)); r *= q * (cool[0] + (warm[0] - cool[0]) * t); g *= q * (cool[1] + (warm[1] - cool[1]) * t); e *= q * (cool[2] + (warm[2] - cool[2]) * t); }
    const D = b.dep[i], I = b.id[i]; let line = 0; for (const o of [1, -1, W, -W]) { const v = i + o; if (v < 0 || v >= n) continue; if (b.id[v] !== I && b.dep[v] < D - .05 && I > 1) line = Math.max(line, b.glow[i] ? .3 : .58); }
    if (line) { r = r * (1 - line) + 38 * line; g = g * (1 - line) + 20 * line; e = e * (1 - line) + 34 * line; }
    out[k] = r; out[k + 1] = g; out[k + 2] = e; out[k + 3] = 255; }
  b.lum = lum; return img;
}

// Where each named thing ended up on the picture: { name: [x0, y0, x1, y1] }.
export function boxes(b) { const out = {}; for (let i = 0; i < b.n; i++) { const name = b.names[b.id[i]]; if (!name) continue; const x = i % b.W, y = (i / b.W) | 0, q = out[name] ??= [x, y, x, y]; if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x > q[2]) q[2] = x; if (y > q[3]) q[3] = y; } return out; }
