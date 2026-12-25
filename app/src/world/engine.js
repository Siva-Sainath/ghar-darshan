// Owns the house canvas: clock, camera, people and the small things that keep it alive. No React here.
import { T, W, H, tileAt, roomAt, thingAt, FURNITURE, WALL_ITEMS, PEOPLE_SPOTS, SPOTS, START, isSolid } from './map.js';
import { findPath } from './path.js';
import { createPaint } from './paint.js';
import { make, canvas } from '../art/draw.js';
import { floor, cap, capV, face, lowWall } from '../art/tiles.js';
import { prop } from '../art/props.js';
import { person } from '../art/people.js';
import { iconUrl } from '../art/icons.js';
import { C } from '../art/palette.js';

// Extra ground round the house so wide and tall screens never show an edge.
const MX = 22, MT = 12, MB = 18;
const GW = (W + MX * 2) * T, GH = (H + MT + MB) * T;
const STATUS_WORD = { chai: 'free', ladle: 'cooking', book: 'busy', watch: 'watching TV', moon: 'resting' };
// Art rectangles the camera can frame: [x, y, w, h].
const FRAMES = {
  home: [16, 14, 464, 278],
  kitchen: [16, 14, 144, 140],
  living: [146, 14, 204, 140],
  study: [336, 14, 144, 140],
  court: [40, 160, 420, 130],
};
const ANIMATED_WALL = new Set(['window']);

const spritePos = f => {
  const s = prop(f.name), w = (f.w ?? 1) * T, h = (f.h ?? 1) * T;
  return { s, x: f.x * T + Math.round((w - s.width) / 2) + (f.dx ?? 0), y: f.flat ? f.y * T + Math.round((h - s.height) / 2) : (f.y + h / T) * T - s.height + 1 + (f.dy ?? 0) };
};

function ground() {
  return make(GW, GH, b => {
    b.g.translate(MX * T, MT * T);
    for (let y = -MT; y < H + MB; y++) for (let x = -MX; x < W + MX; x++) {
      const t = tileAt(x, y);
      if (y >= 20 && y <= 21) { b.r(x * T, y * T, T, T, '#8d7f72'); if (y === 20) b.r(x * T + 2, y * T + 15, 8, 2, 'lime2'); else b.r(x * T + ((x % 3) + 3) * 4 % 12, y * T + 6, 2, 1, '#7a6d62'); continue; }
      const c = t.kind === 'cap' ? cap() : t.kind === 'capV' ? capV() : t.kind === 'face' ? face(t.room, t.upper) : t.kind === 'low' ? lowWall() : floor(t.kind, x + 40, y + 40);
      b.img(c, x * T, y * T);
    }
    // Soft shadow where floor meets a wall.
    b.g.fillStyle = 'rgba(59,36,24,.22)';
    const wall = (x, y) => ['face', 'cap', 'capV'].includes(tileAt(x, y).kind);
    for (let y = 1; y < 17; y++) for (let x = 2; x < 29; x++) {
      if (!['floorK', 'floorL', 'floorS', 'court'].includes(tileAt(x, y).kind)) continue;
      if (wall(x, y - 1)) b.g.fillRect(x * T, y * T, T, 3);
      if (wall(x - 1, y)) b.g.fillRect(x * T, y * T, 3, T);
    }
    for (const f of FURNITURE) if (f.flat) { const p = spritePos(f); b.img(p.s, p.x, p.y); }
    for (const [name, x, y] of WALL_ITEMS) if (!ANIMATED_WALL.has(name)) b.img(prop(name), x, y);
    garden(b);
  });
}

