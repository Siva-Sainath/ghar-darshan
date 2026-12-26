// Their message, as it was really sent, pinned into the news: the sender's face, their words and where they
// came from. Drawn on the same canvas as the news, so it can be measured and never lands on anybody.
import { wrap, READ } from './postcard.js';
import { portrait, LOOK } from '../art/people.js';

const PAPER = '#fdf6e8', INK = '#35191b', MAROON = '#7d1f2b', FADED = '#7a5a52';
const clamp = v => Math.max(0, Math.min(1, v));
const settle = v => 1 + 2.7 * (clamp(v) - 1) ** 3 + 1.7 * (clamp(v) - 1) ** 2;
const font = (g, size, weight) => { g.font = `${weight} ${size}px ${READ}`; };

// How big it will be in `max` pixels of width: `size` is the type of their words, `rows` how many lines they get.
export function sizeBubble(g, msg, { max, size, rows }) {
  const pad = size * .62, label = size * .74, face = LOOK[msg.sprite] ? size * 2.3 : 0, gap = face ? size * .55 : 0;
  const room = max - 2 * pad - face - gap;
  font(g, size, 600);
  let lines = wrap(g, msg.words, room);
  // Two lines or three are evened out, so one word is not left on its own.
  for (let narrow = room * .96; lines.length > 1 && lines.length <= rows && narrow > room * .5; narrow -= room * .04) {
    const tighter = wrap(g, msg.words, narrow);
    if (tighter.length !== lines.length) break;
    lines = tighter;
  }
  if (lines.length > rows) {
    lines = lines.slice(0, rows);
    let last = lines[rows - 1];
    while (last && g.measureText(`${last}…`).width > room) last = last.slice(0, -1);
    lines[rows - 1] = `${last.replace(/[\s.,!?]+$/, '')}…`;
  }
  const words = Math.min(room, Math.max(...lines.map(l => g.measureText(l).width)));
  font(g, label, 700);
  const from = g.measureText(msg.from).width;
  font(g, label, 500);
  const when = msg.time ? g.measureText(msg.time).width + label : 0;
  const text = Math.min(room, Math.max(words, from + when));
  const high = 2 * pad + label * 1.3 + lines.length * size * 1.18;
  return { w: 2 * pad + face + gap + text, h: Math.max(high, face + 2 * pad), pad, label, size, face, gap, lines, text };
}

// `at` is where its top left corner goes; `tail` is the side the little point is on, and `aim` where along it.
export function drawBubble(g, msg, b, at, { tail, aim, t }) {
  const k = settle(t / .42);
  if (t <= 0) return;
  const { x, y } = at, r = b.size * .75, point = b.size * .6;
  g.save();
  g.globalAlpha = clamp(t / .18);
  g.translate(x + b.w / 2, y + b.h / 2); g.scale(.7 + .3 * k, .7 + .3 * k); g.translate(-x - b.w / 2, -y - b.h / 2);
  g.shadowColor = 'rgba(10,5,25,.5)'; g.shadowBlur = b.size * .9; g.shadowOffsetY = b.size * .28;
  g.fillStyle = PAPER;
  g.beginPath(); g.roundRect(x, y, b.w, b.h, r); g.fill();
  g.shadowColor = 'transparent';
  if (tail) {
    const along = (v, from, size) => Math.max(from + r + point, Math.min(from + size - r - point, v));
    g.beginPath();
    if (tail === 'left') { const at_ = along(aim ?? y + b.h / 2, y, b.h); g.moveTo(x + 1, at_ - point); g.lineTo(x - point, at_ + point * .3); g.lineTo(x + 1, at_ + point); }
    else { const edge = tail === 'up' ? y + 1 : y + b.h - 1, out = tail === 'up' ? -point : point, at_ = along(aim ?? x + b.w / 2, x, b.w); g.moveTo(at_ - point, edge); g.lineTo(at_ - point * .3, edge + out); g.lineTo(at_ + point, edge); }
    g.fill();
  }
  const left = x + b.pad + b.face + b.gap, top = y + (b.h - b.label * 1.3 - b.lines.length * b.size * 1.18) / 2;
  if (b.face) {
    g.save();
    g.beginPath(); g.roundRect(x + b.pad, y + b.pad, b.face, b.face, b.face * .28); g.clip();
    g.imageSmoothingEnabled = false;
    g.drawImage(portrait(msg.sprite), x + b.pad, y + b.pad, b.face, b.face);
    g.restore();
  }
  g.textAlign = 'left'; g.textBaseline = 'middle';
  font(g, b.label, 700); g.fillStyle = MAROON; g.fillText(msg.from, left, top + b.label * .6, b.text);
  if (msg.time) {
    const after = g.measureText(msg.from).width + b.label;
    font(g, b.label, 500); g.fillStyle = FADED;
    if (after + g.measureText(msg.time).width <= b.text + 1) g.fillText(msg.time, left + after, top + b.label * .6);
  }
  font(g, b.size, 600); g.fillStyle = INK;
  b.lines.forEach((l, i) => g.fillText(l, left, top + b.label * 1.3 + (i + .55) * b.size * 1.18, b.text));
  g.restore();
}
