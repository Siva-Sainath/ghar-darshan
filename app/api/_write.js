// One message understood and told in English. api/write.js answers the page with this, and api/_inbox.js
// uses it for messages that reach the server on their own.
import { withoutQuestions, understand, tell } from '../src/core/telling.js';

// null when it was not understood. Else { refused }, or { means, news, sensitive } with the item or `unsure`.
export async function newsOf(ask, { sender, she, text, names = [], asked = '' }) {
  // The model now and then answers in a shape that cannot be read. It is asked once more before giving up.
  let read = await understand(ask, sender, text, names, asked);
  if (!read?.means?.trim()) read = await understand(ask, sender, text, names, asked);
  if (!read?.means?.trim()) return null;
  if (read.unkind) return { refused: 'abuse' };
  if (read.famous === true || !/^\W*(none|no|no one|nobody|n\/a)?\W*$/i.test(read.famous || '')) return { refused: 'public' };
  const facts = { means: withoutQuestions(read.means.trim()), news: read.news !== false, sensitive: Boolean(read.private) };
  if (!facts.news) return facts;
  const told = await tell(ask, { sender, means: facts.means, she, names });
  return told ? { ...facts, ...told } : { ...facts, unsure: true };
}