// Neighbourhood round the house: neem trees, flowering bushes, the family scooter and a waiting auto.
function garden(b) {
  const at = (name, x, y) => { const s = prop(name); b.g.fillStyle = 'rgba(59,36,24,.2)'; b.g.beginPath(); b.g.ellipse(x + s.width / 2, y + s.height - 2, s.width * .36, 4, 0, 0, 7); b.g.fill(); b.img(s, x, y); };
  const trees = [[-44, -8], [-92, 60], [-50, 130], [-110, 190], [-46, 236], [486, -14], [540, 64], [492, 140], [556, 188], [488, 236], [40, -62], [190, -70], [330, -58], [450, -66], [-170, 20], [-200, 150], [-150, 260], [620, 10], [640, 160], [600, 270], [-260, 80], [-290, 220], [700, 90], [720, 230], [-20, -140], [260, -150], [520, -130], [120, -150], [400, -140]];
  for (const [x, y] of trees) at('tree', x, y);
  for (const [x, y] of [[-12, 90], [-18, 190], [484, 100], [486, 196], [-74, 20], [520, 30], [20, -6], [100, -8], [240, -6], [380, -8], [-76, 260], [530, 270], [60, 290], [96, 300], [360, 292], [430, 298], [-130, 110], [580, 130]]) at('bush', x, y);
  at('scooter', 150, 288);
  at('auto', 296, 288);
  at('potMarigold', 204, 276); at('potHibiscus', 278, 274);
  for (const [x, y] of [[-120, 372], [40, 380], [200, 388], [420, 376], [560, 384], [-240, 380], [680, 378]]) at('tree', x, y);
  for (const [x, y] of [[0, 360], [130, 362], [330, 358], [480, 362]]) at('bush', x, y);
}

