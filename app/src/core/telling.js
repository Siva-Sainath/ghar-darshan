// How a message in any Indian language becomes news in another: understand it, tell it, then check nothing was added.
// `ask(system, user, shape, size)` is one question to Sarvam 105B that returns an object, or null.
import { TONGUES, digitsIn, wellWritten } from './tongues.js';
import { added } from './factcheck.js';

const text = { type: 'string' }, yes = { type: 'boolean' };

export const UNDERSTAND = `You read one message from a person to their own family in India, in any language or mix of languages.
means: the message in plain English, in 1 to 4 short sentences, using their name instead of "I". State it directly: "Nani made pickle", never "Nani told the family that", "Nani stated that" or "Nani asked the family to". Use what the words mean in an Indian home: putting avakaya or achaar means making pickle, not planting; a buffalo giving a calf means the buffalo gave birth. Leave out greetings and pet names (nanna, kanna, beta said to someone younger). If they ask the listener something, leave that question out: you do not know who the listener is, so never guess a name. Keep home words such as papad, avakaya, Nani, Maa. Keep every number as digits. Add nothing.
news: true if it tells the family something that happened or will happen. false for a greeting, a question or a one-word reply.
unkind: true if it insults or threatens someone.
famous: the name of the real politician, film star, cricketer or other public person it talks about. none if there is no such person. A film, a song, a book, a team or a match is not a person, and neither is anyone in the family.
private: true if it is about an engagement, wedding, baby, illness, hospital, death, divorce, job loss or money trouble of a person in the family. An animal having young is not private.`;

// "Ammamma asked when he would come" is a question for one listener, not news for all of them.
export function withoutQuestions(means) {
  const all = means.match(/[^.!?।]+[.!?।]*/g) ?? [], kept = all.filter(s => !/\?\s*$|\basked (?:\w+ )?(?:when|if|whether|why|what|how|where|who)\b/i.test(s));
  return kept.length ? kept.join('').trim() : means;
}

export const understand = (ask, sender, said, names = [], asked = '') =>
  ask(UNDERSTAND, `Speaker: ${sender}${names.length ? `\nPeople in this family: ${names.join(', ')}. When one of them is named, in any script, spell the name exactly like this.` : ''}${asked ? `\nThey were asked: “${asked}” Say what they answered so that it makes sense without the question. An answer about the old days is news.` : ''}\nThey said: ${said}`, { means: text, news: yes, unkind: yes, famous: text, private: yes }, 400);

const TELL = `You write one item for a family's own TV news. You sound like a warm cousin on the phone: everyday words, contractions, the way people talk at home. No jokes, puns or punchlines, no news-anchor phrases, and no exclamation marks unless the message has one.
headline: under 8 words. Who, and what they did.
anchor: as many short sentences as the message has things to say, 3 at most. A short message gets 1 sentence; do not fill it out. Who and what first. If the message has numbers, use each one, as digits. If it has none, use none. Only what happened: never say that someone told, shared or spoke about it, and never mention the TV.
ask: 1 short sentence, telling the viewer to call this person and ask one thing about it.
Never add a fact, feeling, reason, place, number or name that is not in the message. If a person only spoke of something, do not say they saw it, watched it or did it.`;

const PUT = name => `You put a family TV news item into ${name}, the way ${name} speakers talk at home. Not book language.
Say exactly the same things: the same person does the same thing, with the same numbers as digits. Do not add or leave out anything.
Family names such as Nani, Dadi, Achan or Bebe are what this person is called. Write the same sound in ${name} letters. Never swap it for another family word, unless you are told below what the viewer calls them; then use exactly that word everywhere.
Always speak about the person, never as the person: no "I" or "we", even though their own words use it.
The sender's own words are there to help you pick the right home words.`;

