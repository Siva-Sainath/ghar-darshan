// One message in, one decision out. Fixed steps, each recorded so the family can see how a line became news.
import { isShoutout } from './programmes.js';
import { peopleIn, unsureWords, isNews, needsYes } from './feed.js';
import { topicsOf } from './topics.js';
import { refusalFor, REFUSAL } from './safety.js';
import { added } from './factcheck.js';
import { needsReading } from './tongues.js';

const clip = (t, n) => t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '')}…`;

// The writer that cannot invent: it only quotes. Used with no server, and when the fact check fails.
export function quoteScript(text, sender) {
  const words = text.trim().replace(/\s+/g, ' ').replace(/[\p{Extended_Pictographic}\ufe0f]/gu, '').trim();
  return {
    headline: clip(`${sender.name}: “${words}”`, 70),
    anchor: `A message from ${sender.name}, in their own words: “${clip(words, 220).replace(/\.$/, '')}”.`,
    sidekick: null,
    ask: `Call ${sender.name} and ask.`,
  };
}

// message: { id, by, text, photo?, voice? }. writer(message, sender) may return a script; it is checked here.
// The writer also says what the message means in plain English, whatever language it was in. Every word
// check reads that. `always` is for things that were meant for the TV, like a captioned photo.
export async function toStory(message, members, { writer, always } = {}) {
  const sender = members.find(m => m.id === message.by);
  const text = (message.text ?? '').trim();
  const latin = !needsReading(text);
  const trace = [];
  const step = (name, result) => trace.push({ name, result });
  const chat = () => { step('News check', 'Ordinary chat. It stays in the chat.'); return { kind: 'chat', trace }; };
  const refused = why => { step('Kindness check', 'Stopped before the TV.'); return { kind: 'refused', why: REFUSAL[why] ?? REFUSAL.abuse, trace }; };
  if (latin && !always && text.split(/\s+/).length < 3 && !needsYes(text)) return chat();
  if (refusalFor(text)) return refused(refusalFor(text));

  const written = writer ? await writer(message, sender).catch(() => null) : null;
  if (written?.refused) return refused(written.refused);
  const means = written?.means?.trim();
  if (!latin && !means) { step('Writer', 'Nobody has read this yet. It waits.'); return { kind: 'unread', trace }; }
  const read = means || text;
  const big = needsYes(text) || needsYes(read) || Boolean(written?.sensitive);
  if (!always && !big && !(written?.news ?? isNews(read))) return chat();
  step('News check', 'Looks like news.');
  if (refusalFor(read)) return refused(refusalFor(read));
  step('Kindness check', 'Nothing unkind, nobody famous.');

  const names = members.map(m => m.name);
  const people = [...new Set([sender.id, ...peopleIn(read, members, sender.id), ...(latin ? peopleIn(text, members, sender.id) : [])])];
  const unsure = unsureWords(read, members, sender.id);
  step('Who is it about', unsure.length ? `Not sure who “${unsure.join('”, “')}” is. The story waits.` : `${people.map(id => members.find(m => m.id === id).name).join(' and ')}: they won’t be shown this one.`);

  let script = latin ? quoteScript(text, sender) : { headline: clip(`From ${sender.name}: ${means}`, 70), anchor: clip(means, 220), sidekick: null, ask: `Call ${sender.name} and ask.` };
  let note = 'No writer connected, so Tara quotes the message.';
  if (written?.anchor) {
    const { headline, anchor, sidekick = null, ask = script.ask } = written;
    const extra = added([headline, anchor, sidekick ?? ''].join('. '), `${text} ${read}`, names);
    if (extra.length) note = `The draft added “${extra.join(', ')}”, so it was thrown away. Tara quotes the message.`;
    else { script = { headline, anchor, sidekick, ask }; note = 'Wrote it, then checked that nothing was added.'; }
  }
  step('Writer', note);
  step('Fact check', 'Every name and number is in the message.');

  const topics = written?.topics?.length ? written.topics : topicsOf(read);
  const sensitive = big || topics.includes('health');
  const story = {
    id: `m-${message.id}`, by: sender.id, people, unsure, sensitive, source: text, ...(means && { means }), live: true,
    topics: topics.length ? topics : ['funny'], show: sensitive && topics.includes('health') ? 'tender' : !sensitive && isShoutout(read) ? 'shoutout' : topics.includes('celebrations') ? 'card' : topics.includes('arrivals') ? 'board' : 'matchbox',
    photo: message.photo, audio: {}, ...script,
    scene: { title: sender.name, sub: 'From the family chat', rows: topics.includes('arrivals') ? [['From', sender.name]] : [] },
  };
  if (story.show === 'tender') story.sidekick = null;
  step('Consent', sensitive ? 'Big news. It waits for a yes from the person it is about. Silence means no.' : 'Everyday news. No yes needed.');
  return { kind: unsure.length ? 'unsure' : sensitive ? 'waiting' : 'story', story, trace };
}
