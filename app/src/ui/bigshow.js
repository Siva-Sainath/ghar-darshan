// The big show's own screens: a call from home, the reporter in the field, the teases, the picture round, the
// family weather and the letters. core/scene.js says what is in the picture; this file only paints it.
// Anything with a shadow or a shaded photograph is painted once into a layer and then placed each frame.
import { closeUp, LOOK } from '../art/people.js';
import { cover, READ, TITLE } from './postcard.js';
import { programmeFor } from '../core/programmes.js';
import { cachedImage, fitText, ticker } from './broadcast.js';
import { confetti } from './stage.js';
import { photoSrc } from './photo.js';

const MAROON = '#7d1f2b', MARIGOLD = '#f5b63f', CREAM = '#fbf1da', NIGHT = '#1a1638', RED = '#c92532', INK = '#35191b';
const clamp = v => Math.max(0, Math.min(1, v));
const out = v => 1 - (1 - clamp(v)) ** 3;
const settle = v => 1 + 2.7 * (clamp(v) - 1) ** 3 + 1.7 * (clamp(v) - 1) ** 2;
const HOSTS = { tara: 'Tara', bunty: 'Bunty' };

// ---- painted once ----
const layers = new Map(), MOST = 24e6;
// `ready` is false while a picture or a typeface is still on its way, and the layer is painted again next time.
function layer(key, w, h, draw) {
  let hit = layers.get(key);
  if (hit) { layers.delete(key); layers.set(key, hit); return hit; }
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  draw(g);
  if (document.fonts.status === 'loaded') {
    layers.set(key, c);
    let held = 0;
    for (const x of layers.values()) held += x.width * x.height;
    for (const [old, x] of layers) {
      if (held <= MOST || old === key) break;
      layers.delete(old);
      held -= x.width * x.height;
    }
  }
  return c;
}
const img = photo => (photo ? cachedImage(photoSrc(photo)) || null : null);

// ---- small pieces ----
const font = (g, size, weight = 700, face = READ) => { g.font = `${weight} ${size}px ${face}`; };
const box = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
const fit = (g, text, width, rows, size, weight = 800, face = READ) => fitText((s, at) => { font(g, at, weight, face); return g.measureText(s).width; }, text, width, rows, size);
function text(g, str, x, y, size, fill, { weight = 700, face = READ, align = 'left', max } = {}) {
  font(g, size, weight, face); g.fillStyle = fill; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(str, x, y, max);
}
function shadowed(g, blur, down, draw) {
  g.save(); g.shadowColor = 'rgba(8,3,20,.55)'; g.shadowBlur = blur; g.shadowOffsetY = down; draw(); g.restore();
}
// A tab of colour with words on it. Answers its width.
function tag(g, str, x, y, size, fill = RED, ink = CREAM, right = false) {
  font(g, size, 800);
  const w = g.measureText(str).width + size * 1.3, h = size * 1.75, left = right ? x - w : x;
  box(g, left, y, w, h, size * .3, fill);
  text(g, str, left + size * .65, y + h * .54, size, ink, { weight: 800 });
  return w;
}
const sampleTag = (g, x, y, size, right) => {
  font(g, size, 600);
  const w = g.measureText('Sample photo').width + size * 1.3, h = size * 1.7, left = right ? x - w : x;
  box(g, left, y - h, w, h, h / 2, 'rgba(26,22,56,.86)');
  text(g, 'Sample photo', left + size * .65, y - h / 2 + size * .03, size, CREAM, { weight: 600 });
  return { x: left, y: y - h, w, h };
};
// A photograph filling a box.
function shot(g, photo, x, y, w, h, zoom = 1, pan = 0) {
  const picture = img(photo);
  g.fillStyle = '#2a1f45'; g.fillRect(x, y, w, h);
  if (picture) cover(g, picture, x, y, w, h, zoom, pan);
}
function shade(g, x, y, w, h, from, to) {
  const s = g.createLinearGradient(0, y, 0, y + h);
  s.addColorStop(0, from); s.addColorStop(1, to);
  g.fillStyle = s; g.fillRect(x, y, w, h);
}
// Light from a lamp: a soft round glow.
function glow(g, x, y, r, colour) {
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  s.addColorStop(0, colour); s.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// ---- the haveli ----
function arch(g, x, y, w, h) {
  const r = w / 2, spring = y + Math.min(r * .9, h * .5);
  g.beginPath();
  g.moveTo(x, y + h); g.lineTo(x, spring);
  g.quadraticCurveTo(x, y + (spring - y) * .25, x + r * .62, y + (spring - y) * .2);
  g.quadraticCurveTo(x + r * .9, y + (spring - y) * .12, x + r, y);
  g.quadraticCurveTo(x + r * 1.1, y + (spring - y) * .12, x + r * 1.38, y + (spring - y) * .2);
  g.quadraticCurveTo(x + w, y + (spring - y) * .25, x + w, spring);
  g.lineTo(x + w, y + h); g.closePath();
}
// A string of marigolds hung in swags.
function toran(g, w, y, size) {
  const swag = size * 16, count = Math.ceil(w / swag), step = w / count;
  for (let s = 0; s < count; s++) for (let i = 0; i <= 14; i++) {
    const k = i / 14, x = (s + k) * step, at = y + Math.sin(k * Math.PI) * size * 2.6;
    g.fillStyle = i % 2 ? '#ffc648' : '#f0761e';
    g.beginPath(); g.arc(x, at, size * .62, 0, 7); g.fill();
    if (i === 0) { g.fillStyle = '#4f7d3a'; g.beginPath(); g.moveTo(x - size, at); g.lineTo(x, at + size * 2.6); g.lineTo(x + size, at); g.fill(); }
  }
}
// The warm wall of the family haveli, with arched niches along it.
function haveli(g, w, h, unit, garland) {
  shade(g, 0, 0, w, h, '#6d2038', NIGHT);
  const wide = unit * 17, count = Math.ceil(w / wide) + 1, from = (w - count * wide) / 2;
  g.strokeStyle = 'rgba(245,182,63,.14)'; g.lineWidth = unit * .5;
  for (let i = 0; i < count; i++) for (let j = 0; j < 2; j++) {
    arch(g, from + i * wide + unit * 1.5 + (j ? wide / 2 : 0), h * (.1 + .46 * j), wide - unit * 3, h * .4);
    g.stroke();
  }
  glow(g, w * .5, h * .34, Math.max(w, h) * .6, 'rgba(255,190,110,.22)');
  if (garland !== undefined) toran(g, w, garland, unit);
}

// ---- people ----
// The sprite cut to `rows` from just above the head, `high` pixels tall, with a soft shadow, painted once.
function figure(id, pose, frame, high, rows) {
  const top = (LOOK[id].size ?? 0) * 2 + 3, scale = high / rows, wide = 68 * scale, pad = high * .05;
  return layer(`figure ${id} ${pose} ${frame} ${Math.round(high)} ${rows}`, wide + 2 * pad, high + pad, g => {
    g.imageSmoothingEnabled = false;
    g.shadowColor = 'rgba(8,3,20,.6)'; g.shadowBlur = pad * .6; g.shadowOffsetX = pad * .25;
    g.drawImage(closeUp(id, frame, pose), 0, top, 68, rows, pad, pad, wide, high);
  });
}
// Which drawing of them this instant: the mouth moves only while they speak, and now and then they blink.
function mood(id, t, talking, still, rest = 'stand') {
  const talk = rest === 'stand' ? 'report' : `${rest}-talk`, shut = rest === 'stand' ? 'blink' : `${rest}-blink`;
  if (talking && !still) return { pose: talk, frame: Math.floor(t * 7) % 2 };
  return { pose: !still && (t + id.length * .7) % 3.4 < .14 ? shut : rest, frame: 0 };
}
// Stands them with their lowest row on `bottom`, centred on `x`.
function stand(g, id, x, bottom, high, rows, { pose, frame }) {
  const art = figure(id, pose, frame, high, rows), pad = high * .05;
  g.drawImage(art, Math.round(x - art.width / 2), Math.round(bottom - high - pad));
}
// Sound bars that move only while somebody talks.
function bars(g, x, y, w, h, t, on) {
  const count = Math.max(7, Math.floor(w / (h * .26))), step = w / count;
  g.fillStyle = on ? MARIGOLD : 'rgba(251,241,218,.35)';
  for (let i = 0; i < count; i++) {
    const tall = on ? h * (.18 + .82 * Math.abs(Math.sin(t * 9 + i * 1.7) * Math.cos(t * 3.1 + i * .9))) : h * .12;
    g.beginPath(); g.roundRect(x + i * step, y + (h - tall) / 2, step * .55, tall, step * .27); g.fill();
  }
}
// Tara in her round window, listening or asking.
function window_(g, x, y, r, t, talking, still, name = 'tara') {
  const id = name === 'bunty' ? 'bunty' : 'tara';
  g.save();
  g.fillStyle = talking ? MARIGOLD : 'rgba(251,241,218,.55)';
  g.beginPath(); g.arc(x, y, r * (talking ? 1.13 : 1.07), 0, 7); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  g.fillStyle = talking ? '#8e2f4c' : '#3a2c58'; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  stand(g, id, x, y + r * 1.12, r * 2.02, 58, mood(id, t, talking, still));
  g.restore();
  const size = Math.max(r * .3, 1);
  font(g, size, 800);
  const wide = g.measureText(HOSTS[id]).width + size * 1.2;
  box(g, x - wide / 2, y + r * .86, wide, size * 1.5, size * .75, talking ? MARIGOLD : CREAM);
  text(g, HOSTS[id], x, y + r * .86 + size * .8, size, INK, { weight: 800, align: 'center' });
}

// The corner bug, on a wide screen only: on a phone the buttons are already there.
function bug(g, s, t) {
  if (!s.wide) return;
  const size = 17 * s.px, high = size * 2.1;
  font(g, size, 800);
  const wide = g.measureText('GHAR DARSHAN').width + size * 4.6, x = s.w - wide - 16 * s.px, y = 20 * s.px;
  box(g, x, y, wide, high, high / 2, 'rgba(26,22,56,.8)');
  text(g, 'GHAR DARSHAN', x + size * .8, y + high / 2, size, CREAM, { weight: 800 });
  liveDot(g, x + wide - size * 2.9, y + high / 2, size, t);
}
function liveDot(g, x, y, size, t) {
  g.globalAlpha = .55 + .45 * Math.abs(Math.cos(t * 2.4));
  g.fillStyle = '#ff4450'; g.beginPath(); g.arc(x, y, size * .26, 0, 7); g.fill();
  g.globalAlpha = 1;
  text(g, 'LIVE', x + size * .45, y + size * .03, size * .85, MARIGOLD);
}

// A rubber stamp, or a score card: slams in and stays.
function stampArt(words, size) {
  const score = /^\d+\/\d+$/.test(words);
  const measure = document.createElement('canvas').getContext('2d');
  font(measure, size, 900);
  const wide = measure.measureText(words).width + size, high = size * 1.55, r = wide * .62;
  const across = (score ? 2 * r : wide) + size, down = (score ? 2 * r : high) + size;
  return layer(`stamp ${words} ${Math.round(size)}`, across, down, g => {
    g.translate(across / 2, down / 2);
    if (score) {
      shadowed(g, size * .4, size * .15, () => { g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); });
      g.fillStyle = MARIGOLD; g.beginPath(); g.arc(0, 0, r * .88, 0, 7); g.fill();
      text(g, words, 0, size * .06, size, MAROON, { weight: 900, align: 'center' });
    } else {
      shadowed(g, size * .3, size * .12, () => box(g, -wide / 2, -high / 2, wide, high, size * .2, CREAM));
      g.strokeStyle = RED; g.lineWidth = size * .1; g.strokeRect(-wide / 2 + size * .14, -high / 2 + size * .14, wide - size * .28, high - size * .28);
      text(g, words, 0, size * .06, size, RED, { weight: 900, align: 'center' });
    }
  });
}
function stamp(g, words, x, y, size, k) {
  if (k <= 0) return;
  const art = stampArt(words, size), scale = 1 + 1.4 * (1 - settle(k));
  g.save(); g.translate(x, y); g.rotate(/^\d/.test(words) && words.includes('/') ? .12 : -.14); g.scale(scale, scale); g.globalAlpha = clamp(k * 3);
  g.drawImage(art, -art.width / 2, -art.height / 2);
  g.restore();
}
const stampNow = (s, after) => clamp((s.f.beatT - (s.f.big.stamp.fresh ? after : 0)) / .35);

