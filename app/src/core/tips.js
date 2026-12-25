// Input from outside agents. A tip is only ever text to show the family. It can set nothing else.
import { refusalFor } from './safety.js';

export function readTip(body) {
  const source = typeof body?.source === 'string' ? body.source.replace(/[^\p{L}\p{N} .&'-]/gu, '').trim().slice(0, 40) : '';
  const text = typeof body?.text === 'string' ? body.text.replace(/\s+/g, ' ').trim() : '';
  if (!source) return { error: 'source is required' };
  if (text.length < 3 || text.length > 500) return { error: 'text must be 3 to 500 characters' };
  if (refusalFor(text)) return { error: 'declined' };
  let url = null;
  try { if (body.url && new URL(body.url).protocol === 'https:') url = new URL(body.url).href; } catch { /* a bad link is dropped */ }
  return { tip: { source, text, url } };
}
