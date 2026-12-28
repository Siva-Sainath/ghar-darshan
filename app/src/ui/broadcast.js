// The family news channel, drawn in one place: the living room set, the big television,
// a shared picture and a shared video all come from drawNews, so they always match.
import { cover, wrap, READ } from './postcard.js';
import { photoSrc } from './photo.js';
import { pictureOf } from '../core/filephoto.js';
import { programmeFor } from '../core/programmes.js';
import { mayLeave } from '../core/bulletin.js';
import { motif, reporter, lineUp } from './channel.js';
import { backdrop, air, confetti, actor, snapshot, cutTo } from './stage.js';
import { sizeBubble, drawBubble } from './bubble.js';
import { drawShow } from './bigshow.js';

const MAROON = '#7d1f2b', MARIGOLD = '#f5b63f', CREAM = '#fbf1da', NIGHT = '#1a1638', RED = '#c92532';

const clamp = v => Math.max(0, Math.min(1, v));
const out = v => 1 - (1 - clamp(v)) ** 3;
// Goes a little past, then settles: the sticker's bounce.
const bounce = v => 1 + 2.7 * (clamp(v) - 1) ** 3 + 1.7 * (clamp(v) - 1) ** 2;

// The largest size at which the words fit the width in `maxLines`. Nothing is ever cut.
export function fitText(measure, text, width, maxLines, size) {
  for (let s = size; ; s *= .94) {
    const g = { measureText: str => ({ width: measure(str, s) }) };
    const lines = wrap(g, text, width);
    if ((lines.length <= maxLines && lines.every(l => measure(l, s) <= width)) || s <= 4) {
      // Even the lines out, so one word is not left on its own.
      let best = lines;
      for (let narrow = width * .96; lines.length > 1 && narrow > width * .4; narrow -= width * .04) {
        const tighter = wrap(g, text, narrow);
        if (tighter.length !== lines.length || tighter.some(l => measure(l, s) > width)) break;
        best = tighter;
      }
      return { size: s, lines: best };
    }
  }
}

export { mayLeave };
// What tonight's video may hold: at most three, without the ones left out.
export const toSend = (items, left = []) => items.map(x => x.story ?? x).filter(mayLeave).slice(0, 3).filter(s => !left.includes(s.id));

export const kickerFor = (story, { tape, justIn } = {}) =>
  tape ? `FROM THE ALBUM, ${tape.year}` : story.onAir ? 'ON AIR FROM HOME' : story.voices ? 'TODAY’S QUESTION' : justIn ? 'JUST IN' : story.prank ? 'PRANK REPORT' : story.picture ? 'PICTURE ROUND' : story.series ? `${story.series.title.toUpperCase()}, PART ${story.series.part}` : story.show === 'tender' ? 'FROM HOME' : 'BREAKING NEWS';
export const gagFor = story => (story && story.show !== 'tender' ? story.gag ?? story.scene?.tag ?? '' : '');
// The words and picture of one story (or one old tape).
export function newsOf(story, { tape, justIn, by = '' } = {}) {
  const item = tape ?? story;
  return {
    src: pictureOf(item) ? photoSrc(pictureOf(item)) : null,
    kicker: kickerFor(story, { tape, justIn }),
    headline: item.headline,
    by: tape ? '' : by,
    gag: tape ? '' : gagFor(story),
    // What the picture says it is, when it is not the sender's own.
    sample: item.sample ? 'Sample photo' : !item.photo && pictureOf(item) ? 'File photo' : '',
    show: tape || story.prank || story.picture || story.series || story.voices ? null : story.show ?? null,
  };
}

const pictures = new Map();
// The loaded picture, null while it is on its way, false if it cannot be had.
export function cachedImage(src) {
  if (!src) return false;
  if (!pictures.has(src)) {
    const entry = { img: null };
    const i = new Image();
    entry.done = new Promise(done => {
      i.onload = () => { entry.img = i; done(i); };
      i.onerror = () => { entry.img = false; done(false); };
    });
    i.src = src;
    pictures.set(src, entry);
  }
  return pictures.get(src).img;
}
export const whenLoaded = src => { if (!src) return Promise.resolve(false); cachedImage(src); return pictures.get(src).done; };

