// The home on screen: draws one room, keeps it alive, slides to the next, and tells the page where everything is.
import { buffer, shade, boxes, mix, noise, rgb, A, Z, FRONT } from './draw.js';
import { skyOver } from './sky.js';
import { HOMES } from './homes.js';
import { ROOMS, LABELS, ROOM_NAMES, WALK } from './rooms.js';
import { around } from './around.js';
import { inRoom, person, tallness, ROOM_SCALE } from '../art/people.js';
import { remaster } from '../art/remaster.js';
import { drawUnder, drawOver, eventSpots } from './events.js';
import { drawAmbient } from './ambient.js';
import { drawCow } from './cousins.js';

const mod = (v, m) => ((v % m) + m) % m, SIDE = 7.9, UP = 3.42; // the room's side and height with its roof edge, in metres
// People and animals are drawn small, then brought to the room's detail with their edges smoothed.
const fineOf = new WeakMap(), fine = c => { if (c.fine) return c; let f = fineOf.get(c); if (!f) fineOf.set(c, f = remaster(c, false)); return f; };
const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ---- Sultan the dog and Mishti the tabby cat, drawn with rounded blobs and one dark edge.
function blobs(w, h, parts) { const c = cv(w, h), g = c.getContext('2d'), grid = Array(w * h); for (const [cx, cy, rx, ry, col, hi] of parts) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (x + .5 - cx) / rx, e = (y + .5 - cy) / ry; if (a * a + e * e <= 1) grid[y * w + x] = hi && a + e < -.55 ? hi : a + e > .85 ? '#' + rgb(col).map(v => Math.round(v * .8).toString(16).padStart(2, '0')).join('') : col; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = grid[y * w + x]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } else if (grid[y * w + x - 1] || grid[y * w + x + 1] || grid[(y - 1) * w + x] || grid[(y + 1) * w + x]) { g.fillStyle = '#4a2a20'; g.fillRect(x, y, 1, 1); } } return c; }
const Wt = '#fbeedb', K0 = '#251513', pet = new Map();
// The coats: body, its light side, and the ears.
const COATS = { tan: ['#d1935a', '#efc08c', '#a86a3a'], black: ['#3d3436', '#5d5054', '#2a2224'], cream: ['#efd9b0', '#fbeccd', '#c99a68'] };
// The other two dogs of the Raichand house, and where each one is in each room.
export const PUPS = [{ id: 'q-sheru', label: 'Sheru', coat: 'black', big: true, at: { living: [5.55, 2.05], kitchen: [4.9, 5.2], bedroom: [4.6, 5.3], pets: [5.9, 4.6] } }, { id: 'q-laddoo', label: 'Laddoo', coat: 'cream', big: false, at: { living: [6.55, 5.0], chai: [4.3, 5.0], kitchen: [6.6, 6.2], pets: [2.3, 5.3] } }];
export function moti(f, big, coat = 'tan') { const [T, L, E] = COATS[coat], key = `${f}${big}${coat}`; if (pet.has(key)) return pet.get(key); const w = f ? 1 : 0;
  const c = big ? blobs(34, 38, [[27 + w, 25 - w, 3, 6, T, L], [17, 27, 9, 9, T, L], [17, 28, 5, 7, Wt], [11.5, 34, 3, 2.6, Wt], [22.5, 34, 3, 2.6, Wt], [7, 9 + w, 3, 5.5, E], [27, 9 + w, 3, 5.5, E], [17, 12, 9.5, 8.5, T, L], [17, 16, 5.5, 4.4, Wt], [17, 20 + w * .5, 1.8, 2.6, '#e8667a'], [17, 14.2, 2, 1.5, K0], [13, 10.5, 1.4, 1.9, K0], [21, 10.5, 1.4, 1.9, K0], [17, 21.6, 6, 1.5, '#c4334a'], [17, 23.4, 1.5, 1.5, '#ffd04a']])
    : blobs(28, 24, [[23 + w, 8 - w, 2.2, 4.4, T, L], [15, 14, 8.5, 5, T, L], [15, 17, 6, 2.6, Wt], [9, 20, 1.7, 3, Wt], [13, 20.4, 1.6, 2.6, T], [18, 20.4, 1.6, 2.6, T], [21, 20, 1.7, 3, Wt], [9.5, 3.2, 1.7, 3, E], [7, 8, 5.4, 4.8, T, L], [3.6, 9.8, 2.8, 2.2, Wt], [1.8, 9, 1.1, 1, K0], [6, 7, 1, 1.3, K0], [10.5, 12, 2, 2.4, '#c4334a']]);
  pet.set(key, c); return c; }
function cat(f) { const key = 'cat' + f; if (pet.has(key)) return pet.get(key); const G = '#8a6a4c', S = '#5a412e', c = blobs(26, 20, [[21 + f, 9 - f, 1.7, 6, G], [14, 14.5, 7.5, 4, G, '#b08d69'], [11, 13, .9, 3.2, S], [14.5, 12.6, .9, 3.4, S], [18, 13, .9, 3.2, S], [5.5, 3.6, 1.5, 2.4, G], [10.5, 3.6, 1.5, 2.4, G], [8, 8, 5, 4.4, G, '#b08d69'], [8, 5.2, 1.6, .6, S], [8, 10, 2.6, 1.8, Wt], [6, 7.6, .9, f ? .5 : 1.2, '#c9d96a'], [10, 7.6, .9, f ? .5 : 1.2, '#c9d96a'], [8, 9.2, .8, .6, '#e8667a']]); pet.set(key, c); return c; }

