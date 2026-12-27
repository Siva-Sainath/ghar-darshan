// The morning paper as pictures: a halftone for each photograph, and the whole page on one tall canvas for
// WhatsApp. Everything is drawn from files of our own, so the canvas can always be read back.
import { wrap, cover, loadImage, READ, TITLE } from './postcard.js';
import { portrait, LOOK } from '../art/people.js';
import { lookId } from './looks.js';
import { familyNow, get } from '../state/store.js';
import { photoSrc } from './photo.js';
import { pictureOf } from '../core/filephoto.js';

const PAPER = '#fdf6e8', INK = '#35191b', MAROON = '#7d1f2b', MARIGOLD = '#f5b63f';
const CELL = 5;

// Ink dots on paper, bigger where the photograph is darker.
async function dotted(photo) {
  const img = await loadImage(photoSrc(photo)), w = 984, h = 554;
  const make = () => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const small = make(), s = small.getContext('2d', { willReadFrequently: true });
  cover(s, img, 0, 0, w, h);
  const data = s.getImageData(0, 0, w, h).data;
  const out = make(), g = out.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
  g.fillStyle = INK;
  for (let y = CELL / 2; y < h; y += CELL) for (let x = CELL / 2; x < w; x += CELL) {
    const i = (Math.floor(y) * w + Math.floor(x)) * 4;
    const light = (.3 * data[i] + .59 * data[i + 1] + .11 * data[i + 2]) / 255;
    // Lifted, so a face in a dim room still reads and a dark table is not one black slab.
    const dark = (1 - light ** .6) * .94;
    g.beginPath(); g.arc(x, y, CELL * .72 * Math.sqrt(dark), 0, 7); g.fill();
  }
  return out;
}
const dots = new Map();
// The same dots for the screen, the sheet of paper and the picture. Null when the photograph cannot be had.
export function halftone(photo) {
  if (!dots.has(photo)) dots.set(photo, dotted(photo).catch(() => null));
  return dots.get(photo);
}

export function faceOf(id) {
  const sprite = lookId(familyNow().sprites[id] ?? id, get().look[id]);
  return LOOK[sprite] ? portrait(sprite) : null;
}

const W = 1080, EDGE = 48, WIDE = W - EDGE * 2, GUTTER = 40, COL = (WIDE - GUTTER) / 2;
const font = (g, size, weight = 500, family = READ) => { g.font = `${weight} ${size}px ${family}`; };
const rule = (g, x, y, w, h = 2, fill = INK) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };

// Words from y downwards. Answers where they end.
function words(g, text, x, y, width, { size, weight = 500, lead = 1.32, fill = INK }) {
  font(g, size, weight); g.fillStyle = fill; g.textBaseline = 'middle';
  for (const line of wrap(g, text, width)) { g.fillText(line, x, y + size * lead / 2); y += size * lead; }
  return y;
}
// A paragraph that opens with a letter two lines tall.
function dropCap(g, text, x, y, width, size) {
  const first = [...text][0], rest = text.slice(first.length), lead = size * 1.4;
  font(g, size * 3, 700);
  const indent = g.measureText(first).width + 14;
  g.fillStyle = MAROON; g.textBaseline = 'alphabetic'; g.fillText(first, x, y + lead * 2 - size * .34);
  font(g, size); g.fillStyle = INK; g.textBaseline = 'middle';
  const narrow = wrap(g, rest, width - indent), beside = narrow.slice(0, 2);
  beside.forEach((l, i) => g.fillText(l, x + indent, y + lead * (i + .5)));
  const after = narrow.slice(2).join(' ');
  return after ? words(g, after, x, y + lead * 2, width, { size, lead: 1.4 }) : y + lead * 2;
}
function byline(g, story, x, y, size) {
  const face = faceOf(story.story.by), side = size * 2.3;
  if (face) {
    g.save(); g.translate(x + side / 2, y + side / 2); g.rotate(-.09); g.imageSmoothingEnabled = false;
    g.drawImage(face, -side / 2, -side / 2, side, side); g.restore();
  }
  font(g, size, 700); g.fillStyle = MAROON; g.textBaseline = 'middle';
  g.fillText(story.from, x + (face ? side + 18 : 0), y + side / 2);
  return y + side + 12;
}
async function photograph(g, story, x, y, width) {
  const photo = pictureOf(story.story), dot = photo && await halftone(photo);
  if (!dot) return y;
  const h = width * dot.height / dot.width;
  g.drawImage(dot, x, y, width, h);
  g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x, y, width, h);
  y += h + 8;
  const label = story.story.sample ? 'Sample photo' : !story.story.photo && 'File photo';
  return label ? words(g, label, x, y, width, { size: 24 }) + 8 : y + 8;
}
async function item(g, story, x, y, width, { head, body, cap }) {
  y = words(g, story.headline, x, y, width, { size: head, weight: 800, lead: 1.12 }) + 10;
  y = byline(g, story, x, y, Math.round(body * .85));
  if (!story.label) y = await photograph(g, story, x, y, width);
  return cap && !story.lang ? dropCap(g, story.anchor, x, y, width, body) : words(g, story.anchor, x, y, width, { size: body, lead: 1.4 });
}