const font = (g, size, weight = 700) => { g.font = `${weight} ${size}px ${READ}`; };
const fit = (g, text, width, maxLines, size, weight) => fitText((s, at) => { font(g, at, weight); return g.measureText(s).width; }, text, width, maxLines, size);
const rounded = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
function lines(g, fitted, x, y, lead, weight, fill) {
  font(g, fitted.size, weight); g.fillStyle = fill; g.textBaseline = 'middle';
  fitted.lines.forEach((l, i) => g.fillText(l, x, y + (i + .5) * fitted.size * lead));
}

// A warm studio for when there is no photo.
function studio(g, w, h, t) {
  // A newsroom at night: a lit wall, slow beams, a globe of dots and the anchor's desk.
  const sky = g.createRadialGradient(w / 2, h * .34, 0, w / 2, h * .34, Math.max(w, h) * .75);
  sky.addColorStop(0, '#b4434a'); sky.addColorStop(.45, '#5a2450'); sky.addColorStop(1, NIGHT);
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h * 1.1); g.rotate(Math.sin(t * .18) * .12);
  g.fillStyle = 'rgba(255,196,92,.1)';
  const reach = Math.hypot(w, h);
  for (let i = -6; i <= 6; i += 2) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, reach, -Math.PI / 2 + i * .16, -Math.PI / 2 + i * .16 + .08); g.fill(); }
  g.restore();
  const r = Math.min(w, h) * .42;
  g.fillStyle = 'rgba(255,226,170,.22)';
  for (let lat = -4; lat <= 4; lat++) for (let lon = 0; lon < 24; lon++) {
    const a = lon * Math.PI / 12 + t * .12, b = lat * Math.PI / 10, z = Math.cos(a) * Math.cos(b);
    if (z > 0) g.fillRect(w / 2 + Math.sin(a) * Math.cos(b) * r, h * .34 + Math.sin(b) * r, 1 + z * 2.5, 1 + z * 2.5);
  }
}

// Good news worth throwing confetti for.
const CHEER = new Set(['cricket', 'style', 'topper', 'card']);

// When the message has just flown in from the cold open, what it turns into waits for it to land.
const LANDING = .4;
const when = f => f.t - (f.landing ? LANDING : 0);

// A story on its set. `area` is the height the picture has above the words. `lay` says where the people stand
// when the message needs room of its own. Answers where everyone and the photo ended up.
function onSet(g, w, h, f, area, u, tall, lay = {}) {
  const { t, room } = f, who = f.stage.who, boxes = {};
  // Once the photograph fills the picture, the house behind it is not painted.
  const hidden = f.img && f.cut >= 1;
  if (!hidden) backdrop(g, room, w, h, t, undefined, tall ? f.stage.focus : undefined);
  if (!hidden && CHEER.has(f.show)) confetti(g, w, area, u, t);
  const other = f.stage.other, floor = lay.floor ?? area + (tall ? 3 : 7) * u, high = lay.high ?? area * (tall ? .66 : .84);
  if (other) boxes.other = actor(g, other, w * (tall ? (f.img ? .6 : .68) : .4), floor, high * (tall ? .91 : .9), u, t - .25, hidden);
  boxes.person = actor(g, who, w * (tall ? .28 : .2), floor, high, u, t, hidden);
  if (f.img) {
    const across = w * (tall ? .44 : .27), half = across * .405;
    // Never up under the buttons.
    const up = snapshot(g, f.img, w * (tall ? .59 : .66), Math.max(area * (tall ? .3 : .4), tall ? (f.head ?? 0) + half : 0), across, f.sample, u, t, font, hidden);
    boxes.photo = up.box;
    boxes.sample = up.label;
    lay.pin = up.pin;
  }
  if (!hidden) air(g, w, area, u, t);
  return boxes;
}