function ident(u, v, t) { const x = u * 60, y = v * 34, k = Math.floor(t / 5) % 2; if (v < .17) return v > .15 ? '#ffd56a' : (mod(Math.floor(x + t * 9), 7) < 4 && v > .05 && v < .11) ? '#fff2cf' : '#a5263a'; if (k) { const cx = x - 30, cy = y - 18; return Math.hypot(cx, cy) < 7 ? '#ffcf5a' : mod(Math.atan2(cy, cx) + t * .25, .52) < .26 ? '#e8743b' : '#c8455a'; } const fy = y - 12 - Math.round(Math.sin(t * 5)) * .4, fx = x - 30; if (y < 11) return '#6a4a35'; if (Math.abs(fx) < 5 && fy > 0 && fy < 9) return '#cc3d34'; if (Math.hypot(fx, fy - 12) < 4.2) return fy > 13.5 ? '#33221f' : '#cd8f66'; if (Math.abs(fx - 8) < 2.4 && fy > -1 && fy < 5) return '#d9a02e'; return y > 25 && mod(x, 12) < 5 ? '#ffe2a0' : '#3f7d86'; }

// Which pixels of the half-size sky can never show: the room is solid for two sky pixels all round them, which is
// further than smoothing the sky up to full size reaches.
function behind(b, w, h) {
  const solid = new Uint8Array(w * h).fill(1), row = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < b.H; y++) for (let x = 0; x < b.W; x++, i++) if (!b.id[i]) solid[(y >> 1) * w + (x >> 1)] = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let q = 1; for (let k = Math.max(0, x - 2); q && k <= Math.min(w - 1, x + 2); k++) q = solid[y * w + k]; row[y * w + x] = q; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let q = 1; for (let k = Math.max(0, y - 2); q && k <= Math.min(h - 1, y + 2); k++) q = row[k * w + x]; out[y * w + x] = q; }
  return out;
}

