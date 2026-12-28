// The memories room breathes: each year door shows its day moving (the sea, the rain, the diyas, the train, the kite,
// the clouds over the hills), the lantern by the photos flickers, and the door you are near glows. Drawn over the
// room each frame, inside the door's own shape, so it stays where the door is. Nothing moves when motion is off.
const mod = (a, n) => ((a % n) + n) % n;
const hash = i => mod(Math.sin(i * 127.1) * 43758.5453, 1);

// The door's face as a path, in screen pixels: straight sides, an arched top, like the doors themselves.
export function face(b, d) {
  const at = (u, v) => (d.wall === 'x' ? b.at(.05, d.at + d.w - u, v) : b.at(d.at + u, .05, v));
  const pts = [], top = d.H - .5, inner = d.w - .2;
  pts.push(at(.1, .06), at(d.w - .1, .06), at(d.w - .1, top));
  for (let i = 0; i <= 12; i++) { const a = i / 12, u = d.w - .1 - a * inner, q = Math.abs(u - d.w / 2) / (d.w / 2); pts.push(at(u, top + .5 * Math.sqrt(Math.max(0, 1 - q * q)) - .08)); }
  pts.push(at(.1, top));
  return { pts, at };
}

const WORLD = {
  sea(g, at, d, t) { for (let i = 0; i < 9; i++) { const v = .25 + i * .07, u = mod(t * (.12 + i * .02) + hash(i), 1) * d.w; const [x, y] = at(u, v); g.fillStyle = 'rgba(230,250,245,.75)'; g.fillRect(Math.round(x), Math.round(y), 5, 1); } },
  monsoon(g, at, d, t) { g.fillStyle = 'rgba(220,236,245,.7)'; for (let i = 0; i < 26; i++) { const u = hash(i) * d.w, v = d.H - mod(t * 1.6 + hash(i + 40) * 3, d.H); const [x, y] = at(u, v); g.fillRect(Math.round(x), Math.round(y), 1, 4); } },
  diwali(g, at, d, t) { for (let i = 0; i < 14; i++) { const k = .5 + .5 * Math.sin(t * 3 + i * 1.7); if (k < .55) continue; const [x, y] = at(.15 + hash(i) * (d.w - .3), .2 + hash(i + 9) * (d.H - .8)); g.fillStyle = `rgba(255,230,140,${k.toFixed(2)})`; g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); } },
  train(g, at, d, t) { const v0 = .6 + Math.sin(t * 9) * .006; for (let i = 0; i < 4; i++) { const u = mod(t * .5 + i * .3, 1.3) - .15; if (u < .1 || u > d.w - .1) continue; const [x, y] = at(u, v0 + .3); g.fillStyle = 'rgba(255,226,160,.8)'; g.fillRect(Math.round(x), Math.round(y), 3, 4); } },
  terrace(g, at, d, t) { const [x, y] = at(d.w * .62 + Math.sin(t * .9) * .06, 1.4 + Math.sin(t * 1.4) * .05); g.fillStyle = '#e8434a'; for (let j = 0; j < 6; j++) g.fillRect(Math.round(x) - j, Math.round(y) - 6 + j, j * 2 + 1, 1); g.fillStyle = '#ffd45a'; for (let j = 0; j < 6; j++) g.fillRect(Math.round(x) - 5 + j, Math.round(y) + j, 11 - j * 2, 1); },
  hills(g, at, d, t) { g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) { const u = mod(t * .05 + i * .4, d.w + .4) - .2, [x, y] = at(u, 1.25 + i * .15); g.fillRect(Math.round(x), Math.round(y), 9, 2); g.fillRect(Math.round(x) + 2, Math.round(y) - 1, 5, 1); } },
};

export function drawAmbient(g, { b, K, room, t = 0, still = false, hot = null }) {
  if (room !== 'archive' || !K.portals) return;
  for (const d of K.portals) {
    const near = hot === d.name, { pts, at } = face(b, d);
    if (still && !near) continue;
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.clip();
    if (!still && !d.blank && !d.photo) WORLD[d.world]?.(g, at, d, t * (near ? 1.6 : 1));
    // A waiting door shines a little at the keyhole: there is a year still to tell.
    if (d.blank && !still) { const [x, y] = at(d.w * .73, .85), k = .4 + .4 * Math.sin(t * 2 + d.at); g.fillStyle = `rgba(255,214,120,${k.toFixed(2)})`; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); }
    if (near) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,90,${(.12 + (still ? 0 : .06 * Math.sin(t * 4))).toFixed(2)})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
    g.restore();
  }
  // The lantern by the photos.
  if (K.lantern && !still) {
    const [x, y] = b.at(...K.lantern), k = .85 + .15 * Math.sin(t * 7) * Math.sin(t * 2.3), r = g.createRadialGradient(x, y, 0, x, y, 70 * k);
    r.addColorStop(0, 'rgba(255,190,100,.35)'); r.addColorStop(1, 'rgba(255,190,100,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = r; g.fillRect(x - 80, y - 80, 160, 160); g.restore();
  }
}