// Tara is telling it, so the picture is their photograph. The people are only reported while they can be seen.
function cutaway(g, w, h, f, boxes, pin, u) {
  boxes.photo = cutTo(g, f.img, pin, w, h, f.cut, f.drift, f.gentle);
  if (f.cut >= 1) { delete boxes.person; delete boxes.other; }
}
// A sample photo goes on saying so just above their message, where no button or answer ever lands.
const sampled = (g, f, bubble, pad, u) => {
  const size = Math.max(13, 2.6 * u);
  return f.sample ? chip(g, f.sample, bubble?.at.x ?? pad, bubble ? bubble.at.y - .9 * u : (f.head ?? 0) + size * 1.75 + u, size, u) : undefined;
};

// Where their message goes on a wide screen: under the photo and just above the headline, or, with no photo,
// in the photo's own place, large, as if the person had just said it.
function wideBubble(g, w, f, boxes, strapY, area, u) {
  const clear = Math.max(...[boxes.person, boxes.other].filter(Boolean).map(b => b.x + b.w), w * .3) + 2.4 * u;
  const right = w - (f.side ?? 0) - 1.5 * u;
  const big = !f.img;
  const b = sizeBubble(g, f.msg, { max: Math.min(w * (big ? .46 : .42), right - clear), size: (big ? 4.5 : 3.1) * u, rows: big ? 4 : 2 });
  const middle = w * (big ? .63 : .66), x = Math.max(clear, Math.min(right - b.w, middle - b.w / 2));
  const y = big ? Math.max(f.head ?? 0, area * .46 - b.h / 2) : strapY - 2.6 * u - b.h;
  return { b, at: { x, y }, tail: big ? 'left' : 'down', aim: big ? undefined : x + b.w * .3 };
}

const soft = typeof document === 'undefined' ? null : document.createElement('canvas');
function photo(g, img, w, h, t) {
  const k = clamp(t / 14);
  // An upright photo on a wide screen is shown whole, over a soft blur of itself, so no head is ever cut off.
  if (img.width < img.height * .95 && w > h * 1.25) {
    soft.width = 24; soft.height = 14; cover(soft.getContext('2d'), img, 0, 0, 24, 14, 1.2, 0);
    g.imageSmoothingEnabled = true; g.drawImage(soft, 0, 0, w, h);
    g.fillStyle = 'rgba(26,22,56,.42)'; g.fillRect(0, 0, w, h);
    const high = h * (1.02 + .05 * k), wide = high * img.width / img.height, x = w * .42 - wide / 2;
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = h * .06; g.drawImage(img, x, 0, wide, high); g.restore();
    return;
  }
  cover(g, img, 0, 0, w, h, 1.02 + .09 * k, -.45 + .9 * k);
}

function mark(g, w, u, t, live) {
  const size = 2.9 * u, pad = 1.8 * u, high = 5.8 * u;
  font(g, size, 800);
  const name = 'GHAR DARSHAN', nameW = g.measureText(name).width;
  font(g, size * .85, 700);
  const liveW = live ? g.measureText('LIVE').width + 3.8 * u : 0;
  const width = nameW + liveW + pad * 2, x = w - width - 2.4 * u, y = 2.4 * u;
  const box = { x, y, w: width, h: high };
  rounded(g, x, y, width, high, high / 2, 'rgba(26,22,56,.78)');
  g.textBaseline = 'middle'; g.textAlign = 'left';
  font(g, size, 800); g.fillStyle = CREAM; g.fillText(name, x + pad, y + high / 2);
  if (!live) return box;
  const dx = x + pad + nameW + 2 * u;
  g.globalAlpha = .55 + .45 * Math.abs(Math.cos(t * 2.4));
  g.fillStyle = '#ff4450'; g.beginPath(); g.arc(dx, y + high / 2, .85 * u, 0, 7); g.fill();
  g.globalAlpha = 1;
  font(g, size * .85, 700); g.fillStyle = MARIGOLD; g.fillText('LIVE', dx + 1.5 * u, y + high / 2);
  return box;
}