// ---- on the line ----
function phone(g, s) {
  const { w, f, px, top, bottom, t } = s, b = f.big, who = b.who;
  const talking = b.talking, theirs = talking === who.id, host = talking && !theirs ? talking : b.by === 'bunty' ? 'bunty' : 'tara';
  const tickerH = 34 * px, floor = bottom - tickerH, m = (s.wide ? 24 : 12) * px, high = floor - top;
  const card = s.wide
    ? { x: m, y: top, w: Math.min(s.w * .36, high * .92), h: high - m * .6 }
    : { x: m, y: top + high * .48, w: (w - 2 * m) * .56, h: high * .52 - m * .7 };
  const photo = s.wide
    ? { x: card.x + card.w + m, y: top, w: w - card.x - card.w - 2 * m, h: high - m * .6 }
    : { x: m, y: top, w: w - 2 * m, h: high * .48 - m * .7 };
  const side = s.wide
    ? { x: card.x, y: card.y + card.h * .63, w: card.w, h: card.h * .37 }
    : { x: card.x + card.w + m, y: card.y, w: w - card.x - card.w - 2 * m, h: card.h };
  const face = s.wide ? { x: card.x, y: card.y, w: card.w, h: card.h * .63 } : card;
  const big = Math.max(18 * px, Math.min(46 * px, side.w * (s.wide ? .1 : .2)));
  const title = programmeFor(b.show);
  // Painted again once the photograph has arrived, or a slow one would never be seen.
  const art = layer(`phone ${b.id} ${b.photo} ${w}x${s.h} ${theirs} ${Boolean(img(b.photo ?? f.big.photos[0]))}`, w, s.h, c => {
    haveli(c, w, s.h, s.unit, s.head + 2 * px);
    // The photograph, large, in a cream mount.
    shadowed(c, 18 * px, 8 * px, () => box(c, photo.x, photo.y, photo.w, photo.h, 14 * px, CREAM));
    const rim = 6 * px;
    c.save(); c.beginPath(); c.roundRect(photo.x + rim, photo.y + rim, photo.w - 2 * rim, photo.h - 2 * rim, 9 * px); c.clip();
    shot(c, b.photo ?? f.big.photos[0], photo.x + rim, photo.y + rim, photo.w - 2 * rim, photo.h - 2 * rim, 1.03);
    c.restore();
    if (b.photo ?? f.big.photos[0]) sampleTag(c, photo.x + photo.w - 14 * px, photo.y + photo.h - 14 * px, 13 * px, true);
    tag(c, b.title, photo.x + 14 * px, photo.y + 14 * px, s.wide ? 26 * px : 18 * px, title?.accent, title?.ink);
    // The caller's arch.
    shadowed(c, 20 * px, 8 * px, () => { arch(c, face.x, face.y, face.w, face.h); c.fillStyle = theirs ? MARIGOLD : '#8a6a4a'; c.fill(); });
    const rim2 = (theirs ? 9 : 6) * px;
    arch(c, face.x + rim2, face.y + rim2 * 1.6, face.w - 2 * rim2, face.h - rim2 * 2.6);
    const wall = c.createLinearGradient(0, face.y, 0, face.y + face.h);
    wall.addColorStop(0, theirs ? '#c4623a' : '#4a3a6a'); wall.addColorStop(1, theirs ? '#5a1e38' : '#241c46');
    c.fillStyle = wall; c.fill();
    if (theirs) glow(c, face.x + face.w / 2, face.y + face.h * .45, face.w * .6, 'rgba(255,214,130,.45)');
  });
  g.drawImage(art, 0, 0);

  // Their large face, holding the phone to their ear.
  const rim = 9 * px, tall = Math.min(face.h * .9, face.w * (s.wide ? 1.02 : 1.2));
  g.save(); arch(g, face.x + rim, face.y + rim * 1.6, face.w - 2 * rim, face.h - rim * 2.6); g.clip();
  stand(g, who.id, face.x + face.w / 2 - face.w * .02, face.y + face.h - rim, tall, 64, mood(who.id, t, theirs, s.still, 'call'));
  if (!theirs) { g.fillStyle = 'rgba(20,14,44,.28)'; g.fillRect(face.x, face.y, face.w, face.h); }
  g.restore();

  // Who, where, what time it is there, and how long they have been on.
  const cx = side.x + side.w / 2;
  const secs = Math.floor(s.still ? 14 : t), call = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  const small = Math.max(18 * px, big * .56);
  let y;
  if (s.wide) {
    y = side.y + big * .9;
    text(g, who.name, cx, y, big, CREAM, { weight: 800, align: 'center', max: side.w });
    text(g, `${who.city} · ${who.time}`, cx, y + big * .95, small, '#ffe9bd', { align: 'center', max: side.w });
    text(g, `On call ${call}`, cx, y + big * .95 + small * 1.45, small, '#9fe0a0', { align: 'center' });
    bars(g, side.x + side.w * .15, y + big * .95 + small * 2.15, side.w * .7, 30 * px, t, theirs && !s.still);
  } else {
    y = side.y + big * .7;
    text(g, who.name, cx, y, big, CREAM, { weight: 800, align: 'center', max: side.w });
    text(g, who.city, cx, y + big * .9, small, '#ffe9bd', { align: 'center', max: side.w });
    text(g, who.time, cx, y + big * .9 + small * 1.25, small, '#ffe9bd', { align: 'center', max: side.w });
    text(g, `● ${call}`, cx, y + big * .9 + small * 2.6, small, '#9fe0a0', { align: 'center' });
    bars(g, side.x + side.w * .05, y + big * .9 + small * 3.3, side.w * .9, 26 * px, t, theirs && !s.still);
  }
  // Tara, or Bunty, listening from the corner until it is their line.
  const r = s.wide ? Math.min(high * .13, 82 * px) : Math.min(side.w * .34, 60 * px);
  const at = s.wide ? { x: photo.x + r * 1.35, y: photo.y + photo.h - r * 1.3 } : { x: cx, y: side.y + side.h - r * 1.45 };
  window_(g, at.x, at.y, r, t, Boolean(talking) && !theirs, s.still, host);

  if (b.stamp) stamp(g, b.stamp.words, photo.x + photo.w * .66, photo.y + photo.h * .3, (s.wide ? 58 : 34) * px, stampNow(s, b.stamp.after));
  return { person: face, photo };
}

