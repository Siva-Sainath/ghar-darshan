// A message in, family news out, with Sarvam 105B. It understands the message in the language it was said in,
// writes it for the person watching in theirs, and a second pass checks nothing was added.
import { guard } from './_guard.js';
import { chat, json } from './_sarvam.js';
import { withoutQuestions, understand, tell, putInto } from '../src/core/telling.js';
import { TONGUES } from '../src/core/tongues.js';

const short = (v, n) => typeof v === 'string' && v.trim() && v.length <= n;

// { text, sender } gives the item in English. { item, sender, to } puts a finished item into another language.
export async function POST(request) {
  const stop = guard(request, 'write', 80);
  if (stop) return stop;
  const { text, asked, sender, she, item, to, names = [], calls = [] } = await request.json().catch(() => ({}));
  if (!short(sender, 40) || !Array.isArray(names) || names.length > 40 || !names.every(n => short(n, 40))) return json({ error: 'say who it is from' }, 400);
  if (item) {
    if (!TONGUES[to] || !short(item.headline, 160) || !short(item.anchor, 500) || !short(item.ask, 200) || (text && !short(text, 600))
      || !Array.isArray(calls) || calls.length > 8 || !calls.every(c => short(c?.name, 40) && short(c.word, 30) && short(c.as, 20))) return json({ error: 'nothing to tell' }, 400);
    const told = await putInto(chat, { sender, she, item, said: text, to, calls, names });
    return json(told ? { to, ...told } : { to, unsure: true });
  }
  if (!short(text, 600)) return json({ error: 'say something short' }, 400);
  const read = await understand(chat, sender.trim(), text.trim(), names, short(asked, 160) ? asked.trim() : '');
  if (!read?.means?.trim()) return json({ error: 'not understood' }, 502);
  if (read.unkind) return json({ refused: 'abuse' });
  if (read.famous === true || !/^\W*(none|no|no one|nobody|n\/a)?\W*$/i.test(read.famous || '')) return json({ refused: 'public' });
  const facts = { means: withoutQuestions(read.means.trim()), news: read.news !== false, sensitive: Boolean(read.private) };
  if (!facts.news) return json(facts);
  const told = await tell(chat, { sender: sender.trim(), means: facts.means, she, names });
  return json(told ? { ...facts, ...told } : { ...facts, unsure: true });
}
