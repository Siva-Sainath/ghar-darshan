// The news filmed inside the family's own house: their room behind, the sender standing in it, the photo as a
// snapshot beside them, and a little life in the air. Drawn on the same canvas as the rest of the news.
import { closeUp, LOOK } from '../art/people.js';
import { stageFor, roomSrc } from '../core/stage.js';
import { personFor } from './channel.js';
import { lookId } from './looks.js';

// What a story needs to be staged. `look` is whatever people have chosen to wear.
export function stageOf(story, family, { look = {}, name = id => id, pose } = {}) {
  const sprites = Object.fromEntries(Object.keys(family.sprites).map(id => [id, lookId(family.sprites[id], look[id])]));
  const at = stageFor(story, { home: family.home, sprites });
  const id = story.by && story.by !== 'desk' ? story.by : story.people?.find(p => p !== 'desk');
  const other = at.other && personFor(sprites[at.other] ?? at.other, name(at.other), 'stand');
  return { room: roomSrc(at.room), focus: at.focus, who: at.who && personFor(at.who, name(id), pose ?? at.pose), other };
}

const clamp = v => Math.max(0, Math.min(1, v));
const settle = v => 1 + 2.7 * (clamp(v) - 1) ** 3 + 1.7 * (clamp(v) - 1) ** 2;
// A number that looks random but is the same every frame.
const chance = (i, k) => Math.abs(Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1;

// The room, slowly pushed in on, and pixel sharp.
// `focus` is how far across the room to look, for screens too narrow to show all of it.
export function backdrop(g, room, w, h, t, dim = .16, focus = .5) {
  const zoom = 1.04 + .08 * clamp(t / 16), scale = Math.max(w / room.width, h / room.height) * zoom;
  const wide = room.width * scale, high = room.height * scale;
  g.save(); g.imageSmoothingEnabled = false;
  g.drawImage(room, Math.min(0, Math.max(w - wide, w / 2 - wide * focus)), Math.min(0, Math.max(h - high, h * .5 - high * .56)), wide, high);
  g.fillStyle = `rgba(26,22,56,${dim})`; g.fillRect(0, 0, w, h);
  g.restore();
}

// Warm motes rising through the lamplight.
export function air(g, w, h, u, t) {
  g.save();
  for (let i = 0; i < 22; i++) {
    const rise = (t * (.012 + chance(i, 1) * .02) + chance(i, 2)) % 1;
    const x = chance(i, 3) * w + Math.sin(t * .5 + i) * 2 * u, y = h * (1 - rise);
    g.globalAlpha = Math.sin(rise * Math.PI) * (.25 + .5 * chance(i, 4));
    g.fillStyle = '#ffdf9a'; g.fillRect(x, y, (.3 + chance(i, 5) * .5) * u, (.3 + chance(i, 5) * .5) * u);
  }
  g.restore();
}

// Good news gets thrown in the air.
export function confetti(g, w, h, u, t) {
  if (t > 3.2 || t < .2) return;
  g.save(); g.globalAlpha = clamp((3.2 - t) / .8);
  const colours = ['#ffc648', '#e8517a', '#8fd06a', '#6fc3ff', '#fff6e2'];
  for (let i = 0; i < 60; i++) {
    const s = t - .2, side = chance(i, 1) < .5 ? -1 : 1;
    const x = w / 2 + side * (chance(i, 2) * w * .5) * (1 - Math.exp(-s * 2.2)) + Math.sin(s * 6 + i) * u;
    const y = h * .5 - chance(i, 3) * h * .55 * (1 - Math.exp(-s * 3)) + s * s * h * .09;
    g.save(); g.translate(x, y); g.rotate(s * (3 + chance(i, 4) * 5) + i);
    g.fillStyle = colours[i % colours.length]; g.fillRect(-u * .7, -u * .35, u * 1.4, u * .7 * Math.abs(Math.cos(s * 5 + i)) + .2 * u);
    g.restore();
  }
  g.restore();
}

// The part of a drawing that has something in it, so it is known where on the screen somebody really is.
const bounds = new WeakMap();
function filled(art) {
  if (!bounds.has(art)) {
    const { width: w, height: h } = art, data = art.getContext('2d').getImageData(0, 0, w, h).data;
    let l = w, t = h, r = 0, b = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 24) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    bounds.set(art, { l, t, r, b });
  }
  return bounds.get(art);
}

// The whole person, feet on `floor`, `high` pixels for a grown-up. They step up into view, breathe and blink.
// Answers the box they stand in once they have settled, or null.
export function actor(g, who, x, floor, high, u, t, hidden) {
  if (!who || !LOOK[who.sprite]) return;
  const moving = who.pose !== 'stand', blink = !moving && (t + who.sprite.length * .7) % 3.4 < .14;
  const art = closeUp(who.sprite, moving ? Math.floor(t * 4) % 2 : 0, blink ? 'blink' : who.pose);
  const scale = high / 108, wide = art.width * scale, tall = art.height * scale;
  const up = (1 - settle((t - .1) / .55)) * high * .25, breath = Math.sin(t * 2.1) * high * .004;
  const has = filled(art), box = { x: x - wide / 2 + has.l * scale, y: floor - 118 * scale + has.t * scale, w: (has.r - has.l) * scale, h: (has.b - has.t) * scale };
  // Behind a full photograph nobody is drawn, but where they stand still places the message.
  if (hidden) return box;
  g.save();
  g.globalAlpha = clamp((t - .05) / .25);
  const lamp = g.createRadialGradient(x, floor - high * .55, 0, x, floor - high * .55, high * .7);
  lamp.addColorStop(0, 'rgba(255,208,140,.3)'); lamp.addColorStop(1, 'rgba(255,208,140,0)');
  g.fillStyle = lamp; g.fillRect(x - high * .7, floor - high * 1.25, high * 1.4, high * 1.4);
  g.imageSmoothingEnabled = false;
  g.shadowColor = 'rgba(14,6,30,.55)'; g.shadowBlur = 2.5 * u; g.shadowOffsetX = 1.2 * u;
  g.drawImage(art, x - wide / 2, floor - 118 * scale + up + breath, wide, tall);
  g.restore();
  return box;
}