async function draw(g, page) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, g.canvas.height);
  g.textAlign = 'left';
  let y = EDGE;
  font(g, 32, 700); g.fillStyle = MAROON; g.textBaseline = 'middle';
  g.fillText(page.copy, EDGE, y + 16); g.textAlign = 'right'; g.fillText(page.edition, W - EDGE, y + 16); g.textAlign = 'center';
  y += 44; rule(g, EDGE, y, WIDE, 3);
  font(g, 124, 400, TITLE); g.fillStyle = MAROON; g.fillText('Ghar Darshan', W / 2, y + 92);
  y += 170; rule(g, EDGE, y, WIDE, 6); rule(g, EDGE, y + 10, WIDE, 2); g.textAlign = 'left';
  y += 22; y = words(g, page.paper, EDGE, y, COL, { size: 30, weight: 700 });
  g.textAlign = 'right'; words(g, page.date, W - EDGE, y - 30 * 1.32, COL, { size: 30, weight: 700 }); g.textAlign = 'left';
  y += 8; rule(g, EDGE, y, WIDE, 2); y += 28;

  y = await item(g, page.lead, EDGE, y, WIDE, { head: 68, body: 38, cap: true }) + 30;

  // The shorter column takes the next story.
  const rest = [...page.seconds, ...(page.outfits ? [{ ...page.outfits, label: page.column }] : [])];
  if (rest.length) {
    rule(g, EDGE, y, WIDE, 4); y += 28;
    const across = rest.length > 1 ? 2 : 1, width = across > 1 ? COL : WIDE, ends = Array(across).fill(y);
    for (const story of rest) {
      const c = ends.indexOf(Math.min(...ends)), x = EDGE + c * (width + GUTTER);
      let at = ends[c];
      if (at > y) { rule(g, x, at, width, 1); at += 24; }
      if (story.label) at = words(g, story.label.toUpperCase(), x, at, width, { size: 28, weight: 800, fill: MAROON }) + 8;
      ends[c] = await item(g, story, x, at, width, { head: 42, body: 32 }) + 30;
    }
    const foot = Math.max(...ends);
    if (across > 1) rule(g, W / 2, y, 1, foot - y - 30);
    y = foot;
  }

  if (page.calls.length) {
    const top = y;
    y = words(g, 'Call today', EDGE + 32, y + 22, WIDE - 64, { size: 48, weight: 800, fill: MAROON }) + 6;
    for (const call of page.calls) {
      y = words(g, call.label, EDGE + 32, y, WIDE - 64, { size: 36, weight: 800 });
      y = words(g, call.ask, EDGE + 32, y, WIDE - 64, { size: 34 }) + 14;
    }
    g.strokeStyle = MARIGOLD; g.lineWidth = 8; g.strokeRect(EDGE, top, WIDE, y - top + 10);
    y += 40;
  }
  if (page.notices.length) {
    rule(g, EDGE, y, WIDE, 4); y += 20;
    for (const notice of page.notices) y = words(g, notice, EDGE, y, WIDE, { size: 30 }) + 6;
    y += 16;
  }
  rule(g, EDGE, y, WIDE, 2); y += 14;
  return words(g, `${page.copy}. Ghar Darshan.`, EDGE, y, WIDE, { size: 26, weight: 700, fill: MAROON }) + EDGE - 16;
}

const everyWord = page => JSON.stringify(page, (key, value) => (key === 'story' || key === 'photo' ? undefined : value));

// The page as a picture 1080 wide, as tall as it needs to be.
export async function paperPicture(page) {
  // Fonts first: a canvas draws with whatever has arrived, and says nothing about the rest.
  const text = everyWord(page);
  await Promise.all([document.fonts.load(`400 100px ${TITLE}`), ...[500, 700, 800].map(w => document.fonts.load(`${w} 32px ${READ}`, text))]);
  await document.fonts.ready;
  const tall = Object.assign(document.createElement('canvas'), { width: W, height: 8000 });
  const height = Math.min(tall.height, Math.ceil(await draw(tall.getContext('2d'), page)));
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height });
  canvas.getContext('2d').drawImage(tall, 0, 0);
  return new File([await new Promise(r => canvas.toBlob(r, 'image/png'))], 'ghar-darshan-paper.png', { type: 'image/png' });
}