export function createEngine(host, { onTap = () => {}, onArrive = () => {}, reduced = false, intro = true } = {}) {
  const view = canvas(1, 1), g = view.getContext('2d');
  view.className = 'house-canvas';
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The family home: kitchen, living room, study and courtyard. Use the buttons below to move around.');
  const labels = document.createElement('div');
  labels.className = 'house-labels';
  labels.setAttribute('aria-hidden', 'true');
  host.append(view, labels);
  const base = ground();

  let dpr = 1, cssW = 1, cssH = 1, raf = 0, last = 0, clock = 0, dead = false;
  const inset = { top: 0, right: 0, bottom: 0 };
  let mode = 'home', viewer = 'rahul', mood = null, tvOn = false, news = false, phoneLit = 0, lit = [], decor = [], ghost = null, selected = null;
  let loud = 0, gust = 0, paint = null, shift = { tx: 0, ty: 0 };
  const cam = { x: 248, y: 150, s: 0 };
  const people = new Map();

  for (const id of Object.keys(PEOPLE_SPOTS)) {
    const spot = PEOPLE_SPOTS[id], tag = document.createElement('span');
    tag.className = 'tag';
    labels.append(tag);
    people.set(id, { id, x: spot.x, y: spot.y, dir: spot.dir, path: [], walked: 0, blink: 1 + Math.random() * 4, spot, goal: null, wait: 3 + Math.random() * 3, leg: 0, status: null, at: null, tag });
  }

  // Marigold petals and neem leaves that drift across the courtyard. Never more than 24.
  const petals = Array.from({ length: 24 }, (_, i) => ({ x: 30 + (i * 97) % 430, y: 168 + (i * 53) % 110, v: 3 + (i % 5), ph: i * 1.7, leaf: i % 3 === 0 }));

  const nameTag = p => {
    const name = p.id[0].toUpperCase() + p.id.slice(1);
    const html = p.id === viewer ? `<b>You</b> ${name}` : p.status ? `<img src="${iconUrl(p.status)}" alt=""><b>${name}</b> ${STATUS_WORD[p.status]}` : `<b>${name}</b>`;
    if (p.html !== html) { p.tag.innerHTML = p.html = html; p.tag.classList.toggle('you', p.id === viewer); }
  };

  function order(p, spot, instant) {
    const target = { x: Math.round(spot.x), y: Math.round(spot.y) };
    const from = { x: Math.round(p.x), y: Math.round(p.y) };
    p.goal = spot; p.at = null;
    if (instant || reduced) {
      const end = findPath(from, target, isSolid).at(-1) ?? from;
      p.x = end.x; p.y = end.y; p.path = [];
      return land(p);
    }
    // A walk already under way turns from wherever the person is.
    p.path = findPath(from, target, isSolid);
    if (Math.abs(p.x - from.x) + Math.abs(p.y - from.y) > .01) p.path.unshift(from);
    if (!p.path.length) land(p);
  }
  function land(p) {
    const spot = p.goal;
    p.path = [];
    if (spot?.dir) p.dir = spot.dir;
    p.at = spot?.room ?? null;
    p.goal = null;
    if (p.id === viewer && spot) queueMicrotask(() => !dead && onArrive(spot));
  }

  function step(dt) {
    clock += dt;
    gust = Math.max(0, gust - dt * .8);
    phoneLit = Math.max(0, phoneLit - dt);
    for (const p of people.values()) {
      if (p.path.length) {
        let left = 4 * dt * (p.id === viewer ? 1.15 : .6);
        while (left > 0 && p.path.length) {
          const next = p.path[0], dx = next.x - p.x, dy = next.y - p.y, d = Math.abs(dx) + Math.abs(dy);
          if (d <= .001) { p.path.shift(); continue; }
          p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
          const move = Math.min(left, d);
          p.x += Math.sign(dx) * Math.min(Math.abs(dx), move);
          p.y += Math.sign(dy) * Math.min(Math.abs(dy), move);
          p.walked += move; left -= move;
          if (d - move <= .001) { p.x = next.x; p.y = next.y; p.path.shift(); }
        }
        if (!p.path.length) land(p);
      } else if (p.spot.stroll && p.id !== viewer && !reduced) {
        p.wait -= dt;
        if (p.wait < 0) { p.wait = 4 + Math.random() * 4; p.leg = (p.leg + 1) % p.spot.stroll.length; const [x, y] = p.spot.stroll[p.leg]; order(p, { x, y, dir: 'down' }); }
      }
      p.blink -= dt;
      if (p.blink < -.14) p.blink = 2.5 + Math.random() * 3.5;
    }
    if (!reduced) for (const q of petals) {
      const lift = loud * 26 + gust * 14;
      q.x += dt * (q.v + gust * 30 + loud * 20);
      q.y += dt * (q.v * .5 - lift) + Math.sin(clock * 1.4 + q.ph) * dt * 5;
      if (q.x > 462 || q.y > 280 || q.y < 130) { q.x = q.x > 462 ? 34 : q.x; q.y = 168 + ((q.ph * 37) % 60); }
    }
  }

  // ---------------- drawing ----------------
  const R = (c, x, y, w, h) => { g.fillStyle = C[c] ?? c; g.fillRect(x, y, w, h); };

  function drawPerson(p) {
    const walking = p.path.length > 0, me = p.id === viewer;
    let pose = 'stand', frame = 0;
    const spot = p.spot, home = !walking && Math.round(p.x) === spot.x && Math.round(p.y) === spot.y && !me;
    if (walking) frame = Math.floor(p.walked * 3) % 4;
    else if (me && mood === 'listening') pose = 'listen';
    else if (me && mood === 'thinking') pose = 'think';
    else if (me && mood === 'speaking') { pose = 'speak'; frame = reduced ? 0 : Math.floor(clock * 5) % 2; }
    else if (me && p.at === 'court') { pose = 'wave'; frame = reduced ? 0 : Math.floor(clock * 2.5) % 2; }
    else if (home && spot.pose) pose = spot.pose;
    if (!walking && pose === 'stand' && p.blink < 0 && p.dir !== 'up') pose = 'blink';
    const posed = me && !walking && ['listen', 'think', 'speak', 'wave'].includes(pose);
    // To show a gesture the person turns to face you.
    const dir = posed ? 'down' : home ? spot.dir : p.dir;
    const img = person(p.id, dir, frame, pose);
    let x = Math.round(p.x * T);
    const y = Math.round(p.y * T) - img.height + T - 1;
    const stirring = !walking && pose !== 'listen' && pose !== 'think' && ((home && spot.holds === 'ladle') || (me && p.at === 'kitchen' && !mood));
    if (stirring && !reduced) x += [0, 1, 0, -1][Math.floor(clock * 3) % 4];
    R('rgba(59,36,24,.28)', x + 3, y + img.height - 3, 10, 2);
    R('rgba(59,36,24,.28)', x + 4, y + img.height - 1, 8, 1);
    // Breathing moves head and shoulders one pixel; the feet stay put.
    const breath = !walking && !reduced && (clock + p.x) % 2.4 > 1.5 ? 1 : 0;
    g.drawImage(img, 0, 17, img.width, 8, x, y + 17, img.width, 8);
    g.drawImage(img, 0, 0, img.width, 17, x, y + breath, img.width, 17);
    if (stirring) { R('ink', x + 12, y + 12, 4, 3); R('steelLight', x + 13, y + 13, 2, 1); R('steelDark', x + 14, y + 8, 1, 5); }
    if (home && spot.holds === 'chai') { R('ink', x + 6, y + 17 + breath, 5, 6); R('steelLight', x + 7, y + 18 + breath, 3, 4); R('#c78f4a', x + 7, y + 19 + breath, 3, 2); }
    if (home && spot.holds === 'book') { R('ink', x + 2, y + 16 + breath, 12, 7); R('lime', x + 3, y + 17 + breath, 10, 5); R('indigo', x + 8, y + 17 + breath, 1, 5); R('steelDark', x + 4, y + 18 + breath, 3, 1); R('steelDark', x + 10, y + 19 + breath, 2, 1); }
    if (home && spot.holds === 'phone') { R('ink', x + 9, y + 16 + breath, 5, 7); R('indigoLight', x + 10, y + 17 + breath, 3, 5); }
    if (selected === p.id) { R('ink', x + 4, y - 6, 9, 3); R('marigoldLight', x + 5, y - 5, 7, 1); R('ink', x + 6, y - 3, 5, 2); R('marigoldLight', x + 7, y - 3, 3, 1); R('marigoldLight', x + 8, y - 2, 1, 1); }
    if (me && !walking && mood === 'thinking') {
      R('ink', x + 11, y - 2, 12, 7); R('lime', x + 12, y - 1, 10, 5);
      for (let i = 0; i < 3; i++) R(Math.floor(clock * 4) % 3 === i ? 'ink' : 'lime3', x + 13 + i * 3, y + 1, 2, 2);
    }
    p.screen = [x + 8, y + (p.spot.pose === 'sit' && home ? 3 : 0)];
  }

  // A cream ceiling fan: three long blades, seen from below, with its soft shadow on the floor.
  function drawFan() {
    const cx = 198, cy = 106, a0 = reduced ? .52 : (clock / 3) * Math.PI * 2;
    g.globalAlpha = .9;
    const blades = (dx, dy, paintBlade) => { for (let i = 0; i < 3; i++) { const a = a0 + (i * Math.PI * 2) / 3; for (let r = 6; r <= 23; r++) paintBlade(Math.round(cx + dx + Math.cos(a) * r), Math.round(cy + dy + Math.sin(a) * r * .68), r); } };
    for (const [rx, a] of [[20, .05], [13, .05]]) { g.fillStyle = `rgba(59,36,24,${a})`; g.beginPath(); g.ellipse(cx + 4, cy + 30, rx, rx * .4, 0, 0, 7); g.fill(); }
    blades(0, 0, (x, y, r) => R('ink', x - (r > 21 ? 1 : 2), y - 2, r > 21 ? 3 : 5, r > 21 ? 4 : 5));
    blades(0, 0, (x, y, r) => { if (r > 21) return; R('lime2', x - 1, y - 1, 3, 3); R('lime', x - 1, y - 1, 2, 1); });
    R('ink', cx - 1, cy - 9, 3, 6); R('lime3', cx, cy - 9, 1, 6);
    R('ink', cx - 6, cy - 4, 13, 9); R('lime', cx - 5, cy - 3, 11, 7); R('lime3', cx - 5, cy + 2, 11, 2); R('brass', cx - 2, cy + 1, 5, 2);
    g.globalAlpha = 1;
  }

  function flame(x, y, i, boost = 0) {
    const f = reduced ? 0 : Math.floor(clock / .6 + i * 1.7) % 2, big = Math.round(boost * 5);
    g.fillStyle = `rgba(255,200,70,${.26 + boost * .3})`;
    g.fillRect(x - 3 - big, y - 5 - big, 8 + big * 2, 9 + big * 2);
    R('marigold', x, y - 3 - f - big, 2, 4 + f + big); R('flame', x, y - 1 - (big >> 1), 2, 2 + (big >> 1)); R('#fff6cf', x, y, 1, 1);
  }

  function drawItem(f, p) {
    const sway = reduced ? 0 : Math.round(Math.sin(clock * 1.2 + f.x));
    if (f.name === 'tulsi') {
      // Leaves stir; the stand does not.
      g.drawImage(p.s, 0, 0, p.s.width, 16, p.x + sway, p.y, p.s.width, 16);
      g.drawImage(p.s, 0, 16, p.s.width, p.s.height - 16, p.x, p.y + 16, p.s.width, p.s.height - 16);
      flame(p.x + 11, p.y + 25, 3);
      return;
    }
    if (f.name === 'jhoola') {
      // Frame first, then the seat and its chains a pixel to one side and back.
      g.drawImage(p.s, 0, 0, 7, p.s.height, p.x, p.y, 7, p.s.height);
      g.drawImage(p.s, 45, 0, p.s.width - 45, p.s.height, p.x + 45, p.y, p.s.width - 45, p.s.height);
      g.drawImage(p.s, 7, 0, 38, 11, p.x + 7, p.y, 38, 11);
      g.drawImage(p.s, 7, 11, 38, p.s.height - 11, p.x + 7 + sway, p.y + 11, 38, p.s.height - 11);
      return;
    }
    g.drawImage(p.s, p.x, p.y);
    if (f.name === 'diyaLedge') for (let i = 0; i < lit.length && i < 8; i++) flame(p.x + 3 + i * 6 + 1, p.y + 5, i, loud);
    if (f.name === 'lamp') { flame(p.x + 5, p.y + 9, 1, loud); flame(p.x + 11, p.y + 9, 4, loud); }
    if (f.name === 'diwan') g.drawImage(prop('newspaper'), p.x + 29, p.y + 17);
    if (f.name === 'counter') {
      for (let i = 0; i < 4; i++) R(i % 2 ? '#6fb8ff' : '#2f6fd0', p.x + 38 + i * 2, p.y + 12 - ((Math.floor(clock * 6) + i) % 2 && !reduced ? 1 : 0), 1, 2);
      if (!reduced) for (let i = 0; i < 3; i++) { const t = (clock * .5 + i / 3) % 1; g.fillStyle = `rgba(255,255,255,${.8 * (1 - t)})`; g.fillRect(p.x + 40 + Math.round(Math.sin(t * 6 + i) * 2), p.y + 1 - Math.round(t * 16), 2 + (t > .4), 2 + (t > .4)); }
    }
    if (f.name === 'phoneTable' && phoneLit > 0) {
      R('lime', p.x + 7, p.y + 3, 6, 9); R('neem', p.x + 8, p.y + 5, 4, 1); R('neem', p.x + 8, p.y + 8, 3, 1);
      g.fillStyle = 'rgba(247,212,112,.35)'; g.fillRect(p.x + 2, p.y - 3, 16, 18);
    }
    if (f.name === 'tv' && (tvOn || news)) {
      const x = p.x + 10, y = p.y + 15;
      if (tvOn) {
        R('#233e8f', x - 1, y - 1, 27, 13); R('#2f55b8', x + 1, y, 23, 11);
        for (let i = 0; i < 9; i++) R(i % 2 ? 'neem' : 'marigold', x + i * 3, y - 1, 2, 2);
        R('lime', x + 2, y + 7, 21, 3); R('terracotta', x + 3, y + 8, 12, 1);
        const bob = reduced ? 0 : Math.floor(clock * 4) % 3;
        for (let i = 0; i < 5; i++) R('marigoldLight', x + 7 + i * 3, y + 4 - ((i + bob) % 3), 2, 2 + ((i + bob) % 3));
      } else {
        // Something new: the set glows and shows a small marigold.
        const pulse = reduced ? 1 : .6 + .4 * Math.sin(clock * 2);
        g.fillStyle = `rgba(247,212,112,${.55 * pulse})`; g.fillRect(x - 1, y - 1, 27, 13);
        R('marigold', x + 10, y + 3, 5, 5); R('marigoldLight', x + 11, y + 4, 3, 3); R('terracotta', x + 12, y + 5, 1, 1);
      }
      // Light from the screen on the cabinet below, not a box on the floor.
      R('rgba(150,190,255,.25)', x, p.y + 30, 25, 2);
    }
  }

  function drawWindows() {
    const s = prop('window');
    for (const [name, x, y] of WALL_ITEMS) {
      if (name !== 'window') continue;
      g.drawImage(s, x, y);
      const sway = reduced ? 0 : Math.round(Math.sin(clock * .9 + x) * .9);
      // Curtain tails lift in the evening air.
      if (sway) { g.drawImage(s, 2, 13, 5, 9, x + 2 + sway, y + 13, 5, 9); g.drawImage(s, 23, 13, 5, 9, x + 23 + sway, y + 13, 5, 9); }
    }
  }

  // Everything that stands on the floor, drawn in the order of its lowest edge.
  function scene() {
    g.drawImage(base, -MX * T, -MT * T);
    drawWindows();
    const list = [];
    for (const f of FURNITURE) if (!f.flat) { const p = spritePos(f); list.push({ z: (f.y + (f.h ?? 1)) * T - (f.name === 'jhoola' ? 6 : 0), draw: () => drawItem(f, p) }); }
    for (const x of [13, 17]) list.push({ z: 18 * T, draw: () => { g.drawImage(prop('gatePost'), x * T, 18 * T - 29); if (x === 13) g.drawImage(prop('nameplate'), x * T - 3, 18 * T - 15); } });
    list.push({ z: 17 * T, draw: () => { g.drawImage(prop('gateLeaf'), 14 * T - 6, 17 * T - 12, 9, 24); g.drawImage(prop('gateLeaf'), 17 * T - 4, 17 * T - 12, 9, 24); } });
    for (const d of decor) {
      const spr = prop(`d_${d.item}`), flat = d.item === 'rangoli' || d.item === 'cushion';
      const x = d.x * T + Math.round((T - spr.width) / 2), y = (d.y + 1) * T - spr.height + (d.wall ? -4 : 0);
      list.push({ z: flat ? 0 : (d.y + 1) * T, draw: () => { g.drawImage(spr, x, y); if (d.item === 'diya') flame(x + 7, y + 3, d.x, loud); } });
    }
    list.push({ z: 16 * T + 1, draw: () => g.drawImage(prop('cat'), 9 * T + 10, 15 * T - 8) });
    // Whoever is sitting on something is drawn after it.
    for (const p of people.values()) list.push({ z: (p.y + 1) * T - 1 + (p.spot.pose === 'sit' && !p.path.length ? 4 : 0), draw: () => drawPerson(p) });
    list.sort((a, b) => a.z - b.z).forEach(o => o.draw());
    drawFan();
    if (!reduced) for (const q of petals) {
      const x = Math.round(q.x), y = Math.round(q.y), turn = Math.floor(clock * 2 + q.ph) % 2;
      if (q.leaf) { R('neemDark', x, y, turn ? 3 : 2, 2); R('neemLight', x, y, turn ? 2 : 1, 1); }
      else { R('marigold', x, y, turn ? 3 : 2, turn ? 2 : 3); R('marigoldLight', x, y, 1, 1); }
    }
  }

  function render(dt) {
    const s = cam.s, free = freeArea();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.fillStyle = C.grass;
    g.fillRect(0, 0, view.width, view.height);
    const tx = Math.round((free.x + free.w / 2) * dpr - cam.x * s), ty = Math.round((free.y + free.h / 2) * dpr - cam.y * s);
    g.setTransform(s, 0, 0, s, tx, ty);
    shift = { tx, ty };
    scene();

    if (ghost) {
      const spr = prop(`d_${ghost.item}`);
      g.fillStyle = ghost.ok ? 'rgba(134,171,90,.65)' : 'rgba(217,54,44,.6)';
      g.fillRect(ghost.x * T, ghost.y * T, T, T);
      g.globalAlpha = .85;
      g.drawImage(spr, ghost.x * T + Math.round((T - spr.width) / 2), (ghost.y + 1) * T - spr.height + (ghost.wall ? -4 : 0));
      g.globalAlpha = 1;
      g.strokeStyle = ghost.ok ? C.neemDark : '#a82320'; g.lineWidth = 1; g.strokeRect(ghost.x * T + .5, ghost.y * T + .5, T - 1, T - 1);
    }

    let painting = false;
    if (paint) {
      g.save(); g.setTransform(s, 0, 0, s, tx - MX * T * s, ty - MT * T * s);
      painting = paint.step(dt, g);
      g.restore();
      if (!painting) paint = null;
    }
    labels.style.opacity = painting ? 0 : 1;

    // Name tags, kept from sitting on one another.
    const placed = [];
    for (const p of [...people.values()].sort((a, b) => (a.screen?.[1] ?? 0) - (b.screen?.[1] ?? 0))) {
      nameTag(p);
      if (!p.screen) continue;
      const sx = (tx + p.screen[0] * s) / dpr;
      let sy = (ty + p.screen[1] * s) / dpr;
      const w = p.tag.offsetWidth, h = p.tag.offsetHeight;
      for (const q of placed) if (Math.abs(q.x - sx) < (q.w + w) / 2 && Math.abs(q.y - sy) < h) sy = q.y - h;
      placed.push({ x: sx, y: sy, w });
      p.tag.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
    }
  }

  // ---------------- camera ----------------
  const freeArea = () => ({ x: 0, y: inset.top, w: Math.max(80, cssW - inset.right), h: Math.max(80, cssH - inset.top - inset.bottom) });
  const phone = () => cssW < 760;

  function target() {
    const free = freeArea(), me = people.get(viewer);
    const fit = ([, , w, h]) => Math.max(1, Math.floor(Math.min((free.w * dpr) / w, (free.h * dpr) / h)));
    if (phone()) {
      // One room fits across the screen; the camera walks with you.
      const s = Math.max(2, Math.floor((cssW * dpr) / 214));
      const halfW = (free.w * dpr) / s / 2, halfH = (free.h * dpr) / s / 2;
      const x = Math.min(Math.max(me.x * T + 8, 8 + halfW), 488 - halfW);
      const y = halfH * 2 >= 290 ? 156 : Math.min(Math.max(me.y * T - 6, 14 + halfH), 304 - halfH);
      return { x, y, s };
    }
    const rect = FRAMES[mode] ?? FRAMES.home;
    const s = Math.max(fit(rect), mode === 'home' ? 1 : fit(FRAMES.home));
    return { x: rect[0] + rect[2] / 2, y: rect[1] + rect[3] / 2, s };
  }

  function frame(now) {
    if (dead) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    step(dt);
    const t = target();
    const k = !cam.s || reduced ? 1 : 1 - Math.exp(-dt * 6);
    cam.x += (t.x - cam.x) * k; cam.y += (t.y - cam.y) * k; cam.s = cam.s ? cam.s + (t.s - cam.s) * k : t.s;
    if (Math.abs(t.s - cam.s) < .02) cam.s = t.s;
    render(dt);
    raf = requestAnimationFrame(frame);
  }

  function resize() {
    dpr = window.devicePixelRatio || 1;
    cssW = host.clientWidth; cssH = host.clientHeight;
    view.width = Math.round(cssW * dpr); view.height = Math.round(cssH * dpr);
    view.style.width = `${cssW}px`; view.style.height = `${cssH}px`;
    cam.s = 0;
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(host);
  resize();

  // The first picture: ink on paper, filling with colour from the diya ledge.
  function startPaint() {
    const still = canvas(GW, GH), sg = still.getContext('2d', { willReadFrequently: true });
    sg.imageSmoothingEnabled = false;
    sg.drawImage(base, 0, 0);
    sg.translate(MX * T, MT * T);
    const win = prop('window');
    for (const [name, x, y] of WALL_ITEMS) if (name === 'window') sg.drawImage(win, x, y);
    for (const f of FURNITURE) if (!f.flat) { const p = spritePos(f); sg.drawImage(p.s, p.x, p.y); }
    for (const p of people.values()) { const img = person(p.id, p.dir); sg.drawImage(img, p.x * T, p.y * T - img.height + T - 1); }
    paint = createPaint(still, { x: (19.5 + MX) * T, y: (12.6 + MT) * T }, reduced);
  }
  if (intro) startPaint();

  const artPoint = e => {
    const r = view.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * dpr - shift.tx) / cam.s, y: ((e.clientY - r.top) * dpr - shift.ty) / cam.s, pad: (24 * dpr) / cam.s };
  };
  const tileOf = ({ x, y }) => ({ x: Math.floor(x / T), y: Math.floor(y / T) });
  const decorAt = t => [...decor].reverse().find(d => d.x === t.x && d.y === t.y);
  view.addEventListener('click', e => {
    const at = artPoint(e), tile = tileOf(at);
    if (host.dataset.decorating) { const found = decorAt(tile); return onTap(found ? { decor: found } : { tile }); }
    let hit = null, best = Infinity;
    for (const p of people.values()) {
      const dx = Math.abs(at.x - (p.x * T + 8)), dy = Math.abs(at.y - (p.y * T + 4));
      if (dx < Math.max(8, at.pad) && dy < Math.max(14, at.pad) && dx + dy < best) { hit = p; best = dx + dy; }
    }
    if (hit) return onTap({ person: hit.id });
    const found = decorAt(tile);
    if (found) return onTap({ decor: found });
    onTap({ tile, thing: thingAt(tile.x, tile.y), room: roomAt(tile.x, tile.y) });
  });
  view.addEventListener('pointermove', e => { if (host.dataset.decorating && e.pointerType === 'mouse') onTap({ hover: tileOf(artPoint(e)) }); });

  const visible = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden) raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', visible);
  visible();

  // Where a spot in the house is on the screen, for things that fly to it.
  const clientPoint = (ax, ay) => { const r = view.getBoundingClientRect(); return { x: r.left + (shift.tx + ax * cam.s) / dpr, y: r.top + (shift.ty + ay * cam.s) / dpr }; };

  return {
    goTo(spot, instant) { order(people.get(viewer), typeof spot === 'string' ? SPOTS[spot] : spot, instant); },
    // Where the camera looks: home, or one of the rooms.
    frame(name) { mode = name in FRAMES ? name : 'home'; },
    setMood(state) { mood = state; },
    setViewInset(next) { Object.assign(inset, { top: 0, right: 0, bottom: 0 }, next); },
    setViewer(id) {
      if (id === viewer) return;
      // Whoever you were goes back to their own place.
      const old = people.get(viewer), spot = old.spot;
      Object.assign(old, { x: spot.x, y: spot.y, dir: spot.dir, path: [], goal: null, at: null });
      viewer = id;
      people.get(id).at = null;
    },
    setStatus(map) { for (const [id, status] of Object.entries(map)) if (people.has(id)) people.get(id).status = status; },
    // Before "Come in" you are waiting outside the gate.
    waitAtGate() { Object.assign(people.get(viewer), { x: START.x, y: START.y, dir: START.dir, path: [], goal: null }); },
    setTv(on) { tvOn = on; },
    setNews(on) { news = on; },
    ringPhone() { phoneLit = 2.5; },
    setDiyas(list) { lit = list; },
    setDecor(list) { decor = list; },
    setGhost(next) { ghost = next; },
    setSelected(id) { selected = id; },
    setLoudness(v) { loud = reduced ? 0 : Math.min(1, v); },
    gust() { gust = 1; },
    tvPoint: () => clientPoint(248, 55),
    destroy() {
      dead = true; cancelAnimationFrame(raf); watcher.disconnect();
      document.removeEventListener('visibilitychange', visible);
      view.remove(); labels.remove();
    },
  };
}
