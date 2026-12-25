// The home on screen: draws one room, keeps it alive, slides to the next, and tells the page where everything is.
import { buffer, shade, boxes, mix, noise, rgb, Z } from './draw.js';
import { HOMES } from './homes.js';
import { ROOMS, LABELS, ROOM_NAMES } from './rooms.js';
import { person } from '../art/people.js';
import archive from '../data/archive.json';

const mod = (v, m) => ((v % m) + m) % m, WIDE = 372, TALL = 232;
function skyline(W, H, day) {
  const up = day ? [[0, '#5a4f8a'], [.3, '#c4617a'], [.55, '#f5a267'], [.8, '#ffd294']] : [[0, '#26284f'], [.3, '#5b3f72'], [.55, '#c4617a'], [.8, '#f5a267']];
  return (px, py) => { const k = py / H; let c = up[3][1]; for (let i = 0; i < 3; i++) if (k < up[i + 1][0]) { c = mix(up[i][1], up[i + 1][1], Math.floor((k - up[i][0]) / (up[i + 1][0] - up[i][0]) * 5 + noise(px, py) * .5) / 5); break; }
    if (k < .3 && noise(px * 3.1, py * 1.7) > .996) c = '#fff2cc';
    for (const [w, hgt, col, seed] of [[34, .55, '#6a4470', 3], [26, .42, '#493260', 11], [42, .3, '#2f2349', 23]]) { const n = Math.floor(px / w), top = H * .06 + H * (1 - hgt) * .42 * noise(n, seed) + (1 - hgt) * H * .16, x = px - n * w, tank = noise(n, seed + 1) > .5 && x > w * .3 && x < w * .3 + 8 && py > top - 7;
      if (py > top || tank) { c = col; if (py > top + 4 && x > 2 && mod(x, 6) > 2 && mod(py - top, 8) > 3 && x < w - 3) { const q = noise(n * 31 + Math.floor(x / 6), Math.floor((py - top) / 8) + seed); c = q > .55 ? (q > .85 ? '#ffe3a0' : '#f0a95a') : mix(col, '#1c1534', .35); } } }
    return rgb(c); };
}
const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ---- Moti and the cat, drawn with rounded blobs and one dark edge.
function blobs(w, h, parts) { const c = cv(w, h), g = c.getContext('2d'), grid = Array(w * h); for (const [cx, cy, rx, ry, col, hi] of parts) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + .5 - cx) / rx, e = (y + .5 - cy) / ry; if (a * a + e * e <= 1) grid[y * w + x] = hi && a + e < -.55 ? hi : a + e > .85 ? '#' + rgb(col).map(v => Math.round(v * .8).toString(16).padStart(2, '0')).join('') : col; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = grid[y * w + x]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } else if (grid[y * w + x - 1] || grid[y * w + x + 1] || grid[(y - 1) * w + x] || grid[(y + 1) * w + x]) { g.fillStyle = '#4a2a20'; g.fillRect(x, y, 1, 1); } } return c; }
const T = '#d1935a', L = '#efc08c', Wt = '#fbeedb', K0 = '#251513', pet = new Map();
function moti(f, big) { const key = `${f}${big}`; if (pet.has(key)) return pet.get(key); const w = f ? 1 : 0;
  const c = big ? blobs(34, 38, [[27 + w, 25 - w, 3, 6, T, L], [17, 27, 9, 9, T, L], [17, 28, 5, 7, Wt], [11.5, 34, 3, 2.6, Wt], [22.5, 34, 3, 2.6, Wt], [7, 9 + w, 3, 5.5, '#a86a3a'], [27, 9 + w, 3, 5.5, '#a86a3a'], [17, 12, 9.5, 8.5, T, L], [17, 16, 5.5, 4.4, Wt], [17, 20 + w * .5, 1.8, 2.6, '#e8667a'], [17, 14.2, 2, 1.5, K0], [13, 10.5, 1.4, 1.9, K0], [21, 10.5, 1.4, 1.9, K0], [17, 21.6, 6, 1.5, '#c4334a'], [17, 23.4, 1.5, 1.5, '#ffd04a']])
    : blobs(28, 24, [[23 + w, 8 - w, 2.2, 4.4, T, L], [15, 14, 8.5, 5, T, L], [15, 17, 6, 2.6, Wt], [9, 20, 1.7, 3, Wt], [13, 20.4, 1.6, 2.6, T], [18, 20.4, 1.6, 2.6, T], [21, 20, 1.7, 3, Wt], [9.5, 3.2, 1.7, 3, '#a86a3a'], [7, 8, 5.4, 4.8, T, L], [3.6, 9.8, 2.8, 2.2, Wt], [1.8, 9, 1.1, 1, K0], [6, 7, 1, 1.3, K0], [10.5, 12, 2, 2.4, '#c4334a']]);
  pet.set(key, c); return c; }