// ---- in the field ----
function live(g, s) {
  const { w, f, px, top, bottom, t } = s, b = f.big, who = b.who;
  const tickerH = 34 * px, floor = bottom - tickerH, high = floor - top;
  const picture = img(b.photo);
  // The photograph drifts slowly, copied pixel for pixel from a slightly larger painting of it.
  const spare = 1.08, big = layer(`field ${b.photo} ${w}x${s.h} ${Boolean(picture)}`, w * spare, floor * spare, c => {
    shot(c, b.photo, 0, 0, c.canvas.width, c.canvas.height);
  });
  const along = s.still ? .5 : .5 - .5 * Math.cos(Math.min(t / 24, 1) * Math.PI);
  g.drawImage(big, -Math.round((big.width - w) * along), -Math.round((big.height - floor) * .5));
  g.fillStyle = NIGHT; g.fillRect(0, floor, w, s.h - floor);

  const talking = b.talking === who.id, programme = programmeFor(b.show);
  const size = (s.wide ? 26 : 18) * px;
  const x = (s.wide ? 24 : 12) * px;
  const over = layer(`field-top ${b.id} ${w}x${s.h} ${b.title}`, w, top + size * 4, c => {
    shade(c, 0, 0, w, top + size * 4, 'rgba(20,12,40,.72)', 'rgba(20,12,40,0)');
    let y = top;
    const first = tag(c, '      LIVE', x, y, size, RED);
    c.fillStyle = CREAM; c.beginPath(); c.arc(x + size, y + size * .88, size * .26, 0, 7); c.fill();
    tag(c, b.place ?? '', x + first + 6 * px, y, size, CREAM, INK);
    y += size * 2.05;
    tag(c, b.title, x, y, size * .9, programme?.accent, programme?.ink);
  });
  g.drawImage(over, 0, 0);
  const under = layer(`field-under ${w}x${Math.round(high)}`, w, high * .34, c => shade(c, 0, 0, w, high * .34, 'rgba(20,12,40,0)', 'rgba(20,12,40,.82)'));
  g.drawImage(under, 0, Math.round(floor - high * .34));

  // The reporter, from the waist up, with the channel's microphone.
  const tall = Math.min(high * (s.wide ? .86 : .6), w * (s.wide ? .5 : 1) * .92), rows = 82;
  const rx = w * (s.wide ? .22 : .36), unit = tall / rows;
  if (b.behind) behind(g, s, rx + unit * 33, floor, tall);
  stand(g, who.id, rx, floor, tall, rows, mood(who.id, t, talking, s.still, 'mic'));
  microphone(g, rx, floor - tall, unit, who.id);
  // Their name, on a strap across the bottom of them.
  const strap = Math.max(18 * px, size);
  font(g, strap, 800);
  const nameW = g.measureText(who.name).width + strap * 1.4, sx = Math.max(8 * px, rx - nameW / 2);
  box(g, sx, floor - strap * 2.2, nameW, strap * 1.7, strap * .3, CREAM);
  g.fillStyle = MARIGOLD; g.fillRect(sx, floor - strap * .65, nameW, strap * .2);
  text(g, who.name, sx + strap * .7, floor - strap * 1.32, strap, MAROON, { weight: 800 });

  // Tara asks from the studio.
  const asking = Boolean(b.talking) && !talking;
  if (b.by === 'tara') {
    const r = s.wide ? Math.min(high * .17, 100 * px) : Math.min(w * .16, 74 * px);
    window_(g, w - r * 1.35, top + r * (s.wide ? 1.2 : 1.05), r, t, asking, s.still);
  }
  const sample = sampleTag(g, w - 10 * px, floor - 10 * px, 13 * px, true);
  if (b.stamp) {
    const sz = s.wide ? 58 * px : Math.min(w * .085, 56 * px);
    stamp(g, b.stamp.words, s.wide ? w * .66 : w * .58, top + high * (s.wide ? .34 : .37), sz, stampNow(s, b.stamp.after));
  }
  return { person: { x: rx - 34 * unit, y: floor - tall, w: 68 * unit, h: tall }, sample };
}
// Held up in their hand, just under the chin and a little to one side, with the channel's cube on its handle.
function microphone(g, x, y, unit, id) {
  // Sprite rows are counted from the top of the cut, which starts just above the hair.
  const size = LOOK[id].size ?? 0, neck = size * 2 + 9 + 40 - (size * 2 + 3);
  const art = layer(`mic ${id} ${Math.round(unit * 100)}`, unit * 26, unit * 44, c => microphoneArt(c, unit, id));
  g.save(); g.translate(x + 9 * unit, y + (neck + 15) * unit); g.rotate(-.22);
  g.drawImage(art, -13 * unit, -27 * unit);
  g.restore();
}
function microphoneArt(g, unit, id) {
  g.translate(13 * unit, 27 * unit);
  const rect = (dx, dy, ww, hh, fill, r = 0) => box(g, dx * unit, dy * unit, ww * unit, hh * unit, r * unit, fill);
  shadowed(g, unit * 3, unit, () => rect(-2, -9, 4, 19, '#4a4258', 1.6));
  rect(-6, -10, 12, 9, MARIGOLD, 1.2);
  rect(-4.8, -8.8, 9.6, 6.6, MAROON, .8);
  text(g, 'GD', 0, -5.3 * unit, 5.2 * unit, CREAM, { weight: 900, align: 'center' });
  shadowed(g, unit * 3, unit, () => { g.fillStyle = '#2b2634'; g.beginPath(); g.arc(0, -15 * unit, 6 * unit, 0, 7); g.fill(); });
  g.strokeStyle = '#6d6585'; g.lineWidth = unit * .5;
  for (const k of [-2.4, 0, 2.4]) { g.beginPath(); g.moveTo(-5.4 * unit, (-15 + k) * unit); g.lineTo(5.4 * unit, (-15 + k) * unit); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(-2.4 * unit, -17.6 * unit, 1.3 * unit, 0, 7); g.fill();
  // Their fingers.
  for (let k = 0; k < 3; k++) rect(-4, .6 + k * 2.6, 8, 2.3, LOOK[id].skin, 1.1);
}
// He is sitting right behind me.
function behind(g, s, x, floor, tall) {
  const id = s.f.big.behind, k = s.still ? 1 : out(s.f.beatT / .8), high = tall * .94;
  const lift = (1 - k) * high * .5, unit = high / 82;
  stand(g, id, x, floor - high * .14 + lift, high, 82, { pose: 'stand', frame: 0 });
  // His newspaper, held up to just under his eyes: it has been read all day.
  const top = floor - high * 1.14 + lift + unit * 39, wide = unit * 52, left = x - wide * .48;
  const paper = layer(`paper ${Math.round(unit * 100)}`, wide * 1.3, unit * 56, c => newspaper(c, wide, unit));
  g.save(); g.translate(left + wide / 2, top); g.rotate(.05);
  g.drawImage(paper, -paper.width / 2, -unit * 4);
  g.restore();
}
function newspaper(g, wide, unit) {
  g.translate(wide * .65, unit * 4);
  shadowed(g, unit * 3, unit, () => { g.fillStyle = '#efe6d2'; g.fillRect(-wide / 2, 0, wide, unit * 46); });
  text(g, 'THE TIMES', 0, unit * 5.5, unit * 6.4, '#241c20', { weight: 900, align: 'center' });
  g.fillStyle = '#3a3034'; g.fillRect(-wide * .44, unit * 10, wide * .88, unit * .7);
  for (let col = 0; col < 2; col++) for (let row = 0; row < 11; row++) g.fillRect(-wide * .44 + col * wide * .47, unit * (13 + row * 2.8), wide * (.4 - (row % 3) * .03), unit * 1);
}

// ---- the teases ----
function teases(g, s) {
  const { w, f, px, bottom } = s, b = f.big;
  const picture = img(b.photo);
  const art = layer(`tease ${b.photo} ${w}x${s.h} ${Boolean(picture)}`, w, s.h, c => {
    shot(c, b.photo, 0, 0, w, bottom, 1.02);
    shade(c, 0, 0, w, s.head + 60 * px, 'rgba(20,12,40,.55)', 'rgba(20,12,40,0)');
    shade(c, 0, bottom * .4, w, bottom * .6, 'rgba(20,12,40,0)', 'rgba(20,12,40,.94)');
    c.fillStyle = NIGHT; c.fillRect(0, bottom, w, s.h - bottom);
  });
  // The drum hit: the picture lands from a little too close.
  const punch = s.still ? 0 : (1 - out(f.beatT / .28)) * .12;
  if (punch) g.drawImage(art, -w * punch / 2, -bottom * punch / 2, w * (1 + punch), s.h * (1 + punch));
  else g.drawImage(art, 0, 0);

  const m = (s.wide ? 48 : 18) * px, size = s.wide ? Math.min(w * .085, s.h * .17) : w * .17;
  const words = fit(g, b.words, w - 2 * m, 2, size, 400, TITLE), lead = words.size * 1.08;
  const from = bottom - 22 * px - words.lines.length * lead;
  g.save();
  words.lines.forEach((line, i) => {
    const k = s.still ? 1 : settle((f.beatT - .1 - i * .12) / .3);
    if (k <= 0) return;
    const y = from + i * lead + lead / 2 + (1 - k) * 40 * px;
    for (const [dx, dy, fill] of [[.07, .08, MAROON], [0, 0, i === words.lines.length - 1 && i ? MARIGOLD : CREAM]]) text(g, line, m + dx * words.size, y + dy * words.size, words.size, fill, { weight: 400, face: TITLE });
  });
  g.restore();
  tag(g, b.title, m, from - (s.wide ? 58 : 40) * px, (s.wide ? 24 : 18) * px, MARIGOLD, INK);
  const sample = sampleTag(g, w - 14 * px, s.head + 44 * px, 13 * px, true);
  bug(g, s, s.t);
  return { sample };
}

function rays(g, x, y, reach, colour) {
  g.fillStyle = colour;
  for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, reach, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.fill(); }
}
// The channel's cube, with its initials.
function cube(g, x, y, r) {
  const face = (points, fill) => { g.beginPath(); points.forEach(([a, b], i) => (i ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r))); g.closePath(); g.fillStyle = fill; g.fill(); };
  face([[-1, -.5], [0, -1], [1, -.5], [0, 0]], '#ffd56e');
  face([[-1, -.5], [0, 0], [0, 1], [-1, .5]], MARIGOLD);
  face([[1, -.5], [0, 0], [0, 1], [1, .5]], '#c4861f');
  text(g, 'GD', x - r * .5, y + r * .26, r * .5, MAROON, { weight: 900, align: 'center' });
}
function titleCard(g, s) {
  const { w, px, top, bottom } = s, high = bottom - top, cx = s.wide ? w * .38 : w / 2;
  font(g, 100, 400, TITLE);
  const size = s.wide ? Math.min(w * .09, high * .24, 100 * w * .48 / g.measureText('Ghar Darshan').width) : w * .2;
  const y = top + (s.wide ? high * .34 : high * .24);
  const art = layer(`title ${w}x${s.h}`, w, s.h, c => {
    haveli(c, w, s.h, s.unit);
    rays(c, cx, y, Math.max(w, s.h), 'rgba(245,182,63,.1)');
    glow(c, cx, y, size * 4, 'rgba(255,196,92,.4)');
    toran(c, w, s.head + 2 * px, s.unit);
    cube(c, cx, y - size * (s.wide ? 1.15 : 1.05), size * .36);
    const stack = s.wide ? ['Ghar Darshan'] : ['Ghar', 'Darshan'];
    stack.forEach((line, i) => {
      const at = y + (s.wide ? 0 : i * size * 1.12);
      text(c, line, cx + size * .06, at + size * .07, size, '#3a0f18', { weight: 400, face: TITLE, align: 'center' });
      text(c, line, cx, at, size, MARIGOLD, { weight: 400, face: TITLE, align: 'center' });
    });
    const sub = Math.max(18 * px, size * (s.wide ? .32 : .22));
    text(c, 'The news from your own home', cx, y + size * (s.wide ? .95 : 2.05), sub, CREAM, { weight: 700, align: 'center', max: w * .92 });
  });
  g.drawImage(art, 0, 0);
  // Tara, saying good evening.
  const tall = s.wide ? high * .92 : Math.min(high * .48, bottom - y - size * 2.05 - 30 * px);
  const talking = s.f.big.talking === 'tara';
  stand(g, 'tara', s.wide ? w * .78 : cx, bottom, tall, 84, mood('tara', s.t, talking, s.still));
  g.fillStyle = NIGHT; g.fillRect(0, bottom, w, s.h - bottom);
  bug(g, s, s.t);
  return {};
}

