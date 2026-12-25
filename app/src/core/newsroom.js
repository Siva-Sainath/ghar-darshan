// One message in, one decision out. Fixed steps, each recorded so the family can see how a line became news.
import { peopleIn, unsureWords, isNews, needsYes } from './feed.js';
import { topicsOf } from './topics.js';
import { refusalFor, REFUSAL } from './safety.js';
import { added } from './factcheck.js';

const clip = (t, n) => t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '')}…`;

// The writer that cannot invent: it only quotes. Used with no server, and when the fact check fails.
export function quoteScript(text, sender) {
  const words = text.trim().replace(/\s+/g, ' ').replace(/[\p{Extended_Pictographic}\ufe0f]/gu, '').trim();
  return {
    headline: clip(`${sender.name}: “${words}”`, 70),
    anchor: `A message from ${sender.name}, in their own words: “${clip(words, 220)}”.`,
    sidekick: null,
    ask: `Call ${sender.name} and ask.`,
  };
}

// message: { id, by, text, photo?, voice? }. writer(message, sender) may return a script; it is checked here.
export async function toStory(message, members, { writer } = {}) {
  const sender = members.find(m => m.id === message.by);
  const text = (message.text ?? '').trim();
  const trace = [];
  const step = (name, result) => trace.push({ name, result });
  if (!isNews(text) && !needsYes(text)) { step('News check', 'Ordinary chat. It stays in the chat.'); return { kind: 'chat', trace }; }
  step('News check', 'Looks like news.');
  const refusal = refusalFor(text);
  if (refusal) { step('Kindness check', 'Stopped before the writer.'); return { kind: 'refused', why: REFUSAL[refusal], trace }; }
  step('Kindness check', 'Nothing unkind, nobody famous.');

  let written = null, note = 'No writer connected, so Tara quotes the message.';
  if (writer) written = await writer(message, sender).catch(() => null);
  if (written?.refused) { step('Kindness check', 'The server declined.'); return { kind: 'refused', why: REFUSAL[written.refused] ?? REFUSAL.abuse, trace }; }
  if (written?.news === false) { step('Writer', 'The server judged this ordinary chat.'); return { kind: 'chat', trace }; }

  const names = members.map(m => m.name);
  const people = [...new Set([sender.id, ...peopleIn(text, members, sender.id)])];
  const unsure = unsureWords(text, members, sender.id);
  step('Who is it about', unsure.length ? `Not sure who “${unsure.join('”, “')}” is. The story waits.` : `${people.map(id => members.find(m => m.id === id).name).join(', ')}. None of them will see it.`);

  let script = quoteScript(text, sender);
  if (written?.anchor) {
    const extra = added([written.headline, written.anchor, written.sidekick ?? ''].join('. '), text, names);
    if (extra.length) note = `The draft added “${extra.join(', ')}”, so it was thrown away. Tara quotes the message.`;
    else { script = { ...script, ...written }; note = 'Written by Sarvam 105B.'; }
  }
  step('Writer', note);
  step('Fact check', 'Every name and number in the script is in the message.');

  const topics = written?.topics?.length ? written.topics : topicsOf(text);
  const sensitive = needsYes(text) || Boolean(written?.sensitive) || topics.includes('health');
  const story = {
    id: `m-${message.id}`, by: sender.id, people, unsure, sensitive, source: text, live: true,
    topics: topics.length ? topics : ['funny'], show: sensitive && topics.includes('health') ? 'tender' : topics.includes('celebrations') ? 'card' : topics.includes('arrivals') ? 'board' : 'matchbox',
    photo: message.photo, audio: {}, ...script,
    scene: { title: sender.name, sub: 'From the family chat', rows: topics.includes('arrivals') ? [['From', sender.name]] : [] },
  };
  if (story.show === 'tender') story.sidekick = null;
  step('Consent', sensitive ? 'Big news. It waits for a yes from the person it is about. Silence means no.' : 'Everyday news. No yes needed.');
  return { kind: unsure.length ? 'unsure' : sensitive ? 'waiting' : 'story', story, trace };
}