const BACK = 'Translate this into plain English, word for word. If a sentence says something odd or impossible, keep it exactly as it is. Do not correct it.';
const SAME = `Compare two versions of a small family news item. A is the truth. B was translated from another language, so wording, spelling of names, "jars" or "bottles", and he, she or they may differ. That is fine.
who: in B, who does each thing? Answer in a few words.
wrong: true only if in B a different person or animal does the thing, a different thing happens, a person has become a different relative, B speaks as "I" or "we", or B states a fact that A does not have.`;

const EXTRA = `Compare a family news item with the message it came from. Go through the news one sentence at a time.
extra: every claim in the news that the message does not state, however likely or small, such as where or how something was found, what someone saw, felt or did next. Write none if there is none.
wrong: true if extra is not none, or if the wrong person does something. The same facts in other words, or said twice, are fine.`;

const whole = o => `${o.headline}. ${o.anchor} ${o.ask}`;
const shaped = o => o?.headline?.trim() && o.anchor?.trim() && o.ask?.trim();

// The item in English, from what the message means. Null when it can't be told truthfully.
export async function tell(ask, { sender, means, she, names = [] }) {
  let note = '';
  for (let go = 0; go < 3; go++) {
    const out = await ask(TELL, `Person: ${sender}${who(she)}\nMessage: ${means}${note}`, { headline: text, anchor: text, ask: text }, 300);
    if (!shaped(out)) continue;
    const bad = [...drift(whole(out), means, out.anchor), ...added(whole(out), means, [sender, ...names])];
    if (bad.length) { note = `\nLast time these were wrong: ${bad.join(', ')}. Use only the numbers and names in the message.`; continue; }
    const check = await ask(EXTRA, `Message: ${means}\nNews: ${out.headline}. ${out.anchor}`, { extra: text, wrong: yes }, 120);
    if (check?.wrong === false) return out;
    note = `\nLast time this was added or wrong: ${check?.extra ?? 'something'}. Leave it out.`;
  }
  // Nothing written came out right: the plain meaning is still true, so that is what is read.
  return means.length <= 400 ? { headline: `News from ${sender}`, anchor: means, ask: `Call ${sender} and ask about it.` } : null;
}
const who = she => she === true ? ' (a woman)' : she === false ? ' (a man)' : '';
const drift = (all, truth, anchor) => { const said = digitsIn(truth); return [...digitsIn(all).filter(n => n !== '1' && !said.includes(n)), ...said.filter(n => !digitsIn(anchor).includes(n))]; };

// Is this item, in another language, still the same news? It is put back into English by someone who has not seen the truth.
export async function same(ask, item, news, calls = []) {
  const back = await ask(BACK, `${news.headline}. ${news.anchor}`, { english: text }, 300);
  if (!back?.english) return false;
  const check = await ask(SAME, `A: ${item.headline}. ${item.anchor}\nB: ${back.english}${calls.length ? `\nIn B ${calls.map(c => `${c.name} is called ${c.as}, mother, father or grandparent, which is right`).join('. ')}.` : ''}`, { who: text, wrong: yes }, 120);
  return check?.wrong === false;
}

// The same item in another language, or null when two tries did not come out the same.
export async function putInto(ask, { sender, she, item, said, to, calls = [], names = [] }) {
  for (let go = 0; go < 2; go++) {
    const out = await ask(PUT(TONGUES[to].name), `${sender}${who(she)}\nTheir own words: ${said ?? item.anchor}\n\nheadline: ${item.headline}\nanchor: ${item.anchor}\nask: ${item.ask}${names.length ? `\nNames in this family, to be written by their sound: ${names.join(', ')}.` : ''}${calls.map(c => `\nThe viewer calls ${c.name} “${c.word}”.`).join('')}${go ? '\n(The last try changed who did what. Be careful.)' : ''}`, { headline: text, anchor: text, ask: text }, 600);
    if (shaped(out) && wellWritten(whole(out), to) && !drift(whole(out), `${whole(item)}`, `${whole(out)}`).length && await same(ask, item, out, calls)) return out;
  }
  return null;
}