// The title card on the way into a part.
function bumper(g, s) {
  const { w, f, px, top, bottom } = s, b = f.big, programme = programmeFor(b.show);
  if (!b.words) {
    // Quiet news: only the lamp, and no sound.
    g.fillStyle = '#120e24'; g.fillRect(0, 0, w, s.h);
    glow(g, w / 2, (top + bottom) / 2, Math.min(w, s.h) * .6, 'rgba(255,190,110,.22)');
    return {};
  }
  const red = b.id === 'justin', accent = red ? '#a3182f' : programme?.accent ?? '#7d1f2b';
  const cx = w / 2, cy = (top + bottom) / 2;
  const art = layer(`bumper ${b.words} ${w}x${s.h}`, w, s.h, c => {
    shade(c, 0, 0, w, s.h, accent, NIGHT);
    rays(c, cx, cy, Math.max(w, s.h), 'rgba(251,241,218,.07)');
    glow(c, cx, cy, Math.min(w, s.h) * .7, 'rgba(255,214,130,.25)');
    toran(c, w, s.head + 2 * px, s.unit);
  });
  g.drawImage(art, 0, 0);
  const k = s.still ? 1 : settle(s.t / .4);
  const words = fit(g, b.words, w * .86, 2, Math.min(w * .17, (bottom - top) * .24), 400, TITLE), lead = words.size * 1.15;
  g.save(); g.translate(cx, cy); g.scale(.7 + .3 * k, .7 + .3 * k); g.globalAlpha = clamp(s.still ? 1 : s.t * 6);
  words.lines.forEach((line, i) => {
    const y = (i - (words.lines.length - 1) / 2) * lead;
    text(g, line, words.size * .06, y + words.size * .07, words.size, 'rgba(20,6,20,.7)', { weight: 400, face: TITLE, align: 'center' });
    text(g, line, 0, y, words.size, CREAM, { weight: 400, face: TITLE, align: 'center' });
  });
  const half = words.lines.length * lead / 2;
  g.fillStyle = MARIGOLD; g.fillRect(-w * .12, half + 6 * px, w * .24, 5 * px);
  cube(g, 0, -half - words.size * .55, words.size * .32);
  g.restore();
  return {};
}

