// Stepping into the living room. Furniture and people stand at different depths; the near ones are bigger
// and shift a little as the pointer moves. Buttons over them are placed by the React side from `spots()`.
import { backdrop, layout } from '../art/interior.js';
import { canvas, brush } from '../art/draw.js';
import { person } from '../art/people.js';
import { prop } from '../art/props.js';

export function createRoom(host, { reduced = false, onLayout = () => {} } = {}) {
  const view = canvas(1, 1), g = view.getContext('2d');
  view.className = 'room-canvas';
  view.setAttribute('aria-hidden', 'true');
  host.append(view);
  let L = null, base = null, S = 4, dpr = 1, free = null, viewer = 'rahul', raf = 0, clock = 0, last = 0, dead = false, tvOn = false, act = {};
  let px = 0, tx = 0;

  // People and things that stand on the floor, further ones first.
  function cast() {
    const { W, floor, left, right, phone, screen, cx } = L;
    const bottom = Math.min(L.H - (phone ? 8 : 46), floor + (phone ? 110 : 150));
    const list = [
      { id: 'radio', prop: 'radio', x: right - (phone ? 44 : 46), y: floor + 26, k: 1, depth: 1, label: 'Radio' },
      { id: 'phone', prop: 'phoneTable', x: left + (phone ? 2 : 10), y: floor + 6, k: 1, depth: 1, label: 'Family chat' },
      { id: 'diwan', prop: 'diwan', x: phone ? -44 : Math.max(-20, left - 54), y: bottom - 6, k: 2, depth: 2 },
      { id: 'chai', prop: 'chaiTable', x: (phone ? 110 : left + 140), y: bottom + 2, k: 2, depth: 2 },
      { id: 'cushion', prop: 'floorCushion', x: (phone ? W - 84 : right - 70), y: bottom + 4, k: 2, depth: 2 },
      { id: 'dadi', who: 'dadi', pose: 'sit', dir: 'down', x: phone ? 6 : Math.max(8, left - 10), y: bottom - 22, k: 2, depth: 2 },
      { id: 'anjali', who: 'anjali', pose: 'sit', dir: 'left', x: (phone ? W - 82 : right - 68), y: bottom - 4, k: 2, depth: 2 },
      { id: 'you', who: viewer, pose: 'stand', dir: 'up', x: Math.max(left + 100, Math.min(cx - screen.w * .34, W - 70)) - 34, y: bottom + (phone ? 4 : 22), k: 2, depth: 3 },
      { id: 'plant', prop: 'plant', x: (phone ? W - 40 : right - 6), y: bottom + 40, k: 3, depth: 4 },
    ];
    return list.filter(x => x.id !== viewer && !(x.who === viewer && x.id !== 'you'));
  }
  const sprite = item => {
    if (!item.who) return prop(item.prop);
    const pose = act[item.who] ?? item.pose;
    const frame = act[item.who] && !reduced ? Math.floor(clock * 3) % 2 : 0;
    return person(item.who, act[item.who] ? 'down' : item.dir, frame, pose);
  };
  const box = item => { const s = sprite(item); return { x: item.x, y: item.y - s.height * item.k, w: s.width * item.k, h: s.height * item.k }; };

  function draw() {
    g.imageSmoothingEnabled = false;
    g.setTransform(S, 0, 0, S, 0, 0);
    g.drawImage(base, 0, 0);
    const still = reduced, { screen, floor, ceil, right, left } = L;
    const b = brush(g);
    // Lamp by the television, its flame and its pool of light.
    if (right - (screen.x + screen.w) > 66) {
      const lamp = prop('lamp'), x = screen.x + screen.w + (L.phone ? 16 : 40), y = floor - lamp.height + 8;
      g.drawImage(lamp, x, y);
      const f = still ? 0 : Math.floor(clock * 3) % 2;
      g.fillStyle = 'rgba(255,205,90,.22)'; g.beginPath(); g.ellipse(x + 18, y + 16, 26 + f * 2, 24 + f * 2, 0, 0, 7); g.fill();
      for (const dx of [9, 23]) b.r(x + dx, y + 12 - f, 4, 7 + f, 'marigold').r(x + dx + 1, y + 14, 2, 4, 'flame');
    }
    // The ceiling fan turns slowly.
    const fx = Math.round(L.phone ? L.W - 46 : left + 46), fy = ceil - 6;
    if (fy > 8) {
      b.r(fx - 1, 0, 3, fy, 'teakDark');
      const a = still ? .5 : clock * 2.1;
      for (let i = 0; i < 3; i++) { const t = a + i * 2.094; for (let r = 6; r < 34; r += 2) b.r(fx + Math.cos(t) * r - 3, fy + Math.sin(t) * r * .28 - 1, 7, 4, r > 30 ? 'teakDark' : 'teakLight'); }
      b.o(fx, fy, 6, 4, 'brassDark').o(fx, fy - 1, 4, 3, 'brass');
    }
    // Light from the set on the floor in front of it.
    if (tvOn) { g.fillStyle = `rgba(160,190,255,${.1 + (still ? 0 : .04 * Math.sin(clock * 5))})`; g.beginPath(); g.ellipse(L.cx, floor + 22, screen.w * .6, 26, 0, 0, 7); g.fill(); }

    for (const item of cast()) {
      const s = sprite(item), r = box(item), shift = still ? 0 : Math.round(px * (item.depth - 1) * 3);
      g.fillStyle = 'rgba(59,36,24,.34)';
      g.beginPath(); g.ellipse(r.x + shift + r.w / 2, item.y - 2 * item.k, r.w * .42, 4 * item.k, 0, 0, 7); g.fill();
      const breath = item.who && !still && (clock + item.x) % 2.4 > 1.5 ? item.k : 0;
      g.drawImage(s, r.x + shift, r.y + breath, r.w, r.h - breath);
      if (item.id === 'dadi' && !act.dadi) { const cx = r.x + shift + 28, cy = r.y + 70; b.r(cx, cy, 16, 18, 'ink').r(cx + 2, cy + 2, 12, 14, 'steelLight').r(cx + 4, cy + 6, 8, 10, '#c78f4a'); if (!still) for (let i = 0; i < 3; i++) { const t = (clock * .5 + i / 3) % 1; b.r(cx + 6 + Math.sin(t * 6) * 3, cy - t * 18, 3, 3, `rgba(255,255,255,${.7 * (1 - t)})`); } }
    }
    // Curtains tied back at both sides frame the room.
    const sway = still ? 0 : Math.round(Math.sin(clock * .8) * 2);
    for (const [edge, d] of [[0, 1], [L.W, -1]]) for (let y = 0; y < L.H * .62; y += 2) {
      const w = Math.round((L.phone ? 12 : 30) - (L.phone ? 8 : 20) * Math.sin(Math.min(1, y / (L.H * .5)) * Math.PI * .5)) + (y > L.H * .5 ? (y - L.H * .5) / 6 : sway * (y / L.H));
      b.r(d > 0 ? edge : edge - w, y, w, 2, 'raniDark').r(d > 0 ? edge : edge - w + 3, y, w - 3, 2, 'rani').r(d > 0 ? edge + w - 3 : edge - w, y, 3, 2, 'brass');
      if (w > 14) b.r(d > 0 ? edge + w * .45 : edge - w * .55, y, 3, 2, 'raniDark');
    }
  }

  function frame(now) {
    if (dead) return;
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now; clock += dt;
    px += (tx - px) * Math.min(1, dt * 4);
    if (base) draw();
    raf = requestAnimationFrame(frame);
  }

  const css = r => ({ left: r.x * S / dpr, top: r.y * S / dpr, width: r.w * S / dpr, height: r.h * S / dpr });
  function build() {
    if (!free) return;
    dpr = window.devicePixelRatio || 1;
    const cssW = host.clientWidth, cssH = host.clientHeight;
    S = Math.max(1, Math.round((cssW < 760 ? 1.34 : 2) * dpr));
    view.width = Math.round(cssW * dpr); view.height = Math.round(cssH * dpr);
    view.style.width = `${cssW}px`; view.style.height = `${cssH}px`;
    const W = Math.ceil(view.width / S), H = Math.ceil(view.height / S), k = dpr / S;
    L = layout(W, H, { x: Math.round(free.x * k), y: Math.round(free.y * k), w: Math.round(free.w * k), h: Math.round(free.h * k) });
    base = backdrop(L);
    draw();
    onLayout({ screen: css(L.screen), spots: cast().filter(x => x.label || x.who).map(x => ({ id: x.id, who: x.who, label: x.label, ...css(box(x)) })) });
  }
  const move = e => { tx = (e.clientX / window.innerWidth - .5) * -2; };
  if (!reduced) window.addEventListener('pointermove', move);
  const watcher = new ResizeObserver(build);
  watcher.observe(host);
  raf = requestAnimationFrame(frame);

  return {
    setFree(next) { if (JSON.stringify(next) !== JSON.stringify(free)) { free = next; build(); } },
    setViewer(id) { if (id !== viewer) { viewer = id; build(); } },
    setTv(on) { tvOn = on; },
    act(id, pose, ms = 2600) { act = { ...act, [id]: pose }; setTimeout(() => { delete act[id]; }, ms); },
    tvPoint() { const r = css(L.screen); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
    destroy() { dead = true; cancelAnimationFrame(raf); watcher.disconnect(); window.removeEventListener('pointermove', move); view.remove(); },
  };
}