function cat(f) { const key = 'cat' + f; if (pet.has(key)) return pet.get(key); const G = '#8b8794', c = blobs(26, 20, [[21 + f, 9 - f, 1.7, 6, G], [14, 14.5, 7.5, 4, G, '#aaa6b2'], [5.5, 3.6, 1.5, 2.4, G], [10.5, 3.6, 1.5, 2.4, G], [8, 8, 5, 4.4, G, '#aaa6b2'], [8, 10, 2.6, 1.8, Wt], [6, 7.6, .9, f ? .5 : 1.2, '#ffd04a'], [10, 7.6, .9, f ? .5 : 1.2, '#ffd04a'], [8, 9.2, .8, .6, '#e8667a']]); pet.set(key, c); return c; }

function ident(u, v, t) { const x = u * 60, y = v * 34, k = Math.floor(t / 5) % 2; if (v < .17) return v > .15 ? '#ffd56a' : (mod(Math.floor(x + t * 9), 7) < 4 && v > .05 && v < .11) ? '#fff2cf' : '#a5263a'; if (k) { const cx = x - 30, cy = y - 18; return Math.hypot(cx, cy) < 7 ? '#ffcf5a' : mod(Math.atan2(cy, cx) + t * .25, .52) < .26 ? '#e8743b' : '#c8455a'; } const fy = y - 12 - Math.round(Math.sin(t * 5)) * .4, fx = x - 30; if (y < 11) return '#6a4a35'; if (Math.abs(fx) < 5 && fy > 0 && fy < 9) return '#cc3d34'; if (Math.hypot(fx, fy - 12) < 4.2) return fy > 13.5 ? '#33221f' : '#cd8f66'; if (Math.abs(fx - 8) < 2.4 && fy > -1 && fy < 5) return '#d9a02e'; return y > 25 && mod(x, 12) < 5 ? '#ffe2a0' : '#3f7d86'; }

