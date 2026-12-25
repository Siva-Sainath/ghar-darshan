// One picture and its words on a card, as a file any app can take.
import { shareFile } from './photo.js';
export { shareFile };
export const loadImage = src => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
// Fills a box with a picture, cutting what doesn't fit. `zoom` and `shift` let it drift slowly.
export function cover(g, img, x, y, w, h, zoom = 1, shift = 0) {
  const k = Math.max(w / img.width, h / img.height) * zoom, iw = img.width * k, ih = img.height * k;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.drawImage(img, x + (w - iw) / 2 + shift * (iw - w) / 2, y + (h - ih) / 2, iw, ih); g.restore();
}
export function wrap(g, text, width) {
  const lines = []; let line = '';
  for (const word of String(text).split(/\s+/)) { const next = line ? `${line} ${word}` : word; if (g.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next; }
  return line ? [...lines, line] : lines;
}
export const READ = "'Anek Latin Variable', 'Anek Telugu Variable', 'Anek Devanagari Variable', 'Anek Tamil Variable', 'Anek Malayalam Variable', 'Anek Kannada Variable', 'Anek Gujarati Variable', 'Anek Gurmukhi Variable', 'Anek Bangla Variable', 'Anek Odia Variable', system-ui, sans-serif", TITLE = "'Shrikhand', 'Anek Latin Variable', sans-serif";
export async function postcard({ photo, words, by, family }) {
  const img = await loadImage(photo), c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), g = c.getContext('2d');
  await document.fonts.ready;
  g.fillStyle = '#f8edd2'; g.fillRect(0, 0, 1080, 1350); cover(g, img, 50, 50, 980, 930);
  g.fillStyle = '#3b2418'; g.font = `600 58px ${READ}`; g.textBaseline = 'top';
  const lines = wrap(g, words || 'From home', 960).slice(0, 3); lines.forEach((l, i) => g.fillText(l, 60, 1010 + i * 68));
  g.font = `500 38px ${READ}`; g.fillStyle = '#97432a'; g.fillText(`${by}, ${family}`, 60, 1262); g.textAlign = 'right'; g.font = `600 38px ${TITLE}`; g.fillText('Ghar Darshan', 1020, 1262);
  return new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .9))], 'from-home.jpg', { type: 'image/jpeg' });
}