// The print pinned beside them: its paper, and where the photograph itself sits on it, tilt and all.
function print(x, y, wide, t) {
  const side = wide * .04, high = wide * .68, foot = wide * .13, turn = .045 + Math.sin(t * 1.1) * .008;
  const off = (side - foot) / 2;
  return { x: x - Math.sin(turn) * off, y: y + Math.cos(turn) * off, w: wide - 2 * side, h: high - side, turn, side, foot, high };
}

// The photo, as something pinned up beside them. `font` sets the type. Answers its box, and where the photograph
// is on it, and where its label is. `hidden` when the photograph has been cut to and only the measure is wanted.
export function snapshot(g, img, x, y, wide, label, u, t, font, hidden) {
  const k = settle((t - .55) / .45), pin = print(x, y, wide, t);
  const { side: border, high, foot } = pin;
  const box = { x: x - wide / 2, y: y - (high + foot) / 2, w: wide, h: high + foot };
  // Where the label is once it has settled, tilt and all, so nothing else is put over it.
  let said;
  if (label) {
    font(g, foot * .48, 700);
    const across = g.measureText(label).width + foot * .3;
    said = { x: x - Math.sin(pin.turn) * high / 2 - across / 2, y: y + Math.cos(pin.turn) * high / 2 - foot / 2, w: across, h: foot };
  }
  if (t < .55 || hidden) return { box, pin, label: said };
  g.save();
  g.translate(x, y); g.rotate(pin.turn); g.scale(.6 + .4 * k, .6 + .4 * k);
  g.globalAlpha = clamp((t - .55) / .2);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 3 * u; g.shadowOffsetY = 1.4 * u;
  g.fillStyle = '#fbf1da'; g.fillRect(-wide / 2, -(high + foot) / 2, wide, high + foot);
  g.shadowColor = 'transparent';
  const ratio = Math.max(pin.w / img.width, pin.h / img.height);
  const sw = pin.w / ratio, sh = pin.h / ratio;
  g.imageSmoothingEnabled = true;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, -wide / 2 + border, -(high + foot) / 2 + border, pin.w, pin.h);
  if (label) { font(g, foot * .48, 700); g.fillStyle = '#4a1420'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 0, (high + foot) / 2 - foot / 2); }
  // A strip of tape holding it up.
  g.fillStyle = 'rgba(255,214,130,.75)'; g.fillRect(-wide * .12, -(high + foot) / 2 - wide * .025, wide * .24, wide * .06);
  g.restore();
  return { box, pin, label: said };
}

// The whole photograph at the size it has when it fills the picture, resampled once for each story. From then
// on each frame only copies the part that shows, pixel for pixel, which even a slow phone does easily.
let copy = null;
function screenCopy(img, w, h) {
  const k = Math.max(w / img.width, h / img.height) * 1.02;
  if (copy?.img !== img || copy.k !== k) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(img.width * k); c.height = Math.ceil(img.height * k);
    const to = c.getContext('2d');
    to.imageSmoothingQuality = 'high';
    to.drawImage(img, 0, 0, c.width, c.height);
    copy = { img, k, canvas: c };
  }
  return copy.canvas;
}

// The cut to their photograph: `by` goes from 0, pinned up, to 1, filling a picture `w` by `h`, and then it
// drifts slowly across for as long as `drift` counts. A quiet story does not grow: it comes through slowly instead.
// Answers the box the photograph is in.
export function cutTo(g, img, pin, w, h, by, drift, gentle) {
  const e = gentle ? 1 : by, mix = (a, b) => a + (b - a) * e;
  const at = { x: mix(pin.x, w / 2), y: mix(pin.y, h / 2), w: mix(pin.w, w), h: mix(pin.h, h) };
  const source = screenCopy(img, w, h), slow = clamp(drift / 14) * e;
  const ratio = Math.max(at.w / source.width, at.h / source.height, e);
  const sw = at.w / ratio, sh = at.h / ratio;
  // Across whichever way there is picture to spare.
  const along = axis => Math.min(axis / 2, w * .04) * slow;
  let sx = (source.width - sw) / 2 + along(source.width - sw), sy = (source.height - sh) / 2 + along(source.height - sh);
  g.save();
  if (gentle) g.globalAlpha = by;
  g.translate(at.x, at.y); g.rotate(pin.turn * (1 - e));
  if (e < 1) {
    const side = pin.side * (1 - e), foot = pin.foot * (1 - e);
    g.fillStyle = '#fbf1da'; g.fillRect(-at.w / 2 - side, -at.h / 2 - side, at.w + 2 * side, at.h + side + foot);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low';
  } else {
    sx = Math.round(sx); sy = Math.round(sy);
    g.imageSmoothingEnabled = false;
  }
  g.drawImage(source, sx, sy, sw, sh, -at.w / 2, -at.h / 2, at.w, at.h);
  g.restore();
  return { x: at.x - at.w / 2, y: at.y - at.h / 2, w: at.w, h: at.h };
}
