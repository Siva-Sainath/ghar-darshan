// What makes the family channel look like a channel: each programme's motif, the sender standing by the
// headline, and the line-up between shows. Drawn on the same canvas as the news.
import { LOOK, closeUp, W } from '../art/people.js';

const CREAM = '#fbf1da', MARIGOLD = '#f5b63f';

export function personFor(sprite, name, pose = 'stand') {
  return LOOK[sprite] ? { sprite, name, pose } : null;
}

// Head to waist, kept as hard pixels.
function figure(g, p, x, y, high, t) {
  const size = LOOK[p.sprite].size ?? 0, crop = 40, wide = high * W / crop;
  // A blink now and then, at a different moment for each person.
  const blink = p.pose === 'stand' && (t + p.sprite.length * .7) % 3.4 < .14;
  const moving = p.pose !== 'stand', art = closeUp(p.sprite, moving ? Math.floor(t * 4) % 2 : 0, blink ? 'blink' : p.pose);
  g.save(); g.imageSmoothingEnabled = false;
  g.drawImage(art, 0, size * 2, W * 2, crop * 2, x, y + Math.round(Math.sin(t * 2.2) * high * .008), wide, high);
  g.restore();
}

// A framed window with the sender in it, standing on `bottom`.
export function reporter(g, p, programme, left, bottom, high, u, t, font) {
  const plate = high * .2, wide = high * .82, top = bottom - high;
  const k = Math.min(1, Math.max(0, (t - .3) / .35)), x = left - (1 - k) * (left + wide);
  const accent = programme?.accent ?? '#7d1f2b';
  g.save();
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 2.4 * u; g.shadowOffsetY = u;
  g.fillStyle = CREAM; g.beginPath(); g.roundRect(x, top, wide, high, 1.6 * u); g.fill();
  g.shadowColor = 'transparent';
  const inner = .9 * u, body = high - plate - inner;
  const wall = g.createLinearGradient(0, top, 0, top + body);
  wall.addColorStop(0, accent); wall.addColorStop(1, '#1a1638');
  g.fillStyle = wall; g.fillRect(x + inner, top + inner, wide - 2 * inner, body);
  const tall = body * .94, across = tall * W / 40;
  figure(g, p, x + (wide - across) / 2, top + inner + body - tall, tall, t);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4a1420';
  font(g, plate * .58, 800); g.fillText(p.name, x + wide / 2, top + high - plate / 2, wide - 2 * inner);
  if (programme?.badge && t > .8) {
    g.translate(x + wide, top + plate * .5); g.rotate(.2);
    font(g, plate * .5, 800);
    const bw = g.measureText(programme.badge).width + plate * .6;
    g.fillStyle = MARIGOLD; g.beginPath(); g.roundRect(-bw / 2, -plate * .42, bw, plate * .84, plate * .2); g.fill();
    g.fillStyle = '#4a1420'; g.fillText(programme.badge, 0, 0);
  }
  g.restore();
}

export function lineUp(g, cast, mid, bottom, high, max, u, t) {
  if (high < 8 * u) return;
  const tall = Math.min(high, max / cast.length * 40 / W), step = tall * W / 40;
  cast.forEach((p, i) => figure(g, p, mid - step * cast.length / 2 + i * step, bottom - tall, tall, t + i * .4));
}

// The band along the top edge of the headline that says which programme this is.
export function motif(g, programme, x, y, width, u, t) {
  if (!programme.motif || width < 4 * u) return;
  const high = 1.5 * u, top = y - high / 2;
  g.save(); g.beginPath(); g.rect(x, y - 3 * u, width, 6 * u); g.clip();
  const each = (step, fn) => { for (let i = 0, at = x; at < x + width; i++, at += step) fn(at, i); };
  const dot = (cx, cy, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
  if (programme.motif === 'garland') each(2.4 * u, (at, i) => dot(at + u, y + Math.sin(i * .7) * .7 * u, 1.25 * u, i % 5 === 4 ? '#4f7d3a' : i % 2 ? '#ffc648' : '#f0761e'));
  if (programme.motif === 'score') { g.fillStyle = programme.accent; g.fillRect(x, top, width, high); each(4 * u, (at, i) => dot(at + 2 * u, y, .55 * u, i === Math.floor(t * 6) % 30 ? '#ff5a4a' : '#eafff0')); }
  if (programme.motif === 'flaps') each(3 * u, (at, i) => { g.fillStyle = '#10182c'; g.fillRect(at, y - 1.4 * u, 2.7 * u, 2.8 * u); g.fillStyle = (i + Math.floor(t * 3)) % 7 ? '#cfe0ff' : MARIGOLD; g.fillRect(at + .5 * u, y - .25 * u, 1.7 * u, .5 * u); });
  if (programme.motif === 'bunting') each(3.2 * u, (at, i) => { g.fillStyle = i % 2 ? MARIGOLD : programme.accent; g.beginPath(); g.moveTo(at, y - u); g.lineTo(at + 3 * u, y - u); g.lineTo(at + 1.5 * u, y + 1.8 * u); g.fill(); });
  if (programme.motif === 'tape') { g.fillStyle = '#f2c230'; g.fillRect(x, top, width, high); g.fillStyle = '#221c28'; each(3 * u, at => { g.beginPath(); g.moveTo(at, top); g.lineTo(at + 1.4 * u, top); g.lineTo(at + .2 * u, top + high); g.lineTo(at - 1.2 * u, top + high); g.fill(); }); }
  if (programme.motif === 'rays') each(2.6 * u, (at, i) => { g.fillStyle = i % 2 ? '#ffc648' : programme.accent; g.fillRect(at, top, 2.6 * u, high); });
  if (programme.motif === 'truck') { g.fillStyle = programme.accent; g.fillRect(x, y - 1.3 * u, width, 2.6 * u); each(3.6 * u, (at, i) => { g.fillStyle = ['#ffc648', '#e8517a', '#8fd06a'][i % 3]; g.beginPath(); g.moveTo(at + 1.8 * u, y - 1.1 * u); g.lineTo(at + 3 * u, y); g.lineTo(at + 1.8 * u, y + 1.1 * u); g.lineTo(at + .6 * u, y); g.fill(); }); }
  g.restore();
}