export function ticker(g, w, y, high, u, t, text, time) {
  if (!text && !time) return;
  g.fillStyle = MARIGOLD; g.fillRect(0, y, w, high);
  const size = high * .5;
  let from = 0;
  if (time) {
    font(g, size, 800);
    from = g.measureText(time).width + 4 * u;
  }
  g.textBaseline = 'middle'; g.textAlign = 'left';
  if (text) {
    font(g, size, 600);
    const run = `${text}     •     `, width = g.measureText(run).width;
    g.save(); g.beginPath(); g.rect(from, y, w - from, high); g.clip();
    g.fillStyle = NIGHT;
    for (let x = from + 2 * u - (t * 7 * u) % width; x < w; x += width) g.fillText(run, x, y + high / 2);
    g.restore();
  }
  if (time) {
    g.fillStyle = NIGHT; g.fillRect(0, y, from, high);
    font(g, size, 800); g.fillStyle = CREAM; g.fillText(time, 2 * u, y + high / 2);
  }
}

function tab(g, text, x, y, high, u, t, max, fill = RED, ink = CREAM) {
  const fitted = fit(g, text, max - 4.4 * u, 1, high * .56, 800);
  font(g, fitted.size, 800);
  const width = g.measureText(fitted.lines[0] ?? '').width + 4.4 * u;
  const left = x - (1 - out(t / .45)) * (x + width);
  g.fillStyle = fill;
  g.beginPath(); g.roundRect(left, y, width, high, [1.2 * u, 1.2 * u, 0, 0]); g.fill();
  g.fillStyle = ink; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(fitted.lines[0] ?? '', left + 2.2 * u, y + high * .54);
  return width;
}

// A small dark label: who sent it, or that the photo is a sample.
function chip(g, text, x, y, size, u, right) {
  font(g, size, 600);
  const width = g.measureText(text).width + 2.8 * u, high = size * 1.75, left = right ? x - width : x;
  rounded(g, left, y - high, width, high, high / 2, 'rgba(26,22,56,.8)');
  g.fillStyle = CREAM; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(text, left + 1.4 * u, y - high / 2);
  return { x: left, y: y - high, w: width, h: high };
}

// The big tilted sticker that slams in at the joke. It never covers `keep`, the label that says a photo is a
// sample: it settles under it if there is room above `floor`, or else over it, made smaller if it would reach up
// behind the buttons, which end at `head`. Answers the box it settles in.
function sticker(g, text, x, y, width, u, on, { keep, floor, right, head = 0 }) {
  if (!text || on <= 0) return;
  const fitted = fit(g, text.toUpperCase(), width, 2, 8.4 * u, 800);
  font(g, fitted.size, 800);
  const bw = Math.max(...fitted.lines.map(l => g.measureText(l).width)) + 6 * u;
  const bh = fitted.lines.length * fitted.size * 1.08 + 4.4 * u;
  const scale = 1 + 1.3 * (1 - bounce(on));
  const cos = Math.cos(.12), sin = Math.sin(.12), W = bw + 2 * u, H = bh + 2 * u;
  const across = W * cos + H * sin, down = W * sin + H * cos;
  // Clear of the answers down the side, too.
  x = Math.min(x, right - across / 2);
  g.save();
  if (keep) {
    if (x - across / 2 < keep.x + keep.w && keep.x < x + across / 2 && y - down / 2 < keep.y + keep.h && keep.y < y + down / 2) {
      const under = keep.y + keep.h + down / 2 + u;
      y = under + down / 2 <= floor ? under : keep.y - down / 2 - u;
      const fits = (keep.y - u - head) / down;
      if (y - down / 2 < head && fits > .5 && fits < .98) return sticker(g, text, x, keep.y, width * fits, u * fits, on, { keep, floor, right, head });
    }
    // While it is still slamming in, large, the label shows through.
    g.beginPath(); g.rect(-1e5, -1e5, 2e5, 2e5); g.rect(keep.x, keep.y, keep.w, keep.h); g.clip('evenodd');
  }
  g.globalAlpha = clamp(on * 4);
  g.translate(x, y); g.rotate(-.12); g.scale(scale, scale);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 4 * u; g.shadowOffsetY = 1.6 * u;
  rounded(g, -bw / 2 - u, -bh / 2 - u, bw + 2 * u, bh + 2 * u, 3 * u, CREAM);
  g.shadowColor = 'transparent';
  rounded(g, -bw / 2, -bh / 2, bw, bh, 2.2 * u, MARIGOLD);
  g.strokeStyle = MAROON; g.lineWidth = .6 * u;
  g.beginPath(); g.roundRect(-bw / 2 + .9 * u, -bh / 2 + .9 * u, bw - 1.8 * u, bh - 1.8 * u, 1.6 * u); g.stroke();
  g.textAlign = 'center';
  lines(g, fitted, 0, -fitted.lines.length * fitted.size * 1.08 / 2 + .2 * u, 1.08, 800, MAROON);
  g.restore();
  return { x: x - across / 2, y: y - down / 2, w: across, h: down };
}

