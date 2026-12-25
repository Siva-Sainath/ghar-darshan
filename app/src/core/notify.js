// When a notification may go, and what it says. Pure. The words come only from together.json, filled with a
// count, a name or a time, so nothing anyone wrote can ever appear in one.
import together from '../data/together.json' with { type: 'json' };
import { inQuietHours } from './bulletin.js';

export const DAILY = 2;
const KINDS = together.notify.kinds;
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const fill = (text, data) => text.replace(/\{(count|name|time)\}/g, (_, key) => data[key] ?? '');

// `on` is which kinds this person has left on, `sent` the times of earlier notices, `member` who they are.
export function notice({ kind, data = {}, on, sent = [], member, now = new Date() }) {
  if (!KINDS[kind] || !on[kind]) return null;
  if (sent.filter(t => sameDay(t, now)).length >= DAILY) return null;
  if (member && inQuietHours(member, now)) return null;
  if ((KINDS[kind].title + KINDS[kind].body).match(/\{(\w+)\}/g)?.some(k => data[k.slice(1, -1)] === undefined)) return null;
  return { title: fill(KINDS[kind].title, data), body: fill(KINDS[kind].body, data), tag: `ghar-${kind}` };
}
// What was left for someone, said without saying what it is.
export const kindOfNote = note => (note.clip ? 'voice' : 'gift');