// ---- the picture round ----
function table(c, w, h) {
  const plank = Math.max(w, h) / 9;
  for (let i = 0, y = 0; y < h; i++, y += plank) {
    c.fillStyle = i % 2 ? '#6b3a22' : '#77432a'; c.fillRect(0, y, w, plank);
    c.fillStyle = 'rgba(30,10,5,.45)'; c.fillRect(0, y + plank - plank * .03, w, plank * .03);
    c.strokeStyle = 'rgba(255,214,150,.09)'; c.lineWidth = plank * .015;
    for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(0, y + plank * k / 5); c.bezierCurveTo(w * .3, y + plank * (k + .6) / 5, w * .6, y + plank * (k - .6) / 5, w, y + plank * k / 5); c.stroke(); }
  }
  glow(c, w * .5, h * .4, Math.max(w, h) * .6, 'rgba(255,200,120,.28)');
  shade(c, 0, h * .7, w, h * .3, 'rgba(20,8,20,0)', 'rgba(20,8,20,.7)');
}
// One print: the photograph on its paper, its caption under it, and where it says it is a sample.
function printArt(s, print, wide, high) {
  const picture = img(print.photo), pad = wide * .12;
  return layer(`print ${print.photo} ${Math.round(wide)}x${Math.round(high)} ${Boolean(picture)}`, wide + 2 * pad, high + 2 * pad, c => {
    const rim = wide * .035, cap = Math.max(20 * s.px, Math.min(high * .1, wide * .072));
    const foot = cap * 2.3;
    c.translate(pad, pad);
    shadowed(c, pad * .6, pad * .25, () => { c.fillStyle = CREAM; c.fillRect(0, 0, wide, high); });
    shot(c, print.photo, rim, rim, wide - 2 * rim, high - rim - foot);
    sampleTag(c, wide - rim - 8 * s.px, high - foot - 8 * s.px, 13 * s.px, true);
    const words = fit(c, print.title, wide - 4 * rim, 1, cap);
    text(c, words.lines[0], wide / 2, high - foot / 2, words.size, INK, { weight: 800, align: 'center' });
    c.fillStyle = 'rgba(255,214,130,.8)'; c.save(); c.translate(wide / 2, 0); c.rotate(-.03); c.fillRect(-wide * .1, -rim * .9, wide * .2, rim * 1.9); c.restore();
  });
}
// Where each print comes to rest: a little to one side of the last, so the ones under it still show.
const LAND = [[-1, -.8, -.085], [1, -.25, .065], [-.75, .5, -.045], [.45, .85, .038]];
function round(g, s) {
  const { w, f, px, top, bottom } = s, b = f.big, high = bottom - top;
  const head = (s.wide ? 24 : 18) * px;
  const r = s.wide ? Math.min(high * .15, 92 * px) : Math.min(w * .12, 58 * px);
  const skip = s.wide ? head * 2.4 : r * 2.5;
  const room = high - skip, phone = !s.wide && w / px < 600;
  // On a phone a print is as wide as the screen allows and as tall as the room under Tara, less what its tilt takes.
  const wide = s.wide ? Math.min(w * .4, room * .9 * 1.18) : phone ? Math.min(w * .86, room * 1.2) : Math.min(w * .84, room * .66 * 1.08);
  const tall = s.wide ? wide / 1.18 : phone ? Math.min(room - wide * .09 - 4 * px, wide * 1.18) : wide / 1.08;
  const spreadX = Math.max(0, (w - wide) / 2 - (s.wide ? r * 2.2 : 14 * px)), spreadY = Math.max(0, (room - tall) / 2 - (phone ? wide * .045 : 10 * px));
  const cx = w / 2, cy = top + skip + room / 2;
  const place = i => { const [dx, dy, turn] = LAND[i % LAND.length]; return { x: cx + dx * spreadX * .8, y: cy + dy * spreadY * .8, turn }; };
  const put = (c, i, k, dim) => {
    const { x, y, turn } = place(i), sheet = printArt(s, b.prints[i], wide, tall);
    c.save(); c.translate(Math.round(x), Math.round(y - (1 - k) * high * .5)); c.rotate(turn + (1 - k) * .4); c.scale(1 + (1 - k) * .3, 1 + (1 - k) * .3);
    c.drawImage(sheet, -sheet.width / 2, -sheet.height / 2);
    // The older prints are dimmed, so the eye goes to the one being told.
    if (dim) { c.fillStyle = 'rgba(30,12,10,.34)'; c.fillRect(-wide / 2, -tall / 2, wide, tall); }
    c.restore();
  };
  // The table with the first `n` prints lying on it, the last of them bright if `lit`.
  const pile = (n, lit) => layer(`table ${w}x${s.h} ${n} ${lit} ${b.prints.slice(0, n).map(p => `${p.photo}${Boolean(img(p.photo))}`)}`, w, s.h, c => {
    table(c, w, bottom);
    for (let i = 0; i < n; i++) put(c, i, 1, !(lit && i === n - 1));
    c.fillStyle = NIGHT; c.fillRect(0, bottom, w, s.h - bottom);
    tag(c, b.title, (s.wide ? 24 : 12) * px, top, head, MAROON);
  });
  const count = b.prints.length, k = s.still ? 1 : out(f.beatT / .42);
  g.drawImage(k < 1 ? pile(count - 1, false) : pile(count, true), 0, 0);
  if (k < 1) put(g, count - 1, k, false);
  const last = place(count - 1), photo = { x: last.x - wide / 2, y: last.y - tall / 2, w: wide, h: tall };
  // Tara at the edge of the table.
  window_(g, w - r * 1.5, s.wide ? bottom - r * 1.5 : top + r * 1.15, r, s.t, b.talking === 'tara', s.still);
  bug(g, s, s.t);
  return { photo };
}