export function createHome(canvas, { still = false, onSpots = () => {}, onRoom = () => {} } = {}) {
  const ctx = canvas.getContext('2d'); let now = { room: 'living', home: 'modern', cast: [], tv: null }, W, H, S, b, K, base, cast = [], tvPix = [], slide = null, pan = 0, raf = 0, last = 0, dead = false, zoomed = false, fresh = true, swingArt = new Map();
  const size = () => { const w = canvas.parentElement.clientWidth || innerWidth, h = canvas.parentElement.clientHeight || innerHeight, tall = h > w; S = Math.max(1, Math.round(tall ? w / 138 : Math.max(w / WIDE, h / TALL))); W = Math.max(tall ? WIDE : 0, Math.ceil(w / S)); H = Math.ceil(h / S); canvas.width = W; canvas.height = H; Object.assign(canvas.style, { width: `${W * S}px`, height: `${H * S}px`, imageRendering: 'pixelated', touchAction: 'pan-y', transformOrigin: '0 0' }); ctx.imageSmoothingEnabled = false; setPan(pan); return { tall, w, h }; };
  const limit = () => Math.max(0, (W * S - (canvas.parentElement.clientWidth || innerWidth)) / 2);
  function setPan(p) { const m = limit(); pan = Math.max(-m, Math.min(m, p)); if (!zoomed) canvas.style.transform = `translateX(${-m + pan}px)`; }

  function build() {
    const { tall } = size(), h = HOMES[now.home] ?? HOMES.modern, R = tall ? 17 : 11; swingArt.clear();
    b = buffer(W, H, Math.round(W / 2), Math.round(H * (tall ? .4 : .385))); K = ROOMS[now.room](b, h, R, { memories: archive.memories, waiting: now.waiting });
    // On a phone, start with you in the middle of the view.
    if (fresh) { fresh = false; setPan((W / 2 - b.at(K.you.x, K.you.y, 0)[0]) * S); }
    const img = ctx.createImageData(W, H); shade(b, img, { lights: K.lamps, sky: skyline(W, H, now.room === 'chai' || now.room === 'pets'), ambient: K.outside ? .64 : .6 }); base = cv(W, H); base.getContext('2d').putImageData(img, 0, 0);
    tvPix = []; if (K.tv) for (let i = 0; i < b.n; i++) if (b.id[i] === K.tv.id) tvPix.push([i % W, (i / W) | 0, (b.pos[i * 3] - K.tv.x) / K.tv.w, (b.pos[i * 3 + 2] - K.tv.z) / K.tv.h]);
    const seats = [...K.seats]; cast = now.cast.filter(p => p.room === now.room).map(p => p.you ? { ...p, ...K.you } : seats.length ? { ...p, ...seats.shift() } : null).filter(Boolean); tell();
  }
  const toCss = (x, y, w, h) => ({ x: x * S - limit() + pan, y: y * S, w: w * S, h: h * S });
  function tell() { if (!b || zoomed) return onSpots([]); const list = Object.entries(boxes(b)).filter(([, q]) => q[2] - q[0] > 2).map(([id, [x0, y0, x1, y1]]) => { const door = id.startsWith('door-'), m = archive.memories.find(q => q.id === id); return { id, kind: door ? 'door' : 'thing', label: door ? `Go to ${ROOM_NAMES[id.slice(5)]}` : m ? `${m.title}, ${m.year}` : LABELS[id] ?? id, ...toCss(x0, y0, x1 - x0 + 1, y1 - y0 + 1) }; });
    for (const p of cast) { const [x, y] = b.at(p.x, p.y, p.z ?? 0); list.push({ id: p.id, kind: 'person', label: p.label ?? p.name ?? p.id, ...toCss(x - 14, y - 47, 28, 48) }); } if (K.dog && (K.dog.big || now.room === 'living')) { const [x, y] = b.at(K.dog.x, K.dog.y, 0); list.push({ id: 'moti', kind: 'thing', label: LABELS.moti, ...toCss(x - 15, y - (K.dog.big ? 36 : 22), 30, K.dog.big ? 38 : 24) }); } onSpots(list); }

  const blit = (g, c, x, y, z = 0, bias = .1) => { const [sx, sy] = b.at(x, y, z), X = Math.round(sx - c.width / 2), Y = Math.round(sy - c.height + 2), d = b.near(x, y, z) + bias, im = c.getContext('2d').getImageData(0, 0, c.width, c.height), o = im.data, q0 = K.outside || now.room === 'chai' ? .94 : 1; for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const k = (j * c.width + i) * 4, px = X + i, py = Y + j; if (!o[k + 3]) continue; if (px < 0 || py < 0 || px >= W || py >= H || b.dep[py * W + px] > d + (c.height - j) / Z * .5 + .02) { o[k + 3] = 0; continue; } o[k] *= q0; o[k + 1] *= q0 * .97; o[k + 2] *= q0 * .95; } const t = cv(c.width, c.height); t.getContext('2d').putImageData(im, 0, 0); g.drawImage(t, X, Y); };
  const shadow = (g, x, y, w = 11) => { const [sx, sy] = b.at(x, y, 0); g.fillStyle = 'rgba(40,16,34,.3)'; for (let j = -3; j <= 3; j++) { const q = Math.round(w * Math.sqrt(1 - (j / 3.6) ** 2)); g.fillRect(Math.round(sx) - q, Math.round(sy) + j, q * 2, 1); } };
  function swing(g, { X, Y }, t) { const h = HOMES[now.home], n = still ? 0 : Math.round(Math.sin(t * 1.3) * 4); let a = swingArt.get(n); if (!a) { const c = buffer(W, H, b.ox, b.oy), x = X - .28 + n * .035; c.obj(); c.box(x, Y + .12, .42, .66, 1.5, .07, h.wood); c.obj(); c.soft(x + .04, Y + .16, .49, .58, 1.42, .1, { r: .08, puff: .04 }, (u, v) => mod(v, .24) < .05 ? '#fbf0d6' : h.cushions[1]); c.obj(); c.soft(x + .02, Y + .14, .56, .14, 1.46, .42, { r: .06, puff: .05 }, h.cushions[0]); for (const y of [Y + .16, Y + 1.56]) for (const e of [.05, .6]) { c.obj(); for (let i = 0; i < 40; i++) { const k = i / 40; c.soft(x + e + (X + .03 - x - e) * k, y, .5 + 1.43 * k, .035, .035, .04, {}, i % 2 ? '#f2cf6e' : '#a8762a', { solid: false }); } }
      c.occ = []; const im = new ImageData(W, H); shade(c, im, { lights: K.lamps.filter(l => l.shadow !== false), sky: () => [0, 0, 0] }); for (let i = 0; i < c.n; i++) if (!c.id[i] || c.dep[i] < b.dep[i]) im.data[i * 4 + 3] = 0; a = cv(W, H); a.getContext('2d').putImageData(im, 0, 0); swingArt.set(n, a); } g.drawImage(a, 0, 0); return n * .035; }

  function paint(g, t) {
    g.drawImage(base, 0, 0);
    if (tvPix.length) { const src = now.tv && now.tv.width ? now.tv.getContext('2d').getImageData(0, 0, now.tv.width, now.tv.height) : null, im = g.getImageData(0, 0, W, H), o = im.data; for (const [x, y, u, v] of tvPix) { const k = (y * W + x) * 4; if (src) { const q = (Math.min(src.height - 1, Math.floor((1 - v) * src.height)) * src.width + Math.min(src.width - 1, Math.floor(u * src.width))) * 4; o[k] = src.data[q]; o[k + 1] = src.data[q + 1]; o[k + 2] = src.data[q + 2]; } else { const c = rgb(ident(u, v, still ? 6 : t)); o[k] = c[0]; o[k + 1] = c[1]; o[k + 2] = c[2]; } } g.putImageData(im, 0, 0); }
    const sw = K.live.find(l => l.swing)?.swing, list = [];
    for (const p of cast) { if (p.swing) continue; const c = person(p.id, p.dir ?? 'down', !still && Math.sin(t * .9 + p.x * 9) > .965 ? 2 : 0, p.pose ?? 'stand'); list.push({ k: b.near(p.x, p.y, p.z ?? 0), f: () => { if (!p.z) shadow(g, p.x, p.y); blit(g, c, p.x, p.y, p.z ?? 0, p.z ? .5 : .1); } }); }
    if (sw) { const p = cast.find(q => q.swing); list.push({ k: b.near(sw.X, sw.Y + 1, 0), f: () => { const dx = swing(g, sw, t); if (p) blit(g, person(p.id, 'down', 0, 'sit'), p.x + dx, p.y, p.z, 1.1); } }); }
    if (K.dog && (K.dog.big || now.room === 'living')) list.push({ k: b.near(K.dog.x, K.dog.y, 0), f: () => { shadow(g, K.dog.x, K.dog.y, 10); blit(g, moti(still ? 0 : Math.floor(t * 4) % 2, K.dog.big), K.dog.x, K.dog.y); } }); if (K.cat) list.push({ k: b.near(K.cat.x, K.cat.y, K.cat.z), f: () => blit(g, cat(!still && Math.sin(t) > .8 ? 1 : 0), K.cat.x, K.cat.y, K.cat.z, .3) });
    list.sort((a, c) => a.k - c.k).forEach(q => q.f());
    for (const l of K.live) { if (l.flame) { const [x, y] = b.at(...l.flame), q = !still && Math.sin(t * 11 + x) > 0 ? 1 : 0; g.fillStyle = 'rgba(255,190,80,.16)'; g.fillRect(x - 4, y - 5, 8, 7); g.fillStyle = '#ff9a2e'; g.fillRect(Math.round(x) - 1, Math.round(y) - 2, 2, 3); g.fillStyle = '#fff0a8'; g.fillRect(Math.round(x) - q, Math.round(y) - 3 - q, 1, 3); }
      if (l.steam && !still) { const [x, y] = b.at(...l.steam); for (let i = 0; i < (l.big ? 7 : 4); i++) { const u = mod(t * .45 + i / (l.big ? 7 : 4) + x, 1); g.fillStyle = `rgba(255,248,232,${(.55 * Math.sin(u * Math.PI)).toFixed(2)})`; g.fillRect(Math.round(x + Math.sin(u * 6 + i) * (l.big ? 4 : 1.6)), Math.round(y - u * (l.big ? 22 : 12)), l.big ? 2 : 1, 2); } } }
    const me = cast.find(p => p.you); if (me) { const [x, y] = b.at(me.x, me.y, me.z ?? 0), by = Math.round(y) - 54 + (still ? 0 : Math.round(Math.sin(t * 3))); g.fillStyle = '#3b2418'; for (let i = 0; i < 6; i++) g.fillRect(Math.round(x) - 5 + i, by - 1 + i, 11 - 2 * i, 1); g.fillStyle = '#ffc648'; for (let i = 0; i < 4; i++) g.fillRect(Math.round(x) - 3 + i, by + i, 7 - 2 * i, 1); }
  }
  function frame(n) { if (dead) return; raf = requestAnimationFrame(frame); if (n - last < (slide ? 16 : 70) || document.hidden) return; last = n; const t = n / 1000; if (slide) { const k = Math.min(1, (n - slide.t0) / 520), e = 1 - (1 - k) ** 3, nw = slide.canvas ??= cv(W, H); const g = nw.getContext('2d', { willReadFrequently: true }); paint(g, t); ctx.drawImage(slide.old, Math.round(-W * e * slide.dir), 0); ctx.drawImage(nw, Math.round(W * (1 - e) * slide.dir), 0); if (k === 1) slide = null; return; } paint(ctx, t); }

  let down = null; const start = e => { down = { x: e.clientX, pan }; }, move = e => { if (down && !zoomed) { setPan(down.pan + e.clientX - down.x); tell(); } }, end = () => { down = null; }; const host = canvas.parentElement; host.addEventListener('pointerdown', start); addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  const ro = new ResizeObserver(() => { if (b) build(); }); ro.observe(host); raf = requestAnimationFrame(function first(n) { if (dead) return; if (!b) build(); frame(n); });
  const ORDER = Object.keys(ROOMS);
  return {
    set(patch) { const next = { ...now, ...patch }, moved = b && next.room !== now.room, rebuilt = !b || moved || next.home !== now.home || next.waiting !== now.waiting || JSON.stringify(next.cast) !== JSON.stringify(now.cast); if (moved && !still) { const old = cv(W, H); old.getContext('2d').drawImage(canvas, 0, 0); slide = { old, t0: performance.now(), dir: ORDER.indexOf(next.room) > ORDER.indexOf(now.room) ? 1 : -1 }; } now = next; if (moved) fresh = true; if (rebuilt) build(); if (still && rebuilt) paint(ctx, 0); if (moved) onRoom(now.room); },
    // Into the television, until it is all there is; the page then shows the picture itself.
    zoom(on) { if (on && !tvPix.length) return Promise.resolve(); zoomed = on; const m = limit(); if (on) { const xs = tvPix.map(p => p[0]), ys = tvPix.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2 * S, cy = (Math.min(...ys) + Math.max(...ys)) / 2 * S, k = 6, w = host.clientWidth, h = host.clientHeight; canvas.style.transition = still ? 'none' : 'transform .8s cubic-bezier(.6,0,.3,1)'; canvas.style.transform = `translate(${w / 2 - cx * k}px, ${h / 2 - cy * k}px) scale(${k})`; } else canvas.style.transform = `translateX(${-m + pan}px)`; tell(); return new Promise(r => setTimeout(() => { if (!on) canvas.style.transition = 'none'; r(); }, still ? 0 : 820)); },
    destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener('pointerdown', start); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); },
  };
}