// `framed` is for a small still picture whose box never moves: nothing outside the box is ever seen.
export function createHome(canvas, { still = false, framed = false, onSpots = () => {}, onPieces = () => {}, onRoom = () => {} } = {}) {
  const ctx = canvas.getContext('2d'); let view = 0, now = { room: 'living', home: 'modern', cast: [], tv: null }, W, H, S, b, K, base, cast = [], tvPix = [], slide = null, pan = 0, raf = 0, last = 0, dead = false, zoomed = false, fresh = true, resting = false, unpainted = true, screen = null, swingArt = new Map(), seen = new Map(), tvBox = null;
  // On a laptop the whole room is in view; on a phone it is wider than the screen and slides.
  const size = () => { const w = canvas.parentElement.clientWidth || innerWidth, h = canvas.parentElement.clientHeight || innerHeight, tall = h > w; S = (tall ? Math.max(w / 6.9, h / 16) : Math.min(w / (2 * SIDE + .6), (h - 16) / (SIDE + UP * Z / A + .75))) / A; W = tall ? Math.ceil((2 * SIDE + 1.6) * A) : Math.ceil(w / S) + 2 * Math.ceil(320 / S); view = Math.ceil(h / S); H = view + (tall ? Math.ceil(view * .24) : 0); canvas.width = W; canvas.height = H; Object.assign(canvas.style, { width: `${W * S}px`, height: `${H * S}px`, touchAction: 'pan-y', transformOrigin: '0 0' }); ctx.imageSmoothingEnabled = false; setPan(pan); return { tall, w, h }; };
  // Facing the wall, the home runs on past the room to the right, so the screen is filled edge to edge.
  const fit = () => { if (now.view !== 'front' || framed) return size(); const w = canvas.parentElement.clientWidth || innerWidth, h = canvas.parentElement.clientHeight || innerHeight, tall = h > w, left = -SIDE * FRONT.c, right = (SIDE + 3.2) * FRONT.a; S = tall ? Math.min(w / (5.2 * FRONT.a), h / (UP * Z + SIDE * FRONT.d + 40)) : Math.min(w / (left + right), (h - 16) / (UP * Z + SIDE * FRONT.d * .9)); W = Math.max(Math.ceil(w / S), tall ? Math.ceil(left + right) : 0) + (tall ? 0 : 2 * Math.ceil(120 / S)); view = Math.ceil(h / S); H = view; canvas.width = W; canvas.height = H; Object.assign(canvas.style, { width: `${W * S}px`, height: `${H * S}px`, touchAction: 'pan-y', transformOrigin: '0 0' }); ctx.imageSmoothingEnabled = false; setPan(pan); return { tall, w, h, front: true, mid: (right - left) / 2 }; };
  const limit = () => Math.max(0, (W * S - (canvas.parentElement.clientWidth || innerWidth)) / 2);
  function setPan(p) { const m = limit(); pan = Math.max(-m, Math.min(m, p)); if (!zoomed) canvas.style.transform = `translateX(${-m + pan}px)`; }

  let glints = [], happened = [], evLayer = null;
  let builtFor = '';
  // The room and its light, kept while the size, room, home and memories stay the same: new photos only repaint frames.
  let made = null;
  // The sky is the costliest thing to draw, so it is kept, and only the pixels still missing are worked out next time.
  const skies = new Map();
  function sky(place, city, sunset, view_) {
    const w = Math.ceil(W / 2), h = Math.ceil(H / 2), ground = framed ? b.oy / 2 + 34 : Math.max(30, (b.oy - 92) / 2), key = [W, H, ground, place, city, sunset].join();
    let kept = skies.get(key);
    if (!kept) { if (skies.size > 3) skies.clear(); const c = cv(w, h); skies.set(key, kept = { c, image: c.getContext('2d').createImageData(w, h), done: new Uint8Array(w * h), out: skyOver({ mid: W / 4, ground, place, city, sunset }) }); }
    const hidden = behind(b, w, h), data = kept.image.data;
    let x0 = 0, x1 = w, y1 = h;
    if (framed) { const m = limit(); x0 = Math.max(0, Math.floor(m / S / 2) - 4); x1 = Math.min(w, Math.ceil((m + view_.w) / S / 2) + 4); y1 = Math.min(h, Math.ceil(view_.h / S / 2) + 4); }
    for (let y = 0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * w + x; if (kept.done[i] || hidden[i]) continue; const c = kept.out(x, y), k = i * 4; data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255; kept.done[i] = 1; }
    kept.c.getContext('2d').putImageData(kept.image, 0, 0);
    return kept.c;
  }
  const box = () => `${canvas.parentElement.clientWidth}x${canvas.parentElement.clientHeight}`;
  // Lighting a whole screen of house is a lot of work, so the first one is done in three turns, and the page can answer
  // a tap in between. Any later change builds it in one go, which also drops an unfinished first one.
  let pending = null;
  const build = () => { pending = null; for (const _ of steps()); };
  function* steps() {
    builtFor = box(); unpainted = true; screen = null;
    const room_ = fit(), { tall, h: h_ } = room_, h = HOMES[now.home] ?? HOMES.modern; swingArt.clear(); if (framed) crop(ctx, room_);
    const oy = Math.round(UP * Z + (tall ? Math.max(48, h_ * .06) : 10) / S), key = [W, H, oy, now.room, now.home, now.view, JSON.stringify(now.moved?.[now.room] ?? 0), now.prank ?? ''].join(), again = made?.key === key && made.memories === now.memories;
    if (!again) { b = room_.front ? buffer(W, H, Math.round(W / 2 - room_.mid), oy, FRONT) : buffer(W, H, Math.round(W / 2), oy); if (!framed) b.around = SIDE; b.moved = now.moved?.[now.room]; K = ROOMS[now.room](b, h, SIDE, { prank: framed ? null : now.prank, memories: now.memories ?? [] }); if (!framed) around(b, K, h, now.room, SIDE); }
    yield;
    // On a phone, start between the sofa and you, so the family and the TV are both in view.
    if (fresh) { fresh = false; setPan(!tall ? 0 : b.front && now.room === 'living' ? (W / 2 - b.at((K.you.x + .6) / 2, 2.2, 0)[0]) * S : now.room === 'living' ? (W / 2 - b.at(3.6, 2.6, 0)[0]) * S * .4 : (W / 2 - b.at(K.you.x, K.you.y, 0)[0]) * S); }
    const dusk = now.room === 'chai' || now.room === 'pets';
    if (!again) { const lit = ctx.createImageData(W, H); shade(b, lit, { lights: K.lamps, ambient: { living: .44, archive: .36, kitchen: .5, chai: .56, pets: .66, bedroom: .42 }[now.room] }); made = { key, memories: now.memories, img: lit }; }
    yield;
    const img = new ImageData(new Uint8ClampedArray(made.img.data), W, H);
    // Real family photos, in the frames on the wall.
    [...(K.doors ?? []), ...K.frames, ...K.prints.map(p => ({ id: p.id, wall: 't', at: p.x, z: p.y, w: p.w, h: p.d }))].forEach((f, i) => { const pic = f.photo ? now.pics?.get(f.photo) : now.photos?.[(i - (K.doors?.length ?? 0) + 60) % (now.photos.length || 1)]; if (!pic) return; const src = pic.getContext('2d').getImageData(0, 0, pic.width, pic.height), ar = f.w / f.h, cw = Math.min(pic.width, pic.height * ar), ch = cw / ar; for (let k = 0; k < b.n; k++) { if (b.id[k] !== f.id) continue; const j = k * 3, u = (b.pos[j + (f.wall === 'x' ? 1 : 0)] - f.at), v = f.wall === 't' ? f.z + f.h - b.pos[j + 1] : (b.pos[j + 2] - f.z); if (u < .06 || v < .06 || u > f.w - .06 || v > f.h - .06) continue; if (f.photo) { const q = Math.abs(u / f.w * 2 - 1); if (v > f.h - .62 + .5 * Math.sqrt(Math.max(0, 1 - q * q))) continue; } const a = f.wall === 'x' ? 1 - u / f.w : u / f.w, q = (Math.floor((pic.height - ch) / 2 + (1 - v / f.h) * ch) * pic.width + Math.floor((pic.width - cw) / 2 + a * cw)) * 4, m = c => (b.glow[k] ? 1 : Math.min(1.1, b.lit[j + c] * .8 + .3)); img.data[k * 4] = src.data[q] * m(0); img.data[k * 4 + 1] = src.data[q + 1] * m(1); img.data[k * 4 + 2] = src.data[q + 2] * m(2); } });
    // The world outside is drawn at half the detail and softened, the way distance looks behind a small model.
    const far = sky(h.outside, now.city, dusk, room_);
    const near = cv(W, H); near.getContext('2d').putImageData(img, 0, 0);
    base = cv(W, H); const bg = base.getContext('2d'); if (framed) crop(bg, room_); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high'; bg.drawImage(far, 0, 0, far.width * 2, far.height * 2);
    bg.drawImage(near, 0, 0); glow = null;
    // A soft bloom round everything that gives light.
    const spark = cv(W, H), sg = spark.getContext('2d'), si = sg.createImageData(W, H); for (let i = 0; i < b.n; i++) if (b.id[i] && b.glow[i]) { const k = i * 4; for (let c = 0; c < 3; c++) si.data[k + c] = img.data[k + c]; si.data[k + 3] = 255; } sg.putImageData(si, 0, 0);
    bg.globalCompositeOperation = 'lighter'; for (const [q, a] of [[8, .2], [20, .22], [44, .2]]) { const s1 = cv(Math.ceil(W / q), Math.ceil(H / q)), g1 = s1.getContext('2d'); g1.imageSmoothingQuality = 'high'; g1.drawImage(spark, 0, 0, s1.width, s1.height); bg.globalAlpha = a; bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high'; bg.drawImage(s1, 0, 0, W, H); }
    for (const l of K.live) if (l.flame) { const [x, y] = b.at(...l.flame), r = bg.createRadialGradient(x, y, 0, x, y, 34); r.addColorStop(0, 'rgba(255,170,70,.42)'); r.addColorStop(1, 'rgba(255,140,40,0)'); bg.globalAlpha = 1; bg.fillStyle = r; bg.fillRect(x - 34, y - 34, 68, 68); }
    seen.clear();
    tvPix = []; if (K.tv) for (let i = 0; i < b.n; i++) if (b.id[i] === K.tv.id) tvPix.push([i % W, (i / W) | 0, (b.pos[i * 3] - K.tv.x) / K.tv.w, (b.pos[i * 3 + 2] - K.tv.z) / K.tv.h]); if (tvPix.length) { const xs = tvPix.map(p => p[0]), ys = tvPix.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); tvBox = [x, y, Math.max(...xs) - x + 1, Math.max(...ys) - y + 1]; }
    seat(); tell();
  }
  // Who sits where. It changes nothing in the picture underneath.
  const torn = () => now.room === 'living' && (now.events ?? []).some(e => e.kind === 'sofa');
  // Nobody sits on a torn sofa. They stand beside it, looking at the damage.
  const beside = (q, i) => (q.sofa ? { ...(i ? { x: 1.2, y: 5.0, dir: 'up' } : { x: 2.15, y: .65, dir: 'left' }) } : q);
  const seat = () => {
    // The dog who did it waits right by the sofa until somebody mends it.
    if (K.dog) { K.dogHome ??= K.dog; K.dog = torn() ? { ...K.dogHome, x: 2.0, y: 4.1 } : K.dogHome; }
    const seats = torn() ? K.seats.map(beside) : [...K.seats]; cast = now.cast.filter(p => p.room === now.room).map(p => p.you ? { ...p, ...(torn() ? { x: 4.5, y: 4.7, dir: 'up' } : K.you) } : seats.length ? { ...p, ...seats.shift() } : null).filter(Boolean); };
  // Someone whose phone has just come into this room walks to their place from the open side of it.
  const walks = new Map(), WALK_MS = 1600;
  const arriving = before => { for (const p of cast) if (p.here && !before.has(p.member) && !still) walks.set(p.member, performance.now()); };
  const stepping = p => { const at = walks.get(p.member), k = at === undefined ? 1 : (performance.now() - at) / WALK_MS; if (k >= 1) { walks.delete(p.member); return null; } return { x: p.x, y: p.y + (1 - k) * Math.max(0, 6.2 - p.y), z: 0, bob: Math.abs(Math.sin(k * 14)) * .07 }; };
  // Only the part inside the box is ever painted on a framed picture.
  const crop = (g, { w, h }) => { g.beginPath(); g.rect(Math.floor(limit() / S) - 2, 0, Math.ceil(w / S) + 4, Math.ceil(h / S) + 2); g.clip(); };
  const toCss = (x, y, w, h) => ({ x: x * S - limit() + pan, y: y * S, w: w * S, h: h * S });
  // Where each movable thing is on the screen, and how far one metre along the floor goes from there.
  const pieces = () => onPieces((K.pieces ?? []).map(p => { const [x, y] = b.at(...p.at), v = b.view; return { ...p, ...toCss(x, y, 0, 0), ex: [v.a * S, v.b * S], ey: [v.c * S, v.d * S] }; }));
  // Nobody sits like a statue: every so often each one does something for a couple of seconds, each on their own clock.
  const MOODS = ['wave', 'speak', 'laugh', 'think', 'clap'], hello = new Map();
  // A gesture's two drawings are made one at a time while nothing else is going on, and it is only played once both exist.
  const drawn = new Set(), wanted = [];
  const later = window.requestIdleCallback ?? (f => setTimeout(f, 60));
  const draw = () => { const [id, pose, f, dir] = wanted[0]; inRoom(id, dir, f, pose); if (wanted[1]?.[0] !== id || wanted[1][1] !== pose || wanted[1][3] !== dir) drawn.add(`${id}|${pose}|${dir}`); wanted.shift(); if (wanted.length) later(draw); };
  const ready = (id, pose, dir = 'down', frames = [0, 1]) => { if (drawn.has(`${id}|${pose}|${dir}`)) return true; if (!wanted.some(w => w[0] === id && w[1] === pose && w[3] === dir)) { const idle = !wanted.length; wanted.push(...frames.map(f => [id, pose, f, dir])); if (idle) later(draw); } return false; };
  const seedOf = p => (p.x * 7 + p.y * 13) % 11;
  const mood = (p, t) => { if (still || framed || p.pose && p.pose !== 'sit' && p.pose !== 'stand') return null; if ((hello.get(p.member) ?? 0) > performance.now()) return 'wave'; const seed = seedOf(p), every = 6.5 + seed % 4, at = t + seed * 1.7; return at % every < 2.6 && !(p.you && Math.floor(at / every) % 3) ? MOODS[(Math.floor(at / every) + Math.floor(seed)) % MOODS.length] : null; };
  // Those standing take a few steps to one side, stop there, and come back. The steps are counted, so each drawing is lit once.
  const STEPS = 6, PACE = .07;
  const stroll = (p, t) => { if (still || framed || p.you || p.z || p.pose && p.pose !== 'stand') return null; const seed = seedOf(p), every = 13 + seed % 6, u = (t + seed * 2.3) % every, way = seed % 2 < 1 ? 1 : -1;
    const at = u < 1.8 ? u / 1.8 : u < 4.5 ? 1 : u < 6.3 ? (6.3 - u) / 1.8 : 0; if (!at) return null; const moving = u < 1.8 || (u >= 4.5 && u < 6.3), d = Math.round(at * STEPS) * PACE * way;
    return { x: p.x + d, y: p.y - d, moving, dir: (u < 1.8) === (way > 0) ? 'right' : 'left', frame: Math.floor(t * 5) % 2 ? 3 : 1 }; };
  // What they are feeling, in a little bubble by the head. '#' is ink, 'r' red, 'y' gold.
  const BUBBLES = { wave: ['.y...y.', '..y.y..', 'yyyyyyy', '..y.y..', '.y...y.'], speak: ['.......', '.......', '#..#..#', '.......', '.......'], laugh: ['..##...', '..#.#..', '..#....', '###....', '###....'], think: ['.###...', '...#...', '..#....', '.......', '..#....'], clap: ['.rr.rr.', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'] };
  const bubble = (g, x, y, m) => { const [sx, sy] = [Math.round(x), Math.round(y)]; g.fillStyle = '#3b2418'; g.fillRect(sx - 1, sy + 1, 24, 16); g.fillRect(sx + 1, sy - 1, 20, 20); g.fillStyle = '#fff6e2'; g.fillRect(sx + 1, sy + 1, 20, 16); g.fillRect(sx + 2, sy + 18, 4, 3);
    BUBBLES[m].forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') { g.fillStyle = c === 'r' ? '#d9323c' : c === 'y' ? '#e8a11c' : '#3b2418'; g.fillRect(sx + 4 + i * 2, sy + 4 + j * 2, 2, 2); } })); };
  const pups = () => (now.dogs && !framed ? PUPS.filter(d => d.at[now.room]).map(d => ({ ...d, x: d.at[now.room][0], y: d.at[now.room][1] })) : []);
  function tell() { if (!b || zoomed || framed) return onSpots([]); pieces(); const found = Object.entries(boxes(b)).filter(([, q]) => q[2] - q[0] > 2), list = (glints = found.filter(([id]) => !id.startsWith('door-')).map(([, q]) => [Math.round(q[0] * .3 + q[2] * .7), Math.round(q[1] * .75 + q[3] * .25)]), found).map(([id, [x0, y0, x1, y1]]) => { const door = id.startsWith('door-'), m = now.memories?.find(q => q.id === id); return { id, kind: door ? 'door' : 'thing', label: door ? `Go to ${ROOM_NAMES[id.slice(5)]}` : m ? `${m.title}, ${m.year}` : LABELS[id] ?? (id.startsWith('m-new') ? 'Add a memory' : id), ...toCss(x0, y0, x1 - x0 + 1, y1 - y0 + 1) }; });
    for (const p of cast) { const [x, y] = b.at(p.x, p.y, p.z ?? 0); const tall = Math.round(tallness(p.id, p.pose) * 2 * ROOM_SCALE); list.push({ id: p.member ?? p.id, you: p.you, kind: 'person', here: p.here, label: p.label ?? p.name ?? p.id, ...toCss(x - 24, y - tall, 48, tall + 2) }); } if (K.dog && (K.dog.big || now.room === 'living')) { const [x, y] = b.at(K.dog.x, K.dog.y, 0); list.push({ id: 'moti', kind: 'thing', label: LABELS.moti, ...toCss(x - 30, y - (K.dog.big ? 72 : 44), 60, K.dog.big ? 76 : 48) }); }
    for (const d of pups()) { const [x, y] = b.at(d.x, d.y, 0); list.push({ id: d.id, kind: 'thing', label: d.label, ...toCss(x - 30, y - (d.big ? 72 : 44), 60, d.big ? 76 : 48) }); }
    for (const s of eventSpots(happened)) list.push({ ...s, ...toCss(s.x, s.y, s.w, s.h) });
    // The cat on the wall can be tapped too. She has a name, and a view on Sultan.
    if (K.cat) { const [x, y] = b.at(K.cat.x, K.cat.y, K.cat.z); list.push({ id: 'q-cat', kind: 'thing', label: 'Mishti the cat', ...toCss(x - 26, y - 34, 52, 40) }); }
    onSpots(list); }

  // A person in the room: hidden behind what stands in front, and lit by the same lamps.
  const blit = (g, small, x, y, z = 0, bias = .1) => {
    const key = `${x.toFixed(2)},${y},${z}`; let at = seen.get(small)?.[key];
    if (!at) {
      const c = fine(small), [sx, sy] = b.at(x, y, z), X = Math.round(sx - c.width / 2), Y = Math.round(sy - c.height + 4), d = b.near(x, y, z) + bias, im = c.getContext('2d').getImageData(0, 0, c.width, c.height), o = im.data, l = lightAt(x, y, z + .8);
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const k = (j * c.width + i) * 4, px = X + i, py = Y + j; if (!o[k + 3]) continue; if (px < 0 || py < 0 || px >= W || py >= H || b.dep[py * W + px] > d + (c.height - j) / Z * .5 + .02) { o[k + 3] = 0; continue; } const side = 1 - .16 * i / c.width; o[k] *= l[0] * side; o[k + 1] *= l[1] * side; o[k + 2] *= l[2] * side; }
      const t = cv(c.width, c.height); t.getContext('2d').putImageData(im, 0, 0); at = [t, X, Y]; if (!seen.has(small)) seen.set(small, {}); seen.get(small)[key] = at;
    }
    g.drawImage(...at);
  };
  const lightAt = (x, y, z) => { const a = K.outside || now.room === 'chai' ? .72 : .62, l = [a * .98, a * .95, a * 1.06]; for (const q of K.lamps) { const d = Math.hypot(q.x - x, q.y - y, q.z - z); if (d > q.r) continue; const f = q.i * .55 * (1 - d / q.r) ** 1.5, c = q.c ?? [1, .8, .56]; for (let i = 0; i < 3; i++) l[i] += f * c[i]; } return l.map(v => Math.min(1.12, v)); };
  const shadow = (g, x, y, w = 24) => { const [sx, sy] = b.at(x, y, 0), r = g.createRadialGradient(0, 0, 0, 0, 0, w); r.addColorStop(0, 'rgba(18,8,24,.55)'); r.addColorStop(.6, 'rgba(18,8,24,.3)'); r.addColorStop(1, 'rgba(18,8,24,0)'); g.save(); g.translate(Math.round(sx), Math.round(sy)); g.scale(1, .5); g.fillStyle = r; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); };
  function swing(g, { X, Y }, t) { const h = HOMES[now.home], n = still ? 0 : Math.round(Math.sin(t * 1.3) * 4); let a = swingArt.get(n); if (!a) { const [cx, cy] = b.at(X, Y + .85, .8).map(Math.round), x0 = cx - 130, y0 = cy - 130, w2 = 260, h2 = 260, c = buffer(w2, h2, b.ox - x0, b.oy - y0, b.view), x = X - .28 + n * .035; c.obj(); c.box(x, Y + .12, .42, .66, 1.5, .07, h.wood); c.obj(); c.soft(x + .04, Y + .16, .49, .58, 1.42, .1, { r: .08, puff: .04 }, (u, v) => mod(v, .24) < .05 ? '#fbf0d6' : h.cushions[1]); c.obj(); c.soft(x + .02, Y + .14, .56, .14, 1.46, .42, { r: .06, puff: .05 }, h.cushions[0]); for (const y of [Y + .16, Y + 1.56]) for (const e of [.05, .6]) { c.obj(); for (let i = 0; i < 40; i++) { const k = i / 40; c.soft(x + e + (X + .03 - x - e) * k, y, .5 + 1.43 * k, .035, .035, .04, {}, i % 2 ? '#f2cf6e' : '#a8762a', { solid: false }); } }
      c.occ = []; const im = new ImageData(w2, h2); shade(c, im, { lights: K.lamps, sky: () => [0, 0, 0], ambient: .5 }); for (let i = 0; i < c.n; i++) { const px = x0 + i % w2, py = y0 + ((i / w2) | 0); if (!c.id[i] || px < 0 || py < 0 || px >= W || py >= H || c.dep[i] < b.dep[py * W + px]) im.data[i * 4 + 3] = 0; } const t = cv(w2, h2); t.getContext('2d').putImageData(im, 0, 0); a = [t, x0, y0]; swingArt.set(n, a); } g.drawImage(...a); return n * .035; }

  // What you point at gets a warm edge.
  let hot = null, glow = null;
  function edge(id) {
    const ids = new Set(Object.entries(b.names).filter(([, n]) => n === id).map(([i]) => +i)); if (!ids.size) return null;
    const c = cv(W, H), im = new ImageData(W, H); for (let i = W; i < b.n - W; i++) if (ids.has(b.id[i]) && !(ids.has(b.id[i - 1]) && ids.has(b.id[i + 1]) && ids.has(b.id[i - W]) && ids.has(b.id[i + W]))) { im.data[i * 4] = 255; im.data[i * 4 + 1] = 226; im.data[i * 4 + 2] = 150; im.data[i * 4 + 3] = 255; }
    c.getContext('2d').putImageData(im, 0, 0); const o = cv(W, H), g = o.getContext('2d'); g.shadowColor = '#ffc45a'; g.shadowBlur = 14; g.drawImage(c, 0, 0); g.drawImage(c, 0, 0); return o;
  }
  function paint(g, t) {
    g.drawImage(base, 0, 0);
    if (tvPix.length) { const src = now.tv && now.tv.width ? now.tv.getContext('2d').getImageData(0, 0, now.tv.width, now.tv.height) : null, im = (screen ??= base.getContext('2d').getImageData(...tvBox)), o = im.data; for (const [x, y, u, v] of tvPix) { const k = ((y - tvBox[1]) * tvBox[2] + x - tvBox[0]) * 4; if (src) { const q = (Math.min(src.height - 1, Math.floor((1 - v) * src.height)) * src.width + Math.min(src.width - 1, Math.floor(u * src.width))) * 4; o[k] = src.data[q]; o[k + 1] = src.data[q + 1]; o[k + 2] = src.data[q + 2]; } else { const c = rgb(ident(u, v, still ? 6 : t)); o[k] = c[0]; o[k + 1] = c[1]; o[k + 2] = c[2]; } } g.putImageData(im, tvBox[0], tvBox[1]); }
    // What happened at home lies on the furniture, under whoever is sitting there.
    // Drawn once into a layer of its own, and only again when the room, its size or what happened changes.
    const evKey = `${made?.key}|${JSON.stringify(now.events ?? [])}`;
    if (evLayer?.key !== evKey) { const c = cv(W, H); evLayer = { key: evKey, c, drawn: drawUnder(c.getContext('2d'), { b, K, room: now.room, events: now.events, t: 0, still: true }) }; }
    if (evLayer.drawn.length) g.drawImage(evLayer.c, 0, 0);
    const drawn = evLayer.drawn;
    if (JSON.stringify(drawn.map(d => d[0])) !== JSON.stringify(happened.map(d => d[0]))) {
      // On a phone the sofa is off to one side, so the view slides to it when it has just been torn.
      const fresh = drawn.some(d => d[0] === 'sofa') && !happened.some(d => d[0] === 'sofa');
      happened = drawn; if (fresh && H > view && !framed) setPan((W / 2 - b.at(1.3, 2.4, .35)[0]) * S); tell(); }
    const sw = K.live.find(l => l.swing)?.swing, list = [];
    const felt = [];
    for (const p of cast) { const walk = p.here ? stepping(p) : null; if (p.swing && !walk) continue;
      const seated = (p.pose ?? 'stand') === 'sit', off = walk ? null : stroll(p, t), around = off && (!off.moving || ready(p.id, 'stand', off.dir, [1, 3])) ? off : null, going = around?.moving;
      let m = walk || going ? null : mood(p, t); if (m && !ready(p.id, seated ? `sit-${m}` : m)) m = null;
      const q = walk ?? around ?? p, dir = walk ? 'up' : going ? around.dir : m ? 'down' : p.dir ?? 'down', frame = going ? around.frame : m ? Math.floor(t * 4) % 2 : !still && !walk && Math.sin(t * .9 + p.x * 9) > .965 ? 2 : 0;
      const c = (framed ? person : inRoom)(p.id, dir, frame, walk || going ? 'stand' : m ? (seated ? `sit-${m}` : m) : p.pose ?? 'stand'), breath = still || framed || walk ? 0 : Math.sin(t * 2.1 + p.x * 5 + p.y) > .35 ? .035 : 0, hop = m === 'laugh' && !seated && frame ? .05 : 0;
      list.push({ k: b.near(q.x, q.y, q.z ?? p.z ?? 0), f: () => { const z = around ? p.z ?? 0 : q.z ?? 0; if (!z) shadow(g, q.x, q.y, 20); blit(g, c, q.x, q.y, z + (walk?.bob ?? 0) + breath + hop, z ? .5 : .1); } });
      if (m) felt.push(() => { const [x, y] = b.at(q.x, q.y, p.z ?? 0); bubble(g, x + 16, y - tallness(p.id, p.pose) * 2 * ROOM_SCALE - 8, m); }); }
    if (sw) { const p = cast.find(q => q.swing && !walks.has(q.member)); list.push({ k: b.near(sw.X, sw.Y + 1, 0), f: () => { const dx = swing(g, sw, t); if (p) blit(g, (framed ? person : inRoom)(p.id, 'down', 0, 'sit'), p.x + dx, p.y, p.z, 1.1); } }); }
    if (K.dog && (K.dog.big || now.room === 'living')) list.push({ k: b.near(K.dog.x, K.dog.y, 0), f: () => { shadow(g, K.dog.x, K.dog.y, 26); blit(g, moti(still ? 0 : Math.floor(t * 4) % 2, K.dog.big), K.dog.x, K.dog.y); } }); if (K.cat) list.push({ k: b.near(K.cat.x, K.cat.y, K.cat.z), f: () => blit(g, cat(!still && Math.sin(t) > .8 ? 1 : 0), K.cat.x, K.cat.y, K.cat.z, .3) });
    for (const d of pups()) list.push({ k: b.near(d.x, d.y, 0), f: () => { shadow(g, d.x, d.y, d.big ? 26 : 20); blit(g, moti(still ? 0 : Math.floor(t * 3 + d.x) % 2, d.big, d.coat), d.x, d.y); } });
    list.sort((a, c) => a.k - c.k).forEach(q => q.f());
    felt.forEach(f => f());
    for (const l of K.live) {
      if (l.flame) { const [x, y] = b.at(...l.flame).map(Math.round), q = still ? 0 : Math.round(Math.sin(t * 11 + x) * 1.4); g.fillStyle = '#ff8a24'; g.fillRect(x - 3, y - 5, 6, 6); g.fillRect(x - 2, y - 8 - q, 4, 4); g.fillStyle = '#ffd35c'; g.fillRect(x - 2, y - 5, 4, 5); g.fillStyle = '#fff6cc'; g.fillRect(x - 1, y - 4 - q, 2, 4); }
      if (l.steam && !still) { const [x, y] = b.at(...l.steam), many = l.big ? 9 : 5; for (let i = 0; i < many; i++) { const u = mod(t * .32 + i / many + x, 1), r = (l.big ? 5 : 2.4) * (.6 + u); g.fillStyle = `rgba(255,246,230,${(.3 * Math.sin(u * Math.PI)).toFixed(2)})`; g.beginPath(); g.arc(x + Math.sin(u * 5 + i) * (l.big ? 7 : 3), y - u * (l.big ? 50 : 26), r, 0, 7); g.fill(); } }
    }
    drawAmbient(g, { b, K, room: now.room, t, still, hot });
    drawOver(g, { b, K, room: now.room, events: now.events, t, still, W, H });
    if (now.prank === 'cow' && now.room === 'living' && !framed) drawCow(g, b, t, still);
    if (hot) { glow ??= { id: hot, art: edge(hot) }; if (glow.id !== hot) glow = { id: hot, art: edge(hot) }; if (glow.art) g.drawImage(glow.art, 0, 0); }
    // Now and then a small glint on something you can tap, a different one each time.
    if (!still && glints.length) { const n = Math.floor(t / 2.6), u = t / 2.6 - n, [x, y] = glints[Math.floor(noise(n, 7) * glints.length)], r = Math.sin(Math.min(1, u * 2.4) * Math.PI) * 9; if (r > .5) { g.fillStyle = '#fff3c4'; g.fillRect(x - Math.round(r), y, Math.round(r) * 2 + 1, 1); g.fillRect(x, y - Math.round(r), 1, Math.round(r) * 2 + 1); g.fillRect(x - 2, y - 2, 5, 5); } }
    // Dust in the lamplight indoors, fireflies outside.
    if (!still) for (let i = 0; i < 16; i++) { const o = K.outside, u = mod(t * (o ? .03 : .016) + noise(i, 2), 1), [x, y] = b.at(.6 + noise(i, 3) * 6.4, .6 + noise(i, 4) * 6.4, .4 + u * 2.1), a = Math.sin(u * Math.PI) * (o ? .5 + .5 * Math.sin(t * 3 + i * 2) : .4); g.fillStyle = `rgba(255,${o ? 232 : 214},${o ? 120 : 160},${Math.max(0, a).toFixed(2)})`; g.fillRect(Math.round(x + Math.sin(t * .6 + i) * 9), Math.round(y), 2, 2); }
    const me = cast.find(p => p.you); if (me) { const [x, y] = b.at(me.x, me.y, me.z ?? 0).map(Math.round), by = y - Math.round(tallness(me.id, me.pose) * 2 * ROOM_SCALE) - 18 + (still ? 0 : Math.round(Math.sin(t * 3) * 2)); g.fillStyle = '#3b2418'; for (let i = 0; i < 11; i++) g.fillRect(x - 10 + i, by - 2 + i, 21 - 2 * i, 1); g.fillStyle = '#ffc648'; for (let i = 0; i < 8; i++) g.fillRect(x - 7 + i, by + i, 15 - 2 * i, 1); }
  }
  // Ten frames a second is enough for steam and lamps. The loop stops altogether while there is nothing to draw: a still
  // house with nothing changed, or a house with something covering it. A browser asked for every frame stays busy even
  // if nothing is painted.
  let timer = 0;
  const wake = () => { clearTimeout(timer); timer = 0; if (!dead && !raf) raf = requestAnimationFrame(frame); };
  function frame(n) {
    raf = 0; if (dead) return;
    if (!base || pending) { if (still) build(); else { pending ??= steps(); if (!pending.next().done) { timer = setTimeout(wake, 0); return; } pending = null; } }
    if ((still || resting) && !unpainted && !slide) return;
    unpainted = false; const t = n / 1000; if (slide) { const k = Math.min(1, (n - slide.t0) / 520), e = 1 - (1 - k) ** 3, nw = slide.canvas ??= cv(W, H); const g = nw.getContext('2d', { willReadFrequently: true }); paint(g, t); ctx.drawImage(slide.old, Math.round(-W * e * slide.dir), 0); ctx.drawImage(nw, Math.round(W * (1 - e) * slide.dir), 0); if (k === 1) slide = null; } else paint(ctx, t);
    if (slide) wake(); else if (!still && !resting) timer = setTimeout(wake, 90);
  }

  let down = null; const start = e => { down = { x: e.clientX, pan }; }, move = e => { if (down && !zoomed && H > view) { setPan(down.pan + e.clientX - down.x); tell(); } }, end = () => { down = null; }; const host = canvas.parentElement; host.addEventListener('pointerdown', start); addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  // An observer reports once as soon as it starts, so a room is only built again when its box really changed.
  const ro = new ResizeObserver(() => { if (b && box() !== builtFor) { build(); wake(); } }); ro.observe(host); wake();
  return {
    set(patch) { const next = { ...now, ...patch }, moved = b && next.room !== now.room, redraw = !b || moved || next.home !== now.home || next.view !== now.view || JSON.stringify(next.moved) !== JSON.stringify(now.moved) || next.prank !== now.prank || next.memories !== now.memories || next.city !== now.city || next.photos !== now.photos, recast = !redraw && (JSON.stringify(next.cast) !== JSON.stringify(now.cast) || JSON.stringify(next.events) !== JSON.stringify(now.events)), rebuilt = redraw || recast;
      // Until the first picture is up there is nothing to repaint: note what is wanted, and start over if the house changed.
      if (!base && !still) { now = next; if (moved) fresh = true; if (redraw) pending = null; wake(); if (moved) onRoom(now.room); return; }
      if (moved && !still) { const old = cv(W, H); old.getContext('2d').drawImage(canvas, 0, 0); slide = { old, t0: performance.now(), dir: (WALK.indexOf(next.room) - WALK.indexOf(now.room) + WALK.length) % WALK.length <= WALK.length / 2 ? 1 : -1 }; } now = next; unpainted = true; if (moved) fresh = true; if (redraw) build(); else if (recast) { const before = new Set(cast.map(p => p.member)); seat(); arriving(before); tell(); } if (still && rebuilt) { paint(ctx, 0); unpainted = false; } else wake(); if (moved) onRoom(now.room); },
    rest(on) { resting = on; if (!on) { unpainted = true; wake(); } },
    // Slide a wide room so that a point now at `x` on the screen comes to the middle.
    greet(id) { if (!still) hello.set(id, performance.now() + 1800); },
    look(x) { if (b && !zoomed) { setPan(pan + (canvas.parentElement.clientWidth || innerWidth) / 2 - x); tell(); } },
    hover(id) { hot = id; if (still && base) paint(ctx, 0); },
    // Into the television, until it is all there is; the page then shows the picture itself.
    zoom(on) { if (on && !tvPix.length) return Promise.resolve(); zoomed = on; const m = limit(); if (on) { const xs = tvPix.map(p => p[0]), ys = tvPix.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2 * S, cy = (Math.min(...ys) + Math.max(...ys)) / 2 * S, w = host.clientWidth, h = host.clientHeight, k = Math.min(9, w / (tvBox[2] * S) * 1.1); canvas.style.transition = still ? 'none' : 'transform .8s cubic-bezier(.6,0,.3,1)'; canvas.style.transform = `translate(${w / 2 - cx * k}px, ${h / 2 - cy * k}px) scale(${k})`; } else canvas.style.transform = `translateX(${-m + pan}px)`; tell(); return new Promise(r => setTimeout(() => { if (!on) canvas.style.transition = 'none'; r(); }, still ? 0 : 820)); },
    destroy() { dead = true; clearTimeout(timer); cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener('pointerdown', start); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); },
  };
}