// ---- the family weather ----
// From Natural Earth's public-domain outlines (India as India draws it), simplified and squared to a unit box, so the
// pixel map is still the real shape of each country and the pins are where the cities are.
const INDIA = [[0.377, 0.127], [0.4, 0.149], [0.36, 0.156], [0.372, 0.198], [0.444, 0.236], [0.413, 0.284], [0.598, 0.362], [0.668, 0.369], [0.671, 0.315], [0.687, 0.309], [0.703, 0.353], [0.792, 0.354], [0.799, 0.337], [0.782, 0.318], [0.814, 0.318], [0.879, 0.267], [0.935, 0.268], [0.934, 0.298], [0.967, 0.313], [0.951, 0.326], [0.96, 0.344], [0.928, 0.338], [0.896, 0.36], [0.864, 0.455], [0.838, 0.448], [0.824, 0.521], [0.804, 0.461], [0.783, 0.487], [0.768, 0.463], [0.811, 0.418], [0.726, 0.406], [0.721, 0.374], [0.711, 0.382], [0.68, 0.36], [0.671, 0.387], [0.699, 0.406], [0.669, 0.428], [0.691, 0.441], [0.703, 0.533], [0.691, 0.534], [0.689, 0.512], [0.676, 0.535], [0.665, 0.505], [0.673, 0.516], [0.633, 0.543], [0.637, 0.564], [0.618, 0.589], [0.58, 0.596], [0.488, 0.688], [0.486, 0.707], [0.421, 0.737], [0.407, 0.923], [0.389, 0.925], [0.377, 0.952], [0.394, 0.963], [0.361, 0.965], [0.332, 1.0], [0.301, 0.971], [0.202, 0.724], [0.177, 0.594], [0.186, 0.562], [0.174, 0.541], [0.192, 0.528], [0.172, 0.52], [0.185, 0.51], [0.161, 0.51], [0.159, 0.547], [0.116, 0.564], [0.058, 0.509], [0.098, 0.5], [0.108, 0.481], [0.079, 0.493], [0.042, 0.47], [0.054, 0.455], [0.033, 0.464], [0.052, 0.439], [0.127, 0.436], [0.077, 0.343], [0.103, 0.312], [0.152, 0.314], [0.241, 0.206], [0.238, 0.18], [0.263, 0.165], [0.208, 0.136], [0.202, 0.087], [0.224, 0.067], [0.172, 0.04], [0.175, 0.027], [0.241, 0.0], [0.333, 0.054], [0.412, 0.042], [0.414, 0.082], [0.377, 0.106]];
const BRITAIN = [[0.615, 0.809], [0.555, 0.834], [0.535, 0.809], [0.505, 0.816], [0.519, 0.802], [0.499, 0.789], [0.46, 0.811], [0.468, 0.788], [0.444, 0.801], [0.435, 0.781], [0.528, 0.702], [0.519, 0.658], [0.473, 0.674], [0.512, 0.625], [0.612, 0.609], [0.585, 0.585], [0.606, 0.506], [0.582, 0.527], [0.549, 0.475], [0.59, 0.422], [0.523, 0.446], [0.497, 0.43], [0.498, 0.456], [0.466, 0.435], [0.466, 0.462], [0.446, 0.433], [0.482, 0.362], [0.464, 0.313], [0.492, 0.312], [0.467, 0.306], [0.473, 0.28], [0.458, 0.319], [0.434, 0.305], [0.462, 0.272], [0.426, 0.301], [0.435, 0.329], [0.403, 0.383], [0.418, 0.266], [0.457, 0.222], [0.411, 0.247], [0.388, 0.23], [0.42, 0.224], [0.373, 0.22], [0.429, 0.177], [0.41, 0.171], [0.427, 0.152], [0.407, 0.155], [0.426, 0.14], [0.402, 0.148], [0.4, 0.122], [0.422, 0.127], [0.402, 0.093], [0.452, 0.093], [0.426, 0.064], [0.43, 0.044], [0.461, 0.048], [0.445, 0.033], [0.457, 0.001], [0.491, 0.022], [0.591, 0.0], [0.524, 0.089], [0.498, 0.084], [0.539, 0.09], [0.496, 0.119], [0.524, 0.11], [0.507, 0.132], [0.564, 0.106], [0.671, 0.118], [0.625, 0.236], [0.57, 0.262], [0.6, 0.251], [0.621, 0.272], [0.569, 0.301], [0.535, 0.292], [0.65, 0.314], [0.685, 0.352], [0.714, 0.462], [0.79, 0.522], [0.804, 0.584], [0.746, 0.569], [0.81, 0.601], [0.819, 0.633], [0.796, 0.663], [0.821, 0.676], [0.834, 0.653], [0.881, 0.658], [0.913, 0.693], [0.902, 0.756], [0.821, 0.828], [0.891, 0.835], [0.889, 0.863], [0.813, 0.909], [0.696, 0.89], [0.706, 0.903], [0.629, 0.935], [0.601, 0.911], [0.56, 0.917], [0.547, 0.97], [0.511, 0.942], [0.444, 1.0], [0.409, 0.989], [0.509, 0.858], [0.59, 0.858]];
const IRELAND = [[0.304, 0.411], [0.242, 0.481], [0.299, 0.521], [0.32, 0.487], [0.346, 0.53], [0.381, 0.533], [0.363, 0.542], [0.389, 0.655], [0.365, 0.742], [0.326, 0.751], [0.321, 0.732], [0.252, 0.785], [0.224, 0.778], [0.217, 0.81], [0.13, 0.829], [0.156, 0.797], [0.107, 0.812], [0.146, 0.779], [0.109, 0.795], [0.091, 0.778], [0.134, 0.747], [0.087, 0.744], [0.136, 0.736], [0.121, 0.717], [0.142, 0.699], [0.202, 0.687], [0.122, 0.701], [0.193, 0.624], [0.106, 0.602], [0.148, 0.55], [0.122, 0.548], [0.11, 0.507], [0.219, 0.511], [0.208, 0.493], [0.245, 0.46], [0.199, 0.455], [0.231, 0.439], [0.234, 0.401], [0.267, 0.39], [0.273, 0.408], [0.277, 0.388], [0.276, 0.424], [0.295, 0.375], [0.325, 0.392]];
const NORTHERN_IRELAND = [[0.304, 0.411], [0.382, 0.395], [0.41, 0.443], [0.395, 0.465], [0.418, 0.456], [0.427, 0.479], [0.422, 0.496], [0.409, 0.468], [0.417, 0.503], [0.383, 0.531], [0.346, 0.53], [0.32, 0.487], [0.3, 0.521], [0.263, 0.51], [0.242, 0.481]];
const PIN = { London: [0.786, 0.821], Delhi: [0.323, 0.291] };
// Painted small and shown large, so the edges are square like everything else in the house.
function land(g, shape, x, y, size, grain, fill, edge) {
  const n = Math.ceil(size / grain) + 4, small = layer(`land ${shape.length} ${n} ${fill}`, n, n, c => {
    const path = () => { c.beginPath(); shape.forEach(([a, b], i) => c.lineTo(2 + a * (n - 4), 2 + b * (n - 4))); c.closePath(); };
    path(); c.lineWidth = 2.6; c.strokeStyle = edge; c.stroke(); c.fillStyle = fill; c.fill();
  });
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(small, x - 2 * grain, y - 2 * grain, n * grain, n * grain); g.restore();
}
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function cloud(g, x, y, r, fill) { for (const [dx, dy, k] of [[-1, .2, .62], [0, -.25, .9], [1.05, .15, .68], [0, .35, .75]]) disc(g, x + dx * r, y + dy * r, r * k, fill); }
function samosa(g, x, y, r, turn) {
  g.save(); g.translate(x, y); g.rotate(turn);
  g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * .5, -r * .1, r, r * .7); g.quadraticCurveTo(0, r * .95, -r, r * .7); g.quadraticCurveTo(-r * .5, -r * .1, 0, -r);
  g.fillStyle = '#e8a33a'; g.fill(); g.lineWidth = r * .16; g.strokeStyle = '#8a4e1c'; g.stroke();
  for (let i = -2; i <= 2; i++) disc(g, i * r * .28, r * .6 - Math.abs(i) * r * .03, r * .08, '#8a4e1c');
  g.restore();
}
const SKY = {
  sun(g, x, y, r, t) {
    glow(g, x, y, r * 2.4, 'rgba(255,200,80,.6)');
    g.save(); g.translate(x, y); g.rotate(t * .3);
    g.fillStyle = '#ffd45a';
    for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.fillRect(-r * .1, r * 1.12, r * .2, r * .46); }
    g.restore();
    disc(g, x, y, r, '#ffc22e'); disc(g, x - r * .2, y - r * .22, r * .62, '#ffd45a');
    // Pleased with itself.
    for (const d of [-1, 1]) disc(g, x + d * r * .32, y - r * .1, r * .09, '#7a3b2a');
    g.strokeStyle = '#7a3b2a'; g.lineWidth = r * .09; g.beginPath(); g.arc(x, y + r * .1, r * .36, .3, Math.PI - .3); g.stroke();
  },
  wind(g, x, y, r, t) {
    g.strokeStyle = CREAM; g.lineWidth = r * .14; g.lineCap = 'round';
    for (const [dy, len, k] of [[-.6, 2.2, 0], [0, 2.8, 1], [.6, 1.8, 2]]) {
      const slide = Math.sin(t * 2 + k) * r * .2;
      g.beginPath(); g.moveTo(x - r * 1.6 + slide, y + dy * r); g.lineTo(x - r * 1.6 + len * r * .7 + slide, y + dy * r); g.arc(x - r * 1.6 + len * r * .7 + slide, y + dy * r - r * .22, r * .22, Math.PI / 2, -Math.PI, true); g.stroke();
    }
    g.save(); g.translate(x + r * 1.1, y - r * .5); g.rotate(.4 + Math.sin(t * 3) * .12);
    for (const [pts, fill] of [[[[0, -1], [.75, 0], [0, 1]], '#e8517a'], [[[0, -1], [-.75, 0], [0, 1]], '#6fc3ff']]) { g.beginPath(); pts.forEach(([a, b]) => g.lineTo(a * r * .8, b * r * .95)); g.fillStyle = fill; g.fill(); }
    g.strokeStyle = CREAM; g.lineWidth = r * .08; g.beginPath(); g.moveTo(0, r * .95); g.bezierCurveTo(r * .5, r * 1.3, -r * .4, r * 1.6, r * .1, r * 2); g.stroke();
    g.restore();
  },
  rain(g, x, y, r, t) {
    g.strokeStyle = '#8fd0ff'; g.lineWidth = r * .12; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const k = (t * 1.6 + i * .37) % 1, a = x - r * 1.5 + i * r * .38, b = y + r * .7 + k * r * 1.5; g.beginPath(); g.moveTo(a, b); g.lineTo(a - r * .12, b + r * .3); g.stroke(); }
    cloud(g, x, y, r, '#dfe4f2'); cloud(g, x + r * .2, y + r * .16, r * .78, '#b9c1dc');
    // A chance of samosas.
    for (const [dx, k] of [[-.7, 0], [.85, .55]]) { const fall = (t * .5 + k) % 1; samosa(g, x + dx * r, y + r * (1.15 + fall * .9), r * .36, Math.sin(t * 2 + k * 9) * .5); }
  },
};
// A little window of daytime sky on the night map.
function today(g, x, y, r, size) {
  // The word is along the top, so the clocks below never hide it.
  const half = r * 2, up = r * 1.7, down = r * 1.75, label = size * 1.7;
  box(g, x - half - 3, y - up - label, 2 * half + 6, up + label + down + 3, r * .5, CREAM);
  box(g, x - half, y - up, 2 * half, up + down, r * .4, '#6fc0e4');
  text(g, 'Today', x, y - up - label / 2 + 2, size, INK, { weight: 800, align: 'center' });
  return { x: x - half - 3, y: y - up - label, w: 2 * half + 6, h: up + label + down + 3 };
}
function weather(g, s) {
  const { w, f, px, top, bottom, t } = s, b = f.big, tickerH = 34 * px, floor = bottom - tickerH, high = floor - top;
  // London up and to the left, Delhi down and to the right, however the screen is turned.
  const size = s.wide ? Math.min(high * .74, w * .26) : Math.min(w * .52, high * .42);
  const spots = s.wide
    ? { London: { x: w * .2, y: top + high * .09 }, Delhi: { x: w * .58, y: top + high * .2 } }
    : { London: { x: w * .03, y: top + high * .1 }, Delhi: { x: w * .47, y: top + high * .52 } };
  const dot = Object.fromEntries(['London', 'Delhi'].map(c => [c, { x: spots[c].x + size * PIN[c][0], y: spots[c].y + size * PIN[c][1] }]));
  const [delhi, london] = b.cities;
  const art = layer(`map ${w}x${s.h} ${delhi.time} ${london.time}`, w, s.h, c => {
    // The sea, lit by day or night over each half.
    const sea = s.wide ? c.createLinearGradient(w * .25, 0, w * .75, 0) : c.createLinearGradient(0, top + high * .25, 0, top + high * .75);
    sea.addColorStop(0, london.night ? '#1d2358' : '#4a9ec4'); sea.addColorStop(1, delhi.night ? '#1d2358' : '#4a9ec4');
    c.fillStyle = sea; c.fillRect(0, 0, w, s.h);
    c.fillStyle = 'rgba(251,241,218,.14)';
    for (let i = 0; i < 90; i++) { const a = Math.abs(Math.sin(i * 91.7) * 4375) % 1, d = Math.abs(Math.sin(i * 47.3) * 9631) % 1; c.fillRect(a * w, d * floor, 14 * px, 2 * px); }
    for (const city of b.cities) if (city.night) {
      const at = dot[city.city];
      for (let i = 0; i < 26; i++) disc(c, at.x + (Math.abs(Math.sin(i * 12.9 + at.x) * 4375) % 1 - .5) * size * 1.5, at.y + (Math.abs(Math.sin(i * 78.2 + at.y) * 9631) % 1 - .6) * size * 1.5, (i % 4 ? 1.3 : 2.4) * px, CREAM);
    }
    const green = night => (night ? ['#4f7d5a', '#c9b98a'] : ['#7fb04f', CREAM]);
    const grain = size / 52;
    land(c, BRITAIN, spots.London.x, spots.London.y, size, grain, ...green(london.night));
    land(c, IRELAND, spots.London.x, spots.London.y, size, grain, ...green(london.night));
    land(c, NORTHERN_IRELAND, spots.London.x, spots.London.y, size, grain, ...green(london.night));
    land(c, INDIA, spots.Delhi.x, spots.Delhi.y, size, grain, ...green(delhi.night));
    // The way between them.
    const mid = { x: (dot.London.x + dot.Delhi.x) / 2 + (s.wide ? 0 : size * .42), y: Math.min(dot.London.y, dot.Delhi.y) - size * (s.wide ? .5 : .05) };
    c.setLineDash([2 * px, 10 * px]); c.lineCap = 'round'; c.lineWidth = 5 * px; c.strokeStyle = MARIGOLD;
    c.beginPath(); c.moveTo(dot.London.x, dot.London.y); c.quadraticCurveTo(mid.x, mid.y, dot.Delhi.x, dot.Delhi.y); c.stroke();
    c.setLineDash([]);
    for (const at of Object.values(dot)) { disc(c, at.x, at.y, 9 * px, CREAM); disc(c, at.x, at.y, 5.5 * px, RED); }
    toran(c, w, s.head + 2 * px, s.unit);
  });
  g.drawImage(art, 0, 0);
  const still = s.still ? 1 : t, r = size * (s.wide ? .13 : .14);
  const where = s.wide
    ? { sun: ['Delhi', .2, -.62], wind: ['Delhi', -.62, -.3], rain: ['London', -.1, -.6] }
    : { sun: ['Delhi', .36, -.36], wind: ['Delhi', -.66, 0], rain: ['London', -.14, -.52] };
  let dayCard;
  for (const sky of b.skies) {
    const [city, dx, dy] = where[sky];
    const x = Math.min(dot[city].x + dx * size, w - r * 2 - 8 * px), y = Math.max(top + r * 1.6 + (sky === 'sun' ? 40 * px : 0), dot[city].y + dy * size);
    // A sun over a city where it is night is the day that has gone, and says so.
    if (sky === 'sun' && (city === 'Delhi' ? delhi : london).night) dayCard = today(g, x, y, r, (s.wide ? 22 : 18) * px);
    SKY[sky](g, x, y, r, still);
  }
  // Tara stands beside her map, the whole of her in the picture.
  const tall = s.wide ? high * .66 : Math.min(high * .26, w * .42);
  // Each city's name and its own clock.
  const label = (s.wide ? 24 : 18) * px;
  for (const city of b.cities) {
    const at = dot[city.city], str = `${city.city} ${city.time}`;
    font(g, label, 800);
    // Upright, Delhi's name stops short of where Tara stands.
    const wide = g.measureText(str).width + label * 2.6, end = !s.wide && city.city === 'Delhi' ? w - tall * .8 : w - 8 * px;
    const x = Math.max(8 * px, Math.min(end - wide, at.x - wide / 2)), y = at.y + 16 * px;
    box(g, x, y, wide, label * 1.8, label * .9, b.city === city.city ? MARIGOLD : CREAM);
    if (city.night) { disc(g, x + label, y + label * .9, label * .48, '#3a3f7a'); disc(g, x + label * 1.2, y + label * .72, label * .4, b.city === city.city ? MARIGOLD : CREAM); }
    else disc(g, x + label, y + label * .9, label * .44, '#e8821e');
    text(g, str, x + label * 1.9, y + label * .94, label, INK, { weight: 800 });
  }
  // The photograph, pinned by the city being told.
  let sample;
  if (b.photo && b.city) {
    const wide = s.wide ? Math.min(w * .2, high * .48) : Math.min(w * .43, high * (w / px > 600 ? .34 : .48)), tall = wide * .8;
    const at = s.wide
      ? b.city === 'London' ? { x: wide / 2 + 20 * px, y: top + high * .62 } : { x: w * .57, y: top + high * .72 }
      : b.city === 'London' ? { x: w - wide / 2 - 14 * px, y: top + high * .19 } : { x: wide / 2 + 12 * px, y: top + high * .81 };
    const picture = img(b.photo), k = s.still ? 1 : settle(f.beatT / .4);
    const sheet = layer(`pin ${b.photo} ${Math.round(wide)} ${Boolean(picture)}`, wide * 1.2, tall * 1.2, c => {
      const pad = wide * .1, rim = wide * .035;
      c.translate(pad, tall * .1);
      shadowed(c, pad * .6, pad * .25, () => { c.fillStyle = CREAM; c.fillRect(0, 0, wide, tall); });
      shot(c, b.photo, rim, rim, wide - 2 * rim, tall - 2 * rim);
      sampleTag(c, wide - rim - 6 * px, tall - rim - 6 * px, 13 * px, true);
      disc(c, wide / 2, rim * .4, rim, RED);
    });
    g.save(); g.translate(at.x, at.y); g.rotate(b.city === 'London' ? .05 : -.05); g.scale(.6 + .4 * k, .6 + .4 * k);
    g.drawImage(sheet, -sheet.width / 2, -sheet.height / 2);
    g.restore();
    sample = { x: at.x - wide / 2, y: at.y - tall / 2, w: wide, h: tall };
  }
  tag(g, b.title, (s.wide ? 24 : 12) * px, top, label, MAROON);
  stand(g, 'tara', w - tall * .42, floor, tall, 82, mood('tara', t, b.talking === 'tara', s.still));
  bug(g, s, t);
  return { photo: sample, today: dayCard };
}