// frame: { img, headline, kicker, by, gag, gagOn, words, ticker, time, t, sample, live, small }
export function drawNews(g, w, h, frame) {
  // The big show has screens of its own.
  if (frame.big) return drawShow(g, w, h, frame);
  const programme = programmeFor(frame.show);
  // The set is used once its picture has arrived; until then the story is shown as before.
  const room = frame.stage && !frame.small && cachedImage(frame.stage.room) || null;
  const extra = { programme, person: room ? null : frame.person, cast: frame.cast, stage: room && frame.stage, room, show: frame.show };
  if (programme && frame.kicker === 'BREAKING NEWS') frame = { ...frame, kicker: programme.name };
  const { img, headline = '', kicker = '', by = '', gag = '', gagOn = 0, words = '', t = 0, sample, live = true, small } = frame;
  g.save();
  g.textAlign = 'left';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  // The small set in the living room has no room for the message, and a sent picture or video keeps its words.
  const msg = small || words ? null : frame.msg;
  const shared = { px: frame.px, img, headline, kicker, by: msg ? '' : by, gag, gagOn, t, sample, live, cut: frame.cut ?? 0, drift: frame.drift ?? 0, gentle: frame.gentle, ticker: frame.ticker, time: frame.time, foot: frame.foot, side: frame.side, head: frame.head, landing: frame.landing, msg };
  const boxes = h > w * 1.05 ? tall(g, w, h, { ...extra, ...shared, words }) : wide(g, w, h, { ...extra, ...shared, small });
  // How a story came to be told, where the script says so.
  if (frame.note) chip(g, frame.note, 12 * (frame.px || 1), (frame.head ?? 0) + 34 * (frame.px || 1), 16 * (frame.px || 1), 4 * (frame.px || 1));
  g.restore();
  return boxes;
}

