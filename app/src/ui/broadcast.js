// The family news channel, drawn in one place: the living room set, the big television,
// a shared picture and a shared video all come from drawNews, so they always match.
import { cover, wrap, READ } from './postcard.js';
import { photoSrc } from './photo.js';
import { programmeFor } from '../core/programmes.js';
import { motif, reporter, lineUp } from './channel.js';
import { backdrop, air, confetti, actor, snapshot } from './stage.js';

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

// Big news that waits for a yes, and quiet news, stay at home.
export const mayLeave = story => Boolean(story) && !story.sensitive && story.show !== 'tender';
// What tonight's video may hold: at most three, without the ones left out.
export const toSend = (items, left = []) => items.map(x => x.story ?? x).filter(mayLeave).slice(0, 3).filter(s => !left.includes(s.id));

export const kickerFor = (story, { tape, justIn } = {}) =>
  tape ? `FROM THE ALBUM, ${tape.year}` : justIn ? 'JUST IN' : story.prank ? 'PRANK REPORT' : story.picture ? 'PICTURE ROUND' : story.series ? `${story.series.title.toUpperCase()}, PART ${story.series.part}` : story.show === 'tender' ? 'FROM HOME' : 'BREAKING NEWS';
export const gagFor = story => (story && story.show !== 'tender' ? story.gag ?? story.scene?.tag ?? '' : '');
// The words and picture of one story (or one old tape).
export function newsOf(story, { tape, justIn, by = '' } = {}) {
  const item = tape ?? story;
  return {
    src: item.photo ? photoSrc(item.photo) : null,
    kicker: kickerFor(story, { tape, justIn }),
    headline: item.headline,
    by: tape ? '' : by,
    gag: tape ? '' : gagFor(story),
    sample: Boolean(item.sample),
    show: tape || story.prank || story.picture || story.series ? null : story.show ?? null,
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
const CHEER = new Set(['cricket', 'topper', 'card']);

// A story on its set. `area` is the height the picture has above the words.
function onSet(g, w, h, f, area, u, tall) {
  const { t, room } = f, who = f.stage.who;
  backdrop(g, room, w, h, t);
  if (CHEER.has(f.show)) confetti(g, w, area, u, t);
  const other = f.stage.other;
  if (other) actor(g, other, w * (tall ? (f.img ? .6 : .68) : .4), area + (tall ? 3 : 7) * u, area * (tall ? .6 : .76), u, t - .25);
  actor(g, who, w * (tall ? .28 : .2), area + (tall ? 3 : 7) * u, area * (tall ? .66 : .84), u, t);
  if (f.img) snapshot(g, f.img, w * (tall ? .59 : .66), area * (tall ? .3 : .42), w * (tall ? .44 : .27), f.sample ? 'Sample photo' : '', u, t, font);
  air(g, w, area, u, t);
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
  rounded(g, x, y, width, high, high / 2, 'rgba(26,22,56,.78)');
  g.textBaseline = 'middle'; g.textAlign = 'left';
  font(g, size, 800); g.fillStyle = CREAM; g.fillText(name, x + pad, y + high / 2);
  if (!live) return;
  const dx = x + pad + nameW + 2 * u;
  g.globalAlpha = .55 + .45 * Math.abs(Math.cos(t * 2.4));
  g.fillStyle = '#ff4450'; g.beginPath(); g.arc(dx, y + high / 2, .85 * u, 0, 7); g.fill();
  g.globalAlpha = 1;
  font(g, size * .85, 700); g.fillStyle = MARIGOLD; g.fillText('LIVE', dx + 1.5 * u, y + high / 2);
}

function ticker(g, w, y, high, u, t, text, time) {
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
}

// The big tilted sticker that slams in at the joke.
function sticker(g, text, x, y, width, u, on) {
  if (!text || on <= 0) return;
  const fitted = fit(g, text.toUpperCase(), width, 2, 8.4 * u, 800);
  font(g, fitted.size, 800);
  const bw = Math.max(...fitted.lines.map(l => g.measureText(l).width)) + 6 * u;
  const bh = fitted.lines.length * fitted.size * 1.08 + 4.4 * u;
  const scale = 1 + 1.3 * (1 - bounce(on));
  g.save();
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
}

// frame: { img, headline, kicker, by, gag, gagOn, words, ticker, time, t, sample, live, small }
export function drawNews(g, w, h, frame) {
  const programme = programmeFor(frame.show);
  // The set is used once its picture has arrived; until then the story is shown as before.
  const room = frame.stage && !frame.small && cachedImage(frame.stage.room) || null;
  const extra = { programme, person: room ? null : frame.person, cast: frame.cast, stage: room && frame.stage, room, show: frame.show };
  if (programme && frame.kicker === 'BREAKING NEWS') frame = { ...frame, kicker: programme.name };
  const { img, headline = '', kicker = '', by = '', gag = '', gagOn = 0, words = '', t = 0, sample, live = true, small } = frame;
  g.save();
  g.textAlign = 'left';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (h > w * 1.05) tall(g, w, h, { ...extra, img, headline, kicker, by, gag, gagOn, words, t, sample, live, ticker: frame.ticker, time: frame.time, foot: frame.foot });
  else wide(g, w, h, { ...extra, img, headline, kicker, by, gag, gagOn, t, sample, live, small, ticker: frame.ticker, time: frame.time, foot: frame.foot });
  g.restore();
}

function wide(g, w, h, f) {
  const { t, small } = f;
  const u = Math.min(h, w * .62) / 100 * (small ? 1.5 : 1);
  const foot = f.foot ?? 0, tickerH = small ? 5 * u : 5.6 * u, tickerY = h - foot - tickerH, pad = 3 * u;
  const staged = f.stage?.who;
  if (!staged) { if (f.room) { backdrop(g, f.room, w, h, t, .45); air(g, w, tickerY, u, t); } else if (f.img) photo(g, f.img, w, h, t); else studio(g, w, h, t); }

  if (f.img || staged) {
    const size = (small ? 10.5 : 8.2) * u, inner = 2.8 * u, bar = 1.5 * u;
    const head = fit(g, f.headline, w - 2 * pad - bar - 2 * inner, 2, size, 800);
    const strapH = head.lines.length * head.size * 1.1 + 3.6 * u, strapY = tickerY - 2 * u - strapH;
    if (staged) onSet(g, w, h, f, strapY - 6.6 * u, u, false);
    const shade = g.createLinearGradient(0, strapY - (staged ? 12 : 30) * u, 0, h);
    shade.addColorStop(0, 'rgba(26,22,56,0)'); shade.addColorStop(1, 'rgba(26,22,56,.92)');
    g.fillStyle = shade; g.fillRect(0, strapY - (staged ? 12 : 30) * u, w, h - strapY + (staged ? 12 : 30) * u);
    const open = out((t - .15) / .45), strapW = (w - 2 * pad) * open;
    g.fillStyle = CREAM; g.fillRect(pad, strapY, strapW, strapH);
    g.fillStyle = MARIGOLD; g.fillRect(pad, strapY, Math.min(bar, strapW), strapH);
    g.save(); g.beginPath(); g.rect(pad, strapY, strapW, strapH); g.clip();
    lines(g, head, pad + bar + inner, strapY + 1.9 * u, 1.1, 800, MAROON);
    g.restore();
    if (f.programme && !small) motif(g, f.programme, pad, strapY, strapW, u, t);
    const tabH = 6.6 * u, tabW = tab(g, f.kicker, pad, strapY - tabH, tabH, u, t, w * .7, f.programme?.accent, f.programme?.ink);
    if (f.person && !small) reporter(g, f.person, f.programme, pad, strapY - tabH - 2 * u, 25 * u, u, t, font);
    else if (f.by && !small && t > .4) chip(g, f.by, pad + tabW + 1.4 * u, strapY - .8 * u, 3 * u, u);
    if (f.sample && !small && !staged) chip(g, 'Sample photo', w - pad - (f.foot ? 100 : 0), strapY - .8 * u, Math.max(11, 2.4 * u), u, true);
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
  mark(g, w, u * (small ? .95 : 1), t, f.live);
  sticker(g, f.gag, w * .77, h * .3, w * .3, u, f.gagOn);
}

// Upright, for phones and for sharing: the photo above, the news large below.
function tall(g, w, h, f) {
  const { t } = f, u = w / 100, pad = 5 * u;
  const foot = f.foot ?? 0, tickerH = 8 * u, tickerY = h - foot - tickerH;
  const staged = f.stage?.who, pictured = Boolean(f.img || staged);
  const ph = (h - foot) * (staged && !f.words ? .73 : h > w * 1.6 ? .6 : .62);
  if (pictured) {
    g.fillStyle = NIGHT; g.fillRect(0, 0, w, h);
    if (staged) { g.save(); g.beginPath(); g.rect(0, 0, w, ph); g.clip(); onSet(g, w, ph, f, ph - 9 * u, u, true); g.restore(); }
    else photo(g, f.img, w, ph, t);
    const fade = g.createLinearGradient(0, ph - 22 * u, 0, ph);
    fade.addColorStop(0, 'rgba(26,22,56,0)'); fade.addColorStop(1, NIGHT);
    g.fillStyle = fade; g.fillRect(0, ph - 22 * u, w, 22 * u + 1);
  } else if (f.room) { backdrop(g, f.room, w, h, t, .5); air(g, w, tickerY, u, t); } else studio(g, w, h, t);

  const room = tickerY - ph - 3 * u;
  const head = fit(g, f.headline, w - 2 * pad, pictured ? 2 : 3, pictured ? 9 * u : 12 * u, 800);
  const headH = head.lines.length * head.size * 1.12;
  const top = pictured ? ph + 2.5 * u : Math.max(h * .3, (h - headH) / 2 - (f.words ? 16 * u : 0));
  const mid = !pictured && !f.words, x = mid ? w / 2 : pad;
  g.textAlign = mid ? 'center' : 'left';
  lines(g, head, x, top, 1.12, 800, pictured ? CREAM : '#fff7e6');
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
  const tabH = 8.4 * u;
  if (f.kicker) {
    let at = pad;
    if (mid) { const k = fit(g, f.kicker, w - 2 * pad - 4.4 * u, 1, tabH * .56, 800); font(g, k.size, 800); at = (w - g.measureText(k.lines[0]).width - 4.4 * u) / 2; }
    tab(g, f.kicker, at, (pictured ? ph : top - 2 * u) - tabH, tabH, u, t, w - 2 * pad, f.programme?.accent, f.programme?.ink);
  }
  if (f.programme && pictured) motif(g, f.programme, pad, top - .5 * u, w - 2 * pad, u * 1.1, t);
  // The person the news is about, in the space under the headline.
  const space = tickerY - y - u;
  if (f.person && !f.words && space > 18 * u) reporter(g, f.person, f.programme, pad, tickerY - 2 * u, Math.min(space, 36 * u), u * 1.2, t, font);
  if (f.cast?.length && !f.words) lineUp(g, f.cast, w / 2, tickerY - 3 * u, Math.min(22 * u, tickerY - y - 8 * u), w - 2 * pad, u * 1.2, t);
  if (f.words && f.by) chip(g, f.by, pad, (pictured ? ph : top - 2 * u) - tabH - 2 * u, 3.8 * u, u);
  // Under the picture, clear of the answers that sit along its side.
  if (f.sample && f.img && !staged) chip(g, 'Sample photo', f.person ? pad : w - pad, f.person ? ph - 12.5 * u : Math.min(y + 2 * u, ph + room), 3 * u, u, !f.person);
  if (foot) { g.fillStyle = NIGHT; g.fillRect(0, h - foot, w, foot); }
  ticker(g, w, tickerY, tickerH, u, t, f.ticker, f.time);
  mark(g, w, u * 1.15, t, f.live);
  sticker(g, f.gag, w * .66, f.img ? ph * .34 : h * .17, w * .5, u * 1.15, f.gagOn);
}