// ---- the letters: everything still ----
function letters(g, s) {
  const { w, f, px, top, bottom } = s, b = f.big, high = bottom - top, picture = img(b.photo);
  const paper = s.wide
    ? { x: w * .04, y: top + high * .02, w: w * .48, h: high * .92 }
    : { x: 16 * px, y: top + 4 * px, w: w - 32 * px, h: high * .46 };
  const lamp = { x: s.wide ? w * .92 : w * .84, y: top + high * (s.wide ? .1 : .38) };
  const dark = layer(`lamp ${w}x${s.h}`, w, s.h, c => {
    shade(c, 0, 0, w, s.h, '#1c1330', '#0d0a1c');
    glow(c, lamp.x, lamp.y + high * .1, Math.max(w, high) * .7, 'rgba(255,178,90,.34)');
  });
  g.drawImage(dark, 0, 0);
  // The letters come up slowly out of the dark.
  const art = layer(`letters ${b.photo} ${w}x${s.h} ${Boolean(picture)}`, w, s.h, c => {
    const rim = 8 * px;
    c.translate(paper.x + paper.w / 2, paper.y + paper.h / 2); c.rotate(-.025);
    shadowed(c, 30 * px, 12 * px, () => { c.fillStyle = '#e9dcc0'; c.fillRect(-paper.w / 2, -paper.h / 2, paper.w, paper.h); });
    shot(c, b.photo, -paper.w / 2 + rim, -paper.h / 2 + rim, paper.w - 2 * rim, paper.h - 2 * rim);
    c.fillStyle = 'rgba(70,35,10,.18)'; c.fillRect(-paper.w / 2, -paper.h / 2, paper.w, paper.h);
    sampleTag(c, paper.w / 2 - rim - 8 * px, paper.h / 2 - rim - 8 * px, 13 * px, true);
  });
  g.save(); g.globalAlpha = s.still ? 1 : clamp(s.t / 3); g.drawImage(art, 0, 0); g.restore();

  // Their words, large. This is the caption, so it holds still once it is up.
  const speaker = b.by, room = s.wide
    ? { x: w * .56, y: top, w: w * .4, h: high }
    : { x: 20 * px, y: paper.y + paper.h + 18 * px, w: w - 40 * px, h: bottom - paper.y - paper.h - 18 * px };
  const r = Math.min(s.wide ? 62 * px : Math.max(38 * px, w * .065), room.h * .16);
  const name = speaker === 'tara' ? 'Tara' : b.who.name;
  const most = s.wide ? 46 * px : Math.max(32 * px, w * .064);
  let words = fit(g, b.words, room.w, 8, most, 600);
  while (words.lines.length * words.size * 1.3 > room.h - r * 2.6 && words.size > 18 * px) words = fit(g, b.words, room.w, 8, words.size * .93, 600);
  const block = r * 2.5 + words.lines.length * words.size * 1.3;
  const y = room.y + Math.max(0, (room.h - block) / 2);
  g.save(); g.globalAlpha = s.still ? 1 : clamp(f.beatT / .8);
  g.save(); g.beginPath(); g.arc(room.x + r, y + r, r, 0, 7); g.clip();
  g.fillStyle = '#4a2c48'; g.fillRect(room.x, y, 2 * r, 2 * r);
  stand(g, speaker === 'tara' ? 'tara' : b.who.id, room.x + r, y + r * 2.15, r * 2.05, 58, { pose: 'stand', frame: 0 });
  g.restore();
  g.strokeStyle = '#d9a02e'; g.lineWidth = 3 * px; g.beginPath(); g.arc(room.x + r, y + r, r, 0, 7); g.stroke();
  text(g, name, room.x + r * 2.4, y + r, Math.max(18 * px, r * .5), MARIGOLD, { weight: 800 });
  words.lines.forEach((line, i) => text(g, line, room.x, y + r * 2.5 + (i + .5) * words.size * 1.3, words.size, speaker === 'tara' ? '#d9cdb6' : CREAM, { weight: 600 }));
  g.restore();
  return { person: { x: room.x, y, w: 2 * r, h: 2 * r }, photo: paper };
}