function wide(g, w, h, f) {
  const { t, small } = f;
  const u = Math.min(h, w * .62) / 100 * (small ? 1.5 : 1);
  const foot = f.foot ?? 0, tickerH = small ? 5 * u : 5.6 * u, tickerY = h - foot - tickerH, pad = 3 * u;
  const staged = f.stage?.who, boxes = {};
  let bubble = null;
  if (!staged) { if (f.room) { backdrop(g, f.room, w, h, t, .45); air(g, w, tickerY, u, t); } else if (f.img) photo(g, f.img, w, h, t); else studio(g, w, h, t); }

  if (f.img || staged) {
    const size = (small ? 10.5 : 8.2) * u, inner = 2.8 * u, bar = 1.5 * u;
    const head = fit(g, f.headline, w - 2 * pad - bar - 2 * inner, 2, size, 800);
    const strapH = head.lines.length * head.size * 1.1 + 3.6 * u, strapY = tickerY - 2 * u - strapH;
    boxes.headline = { x: pad, y: strapY, w: w - 2 * pad, h: strapH };
    const lay = {};
    if (staged) Object.assign(boxes, onSet(g, w, h, f, strapY - 6.6 * u, u, false, lay));
    // The bubble is placed by where everyone stands, seen or not.
    const stood = { ...boxes };
    const cut = staged && f.img && f.cut > 0;
    if (cut) cutaway(g, w, tickerY, f, boxes, lay.pin, u);
    // A full photograph needs the deeper shade under the words.
    const deep = (staged ? 12 + 18 * (cut ? f.cut : 0) : 30) * u;
    const shade = g.createLinearGradient(0, strapY - deep, 0, h);
    shade.addColorStop(0, 'rgba(26,22,56,0)'); shade.addColorStop(1, 'rgba(26,22,56,.92)');
    g.fillStyle = shade; g.fillRect(0, strapY - deep, w, h - strapY + deep);
    const open = out((when(f) - .15) / .45), strapW = (w - 2 * pad) * open;
    g.fillStyle = CREAM; g.fillRect(pad, strapY, strapW, strapH);
    g.fillStyle = MARIGOLD; g.fillRect(pad, strapY, Math.min(bar, strapW), strapH);
    g.save(); g.beginPath(); g.rect(pad, strapY, strapW, strapH); g.clip();
    lines(g, head, pad + bar + inner, strapY + 1.9 * u, 1.1, 800, MAROON);
    g.restore();
    if (f.programme && !small) motif(g, f.programme, pad, strapY, strapW, u, t);
    const tabH = 6.6 * u, tabW = tab(g, f.kicker, pad, strapY - tabH, tabH, u, when(f), w * .7, f.programme?.accent, f.programme?.ink);
    boxes.kicker = { x: pad, y: strapY - tabH, w: tabW, h: tabH };
    if (f.msg) bubble = wideBubble(g, w, f, stood, strapY, strapY - 6.6 * u, u);
    if (cut) { boxes.sample = sampled(g, f, bubble, pad, u); if (bubble && f.cut > .5) bubble.tail = null; }
    if (f.person && !small) reporter(g, f.person, f.programme, pad, strapY - tabH - 2 * u, 25 * u, u, t, font);
    else if (f.by && !small && t > .4) chip(g, f.by, pad + tabW + 1.4 * u, strapY - .8 * u, 3 * u, u);
    if (f.sample && !small && !staged) boxes.sample = chip(g, f.sample, w - pad - (f.foot ? 100 : 0), strapY - .8 * u, Math.max(11, 2.4 * u), u, true);
  } else {
    const head = fit(g, f.headline, w * .82, 2, 13 * u, 800), block = head.lines.length * head.size * 1.12;
    const y = (tickerY - block) / 2 + 3 * u;
    g.textAlign = 'center';
    lines(g, head, w / 2, y, 1.12, 800, CREAM);
    g.textAlign = 'left';
    const tabH = 7 * u;
    if (f.cast?.length && !small) lineUp(g, f.cast, w / 2, tickerY - 1.5 * u, Math.min(15 * u, y - tabH - 6 * u), w * .8, u, t);
    if (f.kicker) {
      const k = fit(g, f.kicker, w * .7, 1, tabH * .56, 800);
      font(g, k.size, 800);
      const kw = g.measureText(k.lines[0]).width + 4.4 * u;
      rounded(g, w / 2 - kw / 2, y - tabH - 3 * u, kw, tabH, 1.2 * u, RED);
      g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.lines[0], w / 2, y - tabH / 2 - 2.8 * u);
    }
    g.fillStyle = MARIGOLD; g.fillRect(w / 2 - 9 * u, y + block + 2.4 * u, 18 * u, .7 * u);
    if (f.by && !small) { g.textAlign = 'center'; font(g, 3.6 * u, 600); g.fillStyle = CREAM; g.textBaseline = 'middle'; g.fillText(f.by, w / 2, y + block + 7.4 * u); g.textAlign = 'left'; }
  }
  // Under the ticker is where the words are said.
  if (foot) { g.fillStyle = NIGHT; g.fillRect(0, h - foot, w, foot); }
  ticker(g, w, tickerY, tickerH, u, t, small ? '' : f.ticker, small ? '' : f.time);
  boxes.mark = mark(g, w, u * (small ? .95 : 1), t, f.live);
  if (bubble) boxes.bubble = pin(g, f, bubble);
  // The sticker never sits on their words.
  const big = bubble && !f.img;
  boxes.sticker = sticker(g, f.gag, big ? Math.min(w * .77, bubble.at.x + bubble.b.w) : w * .77, big ? Math.min(boxes.headline?.y - 12 * u, bubble.at.y + bubble.b.h + 9 * u) : h * .3, w * .3, u * (big ? .8 : 1), f.gagOn,
    { keep: boxes.sample, floor: boxes.bubble?.y ?? boxes.headline?.y ?? tickerY, right: w - (f.side ?? 0), head: f.head });
  return boxes;
}
// The message pops in a moment after the person does.
function pin(g, f, { b, at, tail, aim }) {
  drawBubble(g, f.msg, b, at, { tail, aim, t: when(f) - .5 });
  return { x: at.x, y: at.y, w: b.w, h: b.h };
}

