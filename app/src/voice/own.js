// Someone's own message, in your language and still in their voice. Asked for once, and only if they said yes.
import { asWav } from '../ui/wav.js';
import { tongueIn } from '../core/tongues.js';

const made = new Map();
// Is there anything to do? Hindi and Marathi share letters, so a Hindi message is never "translated" into Marathi by guess.
export const needsOwn = (thing, to) => {
  if (!thing?.own || !thing.clip || !(thing.words ?? thing.source)?.trim()) return false;
  const from = tongueIn(thing.words ?? thing.source);
  return from !== to && !(from === 'hi' && to === 'mr');
};
export function ownVoice(thing, to, she) {
  if (!needsOwn(thing, to)) return Promise.resolve(null);
  const words = thing.words ?? thing.source, key = `${to}|${thing.clip.length}|${words}`;
  if (!made.has(key)) made.set(key, (async () => {
    const res = await fetch('/api/own', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(25_000), body: JSON.stringify({ clip: await asWav(thing.clip), text: words, to, she, agreed: true }) });
    if (!res.ok) throw new Error('own');
    const { text, audio } = await res.json();
    return { text, clip: `data:audio/mpeg;base64,${audio}`, tongue: to };
  })().catch(() => { made.delete(key); return null; }));
  return made.get(key);
}