// ---- your turn: Tara waits high up, where the panel over the picture does not reach ----
function turn(g, s) {
  const { w, px, top, bottom } = s, high = bottom - top;
  const size = s.wide ? Math.min(w * .062, high * .17) : w * .135;
  // Upright, she leans out of an arched window under the title; wide, she stands to one side of the panel.
  const win = s.wide ? null : { w: Math.min(w * .6, high * .42), y: top + size * 1.75, h: high * .4 };
  const art = layer(`turn ${w}x${s.h}`, w, s.h, c => {
    haveli(c, w, s.h, s.unit, s.head + 2 * px);
    rays(c, w / 2, top + size, Math.max(w, s.h), 'rgba(245,182,63,.08)');
    if (!win) return;
    shadowed(c, 20 * px, 8 * px, () => { arch(c, (w - win.w) / 2, win.y, win.w, win.h); c.fillStyle = MARIGOLD; c.fill(); });
    arch(c, (w - win.w) / 2 + 8 * px, win.y + 12 * px, win.w - 16 * px, win.h - 20 * px);
    const wall = c.createLinearGradient(0, win.y, 0, win.y + win.h);
    wall.addColorStop(0, '#c4623a'); wall.addColorStop(1, '#5a1e38');
    c.fillStyle = wall; c.fill();
  });
  g.drawImage(art, 0, 0);
  const look = mood('tara', s.t, s.f.big.talking === 'tara', s.still);
  if (win) {
    g.save(); arch(g, (w - win.w) / 2 + 8 * px, win.y + 12 * px, win.w - 16 * px, win.h - 20 * px); g.clip();
    stand(g, 'tara', w / 2, win.y + win.h - 8 * px, Math.min(win.h * .9, win.w * 1.05), 62, look);
    g.restore();
  } else stand(g, 'tara', w * .14, bottom, high * .66, 84, look);
  bug(g, s, s.t);
  return {};
}

// ---- good news, told with their yes ----
// The photograph whole, the stamp under it, and then who it is and what they said. Nothing lies on the hands or
// the face.
function justin(g, s) {
  const { w, f, px, top, bottom, t } = s, b = f.big, who = b.who;
  const floor = bottom - 34 * px, high = floor - top, m = (s.wide ? 24 : 12) * px;
  const picture = img(b.photo), ratio = picture ? picture.width / picture.height : 1.5;
  const stampSize = (s.wide ? 40 : 28) * px, stampRoom = stampSize * 2.5, tagRoom = (s.wide ? 46 : 36) * px;
  // Wide: the photograph on the left and them on the right. Upright: one above the other.
  const across = s.wide ? w * .56 : w - 2 * m, down = s.wide ? high - tagRoom - m : high - tagRoom - stampRoom - 150 * px;
  const pw = Math.max(80 * px, Math.min(across, down * ratio)), ph = pw / ratio;
  const photo = { x: s.wide ? m + (across - pw) / 2 : (w - pw) / 2, y: top + tagRoom + (s.wide ? (high - tagRoom - m - ph) / 2 : 0), w: pw, h: ph };
  const side = s.wide ? { x: m * 2 + across, y: top, w: w - across - 3 * m, h: high } : { x: m, y: photo.y + ph, w: w - 2 * m, h: floor - photo.y - ph };
  const art = layer(`justin ${b.photo} ${w}x${s.h} ${top} ${bottom} ${Boolean(picture)}`, w, s.h, c => {
    haveli(c, w, s.h, s.unit, s.head + 2 * px);
    const rim = 7 * px;
    shadowed(c, 18 * px, 8 * px, () => box(c, photo.x - rim, photo.y - rim, pw + 2 * rim, ph + 2 * rim, 12 * px, CREAM));
    shot(c, b.photo, photo.x, photo.y, pw, ph);
    sampleTag(c, photo.x + pw - 8 * px, photo.y + ph - 8 * px, 13 * px, true);
    tag(c, b.title, s.wide ? m : photo.x - rim, top, (s.wide ? 24 : 18) * px, RED);
  });
  g.drawImage(art, 0, 0);

  const stampY = s.wide ? top + stampRoom * .55 : side.y + stampRoom * .55;
  // Their face in a round window, and beside it what they sent.
  const noteSize = 18 * px, noteHigh = noteSize * 1.75;
  const room = { y: s.wide ? stampY + stampRoom * .55 : side.y + stampRoom, h: 0 };
  room.h = floor - room.y - noteHigh - 14 * px;
  const r = Math.max(30 * px, Math.min(s.wide ? side.w * .24 : w * .17, room.h * (s.wide ? .34 : .5)));
  const face = s.wide
    ? { x: side.x + side.w / 2, y: room.y + r }
    : { x: m + r * 1.1, y: room.y + room.h / 2 };
  const card = s.wide
    ? { x: side.x, y: face.y + r * 1.25, w: side.w, h: room.h - r * 2.25 }
    : { x: face.x + r * 1.3, y: room.y, w: w - face.x - r * 1.3 - m, h: room.h };
  g.save();
  g.fillStyle = MARIGOLD; g.beginPath(); g.arc(face.x, face.y, r * 1.08, 0, 7); g.fill();
  g.beginPath(); g.arc(face.x, face.y, r, 0, 7); g.clip();
  g.fillStyle = '#8e2f4c'; g.fillRect(face.x - r, face.y - r, 2 * r, 2 * r);
  stand(g, who.id, face.x, face.y + r * 1.12, r * 2.02, 58, mood(who.id, t, false, s.still, 'love'));
  g.restore();

  const quote = `“${b.words}”`, pad = 12 * px;
  let size = (s.wide ? 34 : 26) * px, said = fit(g, quote, card.w - 2 * pad, 4, size);
  while (said.lines.length * said.size * 1.25 + 40 * px > card.h && size > 18 * px) { size *= .93; said = fit(g, quote, card.w - 2 * pad, 4, size); }
  const cardHigh = said.lines.length * said.size * 1.25 + 44 * px, cardY = s.wide ? card.y : card.y + Math.max(0, (card.h - cardHigh) / 2);
  box(g, card.x, cardY, card.w, cardHigh, 14 * px, CREAM);
  text(g, who.name, card.x + pad, cardY + 18 * px, 18 * px, RED, { weight: 800 });
  said.lines.forEach((line, i) => text(g, line, card.x + pad, cardY + 34 * px + (i + .5) * said.size * 1.25, said.size, INK, { weight: 800 }));
  // How it came to be told.
  if (b.note) {
    font(g, noteSize, 600);
    const wide = Math.min(g.measureText(b.note).width + noteSize * 1.4, w - 2 * m), x = s.wide ? side.x + (side.w - wide) / 2 : (w - wide) / 2, y = floor - noteHigh - 8 * px;
    box(g, x, y, wide, noteHigh, noteHigh / 2, 'rgba(26,22,56,.86)');
    text(g, b.note, x + wide / 2, y + noteHigh / 2, noteSize, CREAM, { weight: 600, align: 'center', max: wide - noteSize });
  }
  // The stamp has a band of its own, clear of the hands and the face.
  const stampX = s.wide ? side.x + side.w / 2 : w / 2;
  if (b.stamp) {
    font(g, stampSize, 900);
    const fits = Math.min(1, (side.w - 16 * px) / (g.measureText(b.stamp.words).width + stampSize * 1.6));
    stamp(g, b.stamp.words, stampX, stampY, stampSize * fits, s.still ? 1 : clamp((t - b.stamp.after) / .35));
  }
  if (!s.still) confetti(g, w, floor, 5 * px, t);
  return { photo, person: { x: face.x - r, y: face.y - r, w: 2 * r, h: 2 * r }, stamp: { x: stampX - side.w / 2, y: stampY - stampSize, w: side.w, h: stampSize * 2 } };
}

const PAINT = { phone, live, teases, title: titleCard, bumper, round, weather, letters, turn, justin };
const TICKER = ['Ghar Darshan, the news from your own home', 'Seen something funny today? Tell everyone', 'A call home takes two minutes'].join('     •     ');

// The fonts the big titles use are not on any page until one is drawn, so ask for them once.
let asked = false;
export function drawShow(g, w, h, f) {
  if (!asked) { asked = true; document.fonts.load(`400 40px ${TITLE}`); }
  const px = f.px || 1, wide = w > h * 1.15, head = f.head ?? 0;
  const s = { w, h, f, px, wide, head, top: head + 14 * px, bottom: h - (f.foot ?? 0), t: f.t ?? 0, still: Boolean(f.still), unit: (wide ? 9 : 7) * px };
  g.save();
  g.imageSmoothingEnabled = true; g.textAlign = 'left';
  const boxes = PAINT[f.big.kind](g, s);
  if (f.big.ticker) {
    ticker(g, w, s.bottom - 34 * px, 34 * px, 9 * px, s.still ? 0 : s.t, TICKER, f.time);
    bug(g, s, s.t);
  }
  g.fillStyle = NIGHT; g.fillRect(0, s.bottom, w, h - s.bottom);
  g.restore();
  return boxes;
}