// Upright, for phones and for sharing: the photo above, the news large below.
function tall(g, w, h, f) {
  const { t } = f, u = w / 100, pad = 5 * u;
  const foot = f.foot ?? 0, tickerH = 8 * u, tickerY = h - foot - tickerH;
  const staged = f.stage?.who, pictured = Boolean(f.img || staged), boxes = {};
  // Never so far down that two lines of headline run under the ticker, however much is being said below.
  const ph = Math.min((h - foot) * (staged && !f.words ? .73 : h > w * 1.6 ? .6 : .62), staged ? tickerY - 25 * u : Infinity);
  const tabH = 8.4 * u;
  // Their message: under the person when there is a photo, or else in the photo's place, above the person.
  let bubble = null, lay = {};
  if (f.msg && pictured) {
    const x = 3 * u, max = w - x - Math.max(f.side ?? 0, 3 * u), big = staged && !f.img;
    const b = sizeBubble(g, f.msg, { max, size: (big ? 5.4 : 4.3) * u, rows: big ? 4 : 2 });
    if (big) {
      const y = f.head ?? 12 * u, floor = ph - 6 * u;
      bubble = { b, at: { x, y }, tail: 'down', aim: w * .28 };
      lay = { floor, high: Math.min((ph - 9 * u) * .66, floor - y - b.h - 4 * u) };
    } else {
      const y = ph - tabH - 2.6 * u - b.h, floor = y - 4.5 * u;
      bubble = { b, at: { x, y }, tail: staged ? 'up' : 'down', aim: w * .28 };
      lay = { floor, high: Math.min((ph - 9 * u) * .66, (floor - (f.head ?? 0)) * .86) };
    }
  }
  if (pictured) {
    g.fillStyle = NIGHT; g.fillRect(0, 0, w, h);
    if (staged) { g.save(); g.beginPath(); g.rect(0, 0, w, ph); g.clip(); Object.assign(boxes, onSet(g, w, ph, f, ph - 9 * u, u, true, lay)); g.restore(); }
    else photo(g, f.img, w, ph, t);
    const cut = staged && f.img && f.cut > 0;
    if (!(cut && f.cut >= 1)) {
      const fade = g.createLinearGradient(0, ph - 22 * u, 0, ph);
      fade.addColorStop(0, 'rgba(26,22,56,0)'); fade.addColorStop(1, NIGHT);
      g.fillStyle = fade; g.fillRect(0, ph - 22 * u, w, 22 * u + 1);
    }
    if (cut) {
      cutaway(g, w, tickerY, f, boxes, lay.pin, u);
      const from = ph - 34 * u, shade = g.createLinearGradient(0, from, 0, tickerY);
      shade.addColorStop(0, 'rgba(26,22,56,0)'); shade.addColorStop((ph - from) / (tickerY - from), 'rgba(26,22,56,.8)'); shade.addColorStop(1, 'rgba(26,22,56,.94)');
      g.save(); g.globalAlpha = f.cut; g.fillStyle = shade; g.fillRect(0, from, w, tickerY - from); g.restore();
      boxes.sample = sampled(g, f, bubble, pad, u);
      if (bubble && f.cut > .5) bubble.tail = null;
    }
  } else if (f.room) { backdrop(g, f.room, w, h, t, .5); air(g, w, tickerY, u, t); } else studio(g, w, h, t);

  const room = tickerY - ph - 3 * u;
  const head = fit(g, f.headline, w - 2 * pad, pictured ? 2 : 3, pictured ? 9 * u : 12 * u, 800);
  const headH = head.lines.length * head.size * 1.12;
  const top = pictured ? ph + 2.5 * u : Math.max(h * .3, (h - headH) / 2 - (f.words ? 16 * u : 0));
  const mid = !pictured && !f.words, x = mid ? w / 2 : pad;
  g.textAlign = mid ? 'center' : 'left';
  boxes.headline = { x: mid ? pad : x, y: top, w: w - 2 * pad, h: headH };
  g.save();
  if (f.landing) g.globalAlpha = clamp((t - LANDING + .1) / .3);
  lines(g, head, x, top, 1.12, 800, pictured ? CREAM : '#fff7e6');
  g.restore();
  g.fillStyle = MARIGOLD; g.fillRect(mid ? x - 8 * u : pad, top + headH + 2 * u, 16 * u, .9 * u);
  let y = top + headH + 5.5 * u;
  if (f.words) {
    // The words take the space that is left, smaller if they must.
    let size = 5.6 * u, said;
    do { said = fit(g, f.words, w - 2 * pad, 5, size, 500); size *= .94; } while (said.lines.length * said.size * 1.34 > tickerY - y - 2 * u && size > u);
    lines(g, said, pad, y, 1.34, 500, '#ffe9bd');
  } else if (f.by && !f.person) {
    font(g, 4.4 * u, 600); g.fillStyle = '#ffe9bd'; g.textBaseline = 'middle';
    g.fillText(f.by, x, Math.min(y + 2 * u, ph + room));
  }
  g.textAlign = 'left';
  if (f.kicker) {
    let at = pad;
    if (mid) { const k = fit(g, f.kicker, w - 2 * pad - 4.4 * u, 1, tabH * .56, 800); font(g, k.size, 800); at = (w - g.measureText(k.lines[0]).width - 4.4 * u) / 2; }
    const tabY = (pictured ? ph : top - 2 * u) - tabH, tabW = tab(g, f.kicker, at, tabY, tabH, u, when(f), w - 2 * pad, f.programme?.accent, f.programme?.ink);
    boxes.kicker = { x: at, y: tabY, w: tabW, h: tabH };
  }
  if (f.programme && pictured) motif(g, f.programme, pad, top - .5 * u, w - 2 * pad, u * 1.1, t);
  // The person the news is about, in the space under the headline.
  const space = tickerY - y - u;
  if (f.person && !f.words && space > 18 * u) reporter(g, f.person, f.programme, pad, tickerY - 2 * u, Math.min(space, 36 * u), u * 1.2, t, font);
  if (f.cast?.length && !f.words) lineUp(g, f.cast, w / 2, tickerY - 3 * u, Math.min(22 * u, tickerY - y - 8 * u), w - 2 * pad, u * 1.2, t);
  if (f.words && f.by) chip(g, f.by, pad, (pictured ? ph : top - 2 * u) - tabH - 2 * u, 3.8 * u, u);
  // Under the picture, clear of the answers that sit along its side.
  if (f.sample && f.img && !staged) boxes.sample = chip(g, f.sample, f.person ? pad : w - pad, f.person ? ph - 12.5 * u : Math.min(y + 2 * u, ph + room), 3 * u, u, !f.person);
  if (foot) { g.fillStyle = NIGHT; g.fillRect(0, h - foot, w, foot); }
  ticker(g, w, tickerY, tickerH, u, t, f.ticker, f.time);
  // On the TV of an upright phone or tablet the buttons have the top of the screen, so the mark stays off it.
  if (!(f.head && w / (f.px || 1) < 900)) boxes.mark = mark(g, w, u * 1.15, t, f.live);
  if (bubble) boxes.bubble = pin(g, f, bubble);
  const big = bubble && staged && !f.img;
  boxes.sticker = sticker(g, f.gag, w * .66, big ? ph * .62 : f.img ? ph * .34 : h * .17, w * .5, u * 1.15, f.gagOn,
    { keep: boxes.sample, floor: boxes.bubble?.y ?? tickerY, right: w - (f.side ?? 0), head: f.head });
  return boxes;
}
