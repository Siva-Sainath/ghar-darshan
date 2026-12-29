// The shared home's log: what one thing may look like, and who may read it. Pure, used by the server and the browser.
// A thing is { id, kind, by, at, to, about, body }. The server sets `by` from the key; nothing a phone says can.
import { peopleIn, needsYes, wordsOf } from './feed.js';
import { topicsOf } from './topics.js';
import { needsReading } from './tongues.js';
import { familyOf, customFamily } from './families.js';
import { PRANKS, ACTS, THINGS, NOISES } from './share.js';
import { telLink } from './dial.js';
import { isFileId, mayHaveFilePhoto } from './filephoto.js';

export const MOST_BYTES = 200_000;
// The rooms a person can be in: the same ids the house is drawn with.
export const ROOM_IDS = ['living', 'chai', 'kitchen', 'archive', 'pets', 'bedroom'];
// The ways news can come in from outside the app. The server says which it was; it is never free text.
export const VIAS = ['claude', 'chatgpt', 'grok', 'muse', 'whatsapp', 'telegram', 'shortcut', 'other'];

// The only test for reading: your own things; a thing for one person only for them; else not if it is about you.
export function visibleTo(thing, person) {
  if (!person || !thing) return false;
  if (thing.by === person) return true;
  // News that is waiting for its sender's yes is theirs alone, whatever else it says.
  if (thing.kind === 'held') return false;
  // An answer goes back to whoever told the story, and to nobody else.
  if (thing.kind === 'react') return thing.to === person;
  if (thing.to) return thing.to === person;
  return Array.isArray(thing.about) && !thing.about.includes(person);
}

// The members of the family a home was opened for: { family } for a sample, { own } for a typed-in one.
// Every word of a name, and what the family calls them, counts as naming them: hiding too much is the safe side.
const typed = new Map();
export function homePeople({ family, own }) {
  // familyOf() keeps every typed-in family it builds, so each one is built once here and reused.
  const key = own ? JSON.stringify(own) : null;
  if (key && !typed.has(key)) typed.set(key, customFamily({ ...own, fid: 'home' }));
  const members = own ? familyOf('own', typed.get(key)).people : familyOf(family).people;
  return members.map(p => ({ ...p, find: [...new Set([...p.find, ...wordsOf(`${p.name} ${p.call ?? ''}`).filter(w => w.length > 1)])] }));
}

const isText = v => typeof v === 'string' && v.length <= 4000;
const isId = v => typeof v === 'string' && /^[\w:.~-]{1,80}$/.test(v);
const isNum = v => Number.isFinite(v);
const isBool = v => typeof v === 'boolean';
const isList = v => Array.isArray(v) && v.length <= 40 && v.every(x => isId(x));
const media = kind => v => typeof v === 'string' && new RegExp(`^data:${kind};( ?codecs=[\\w.,"-]{1,60};)?base64,[A-Za-z0-9+/]+={0,2}$`).test(v);
const picture = media('image/(jpeg|webp)');
// A photo is one taken on the phone, or one of the site's own sample files. Never an address somewhere else.
const isPhoto = v => picture(v) || (typeof v === 'string' && /^[\w-]{1,60}\.(jpg|webp)$/.test(v));
const isClip = media('audio/(webm|mp4|mpeg|ogg)');
const isRow = r => isText(r) || (Array.isArray(r) && r.length <= 4 && r.every(isText));
const isScene = v => v && typeof v === 'object' && Object.entries(v).every(([k, x]) => (k === 'rows'
  ? Array.isArray(x) && x.length <= 8 && x.every(isRow)
  : ['title', 'sub', 'tag', 'a', 'b', 'score', 'corner'].includes(k) && isText(x)));
// The names of a sample story's recordings.
const isAudio = v => v && typeof v === 'object' && Object.entries(v).every(([k, x]) => /^\w{1,20}$/.test(k) && /^[\w-]{1,80}$/.test(x));

// Which evening of a story told in parts.
const isSeries = v => v && typeof v === 'object' && Object.entries(v).every(([k, x]) => (k === 'title' ? isText(x) : ['part', 'of'].includes(k) && isNum(x)));

const isVia = v => VIAS.includes(v);
const said = { text: isText, clip: isClip, seconds: isNum, means: isText, at: isNum, id: isId };
// What each kind may carry: the same names the app already uses.
const KINDS = {
  story: { ...said, source: isText, headline: isText, anchor: isText, sidekick: isText, ask: isText, topics: isList, show: isId, sensitive: isBool,
    unsure: isList, people: isList, photo: isPhoto, filePhoto: isFileId, own: isBool, picture: isBool, prank: isBool, audio: isAudio, scene: isScene, sent: isBool,
    gag: isText, sample: isBool, voice: isNum, series: isSeries, via: isVia },
  picture: { ...said, words: isText, photo: isPhoto, about: v => v === 'moti', own: isBool, asked: isText, wrote: isText, hide: isList },
  // A video: the note's own recording, or the number of the one Sarvam put in another language.
  note: { ...said, video: v => typeof v === 'string' && /^(own:)?[\w:-]{4,90}$/.test(v), room: isId, private: isBool, thanked: isBool, about: isId, ask: isBool },
  reply: { ...said, storyId: isId, onAir: isBool },
  wave: { id: isId },
  // One day's question, answered. By voice or typed, but always with the words, so that names in it are seen.
  answer: { ...said, day: v => /^\d{4}-\d\d-\d\d$/.test(v) },
  react: { id: isId, storyId: isId, kind: isId },
  prank: { id: isId, at: isNum, kind: v => Object.hasOwn(PRANKS, v), words: isText, hindi: isText,
    // What a homemade trap is made of. Its photo is one taken on the phone.
    act: v => Object.hasOwn(ACTS, v), thing: v => Object.hasOwn(THINGS, v), noise: v => Object.hasOwn(NOISES, v), bait: v => isText(v) && v.length <= 90, photo: picture, clip: isClip, seconds: isNum,
    found: isNum, laughed: isBool, told: isBool },
  number: { id: isId, number: v => typeof v === 'string' && Boolean(telLink(v)) },
  held: { id: isId, text: isText, via: isVia, why: v => ['sensitive', 'unsure', 'unread'].includes(v), means: isText },
};
const NEEDS = { story: ['id', 'headline', 'anchor'], react: ['storyId', 'kind'], prank: ['kind'], number: ['number'], held: ['text', 'why'], answer: ['day', 'text'] };
// Fields the app keeps on its own objects that are dropped: who it is from is the server's to say, and the rest stays on the phone.
const DROPPED = ['by', 'from', 'to', 'live', 'said', 'heardBy', 'hook', 'rests'];

const size = x => new TextEncoder().encode(JSON.stringify(x)).length;
const no = why => ({ ok: false, why });

// A thing with `by` already set from the key, checked and finished: { ok, thing } or { ok: false, why }.
// `people` come from homePeople(). `known` is what is already written down about the story in hand: for a reaction
// or reply, what it answers, as { by, to, about }, already known to be visible to the sender.
export function check(thing, people, known) {
  const target = ['react', 'reply'].includes(thing?.kind) ? known : undefined;
  if (!thing || typeof thing !== 'object' || Array.isArray(thing)) return no('bad thing');
  if (size(thing) > MOST_BYTES) return no('too big');
  const { id, kind, by, at, body } = thing;
  if (!Object.keys(thing).every(k => ['id', 'kind', 'by', 'at', 'to', 'about', 'body'].includes(k))) return no('unknown field');
  if (!Object.hasOwn(KINDS, kind)) return no('unknown kind');
  if (!isId(id) || !body || typeof body !== 'object' || Array.isArray(body)) return no('bad thing');
  const member = x => people.some(p => p.id === x);
  if (!member(by)) return no('unknown person');

  const shape = KINDS[kind], kept = {};
  for (const [key, value] of Object.entries(body)) {
    if (Object.hasOwn(shape, key)) {
      if (value === null || value === undefined) continue;
      if (!shape[key](value)) return no(key === 'photo' || key === 'clip' ? 'bad media' : key === 'unsure' ? 'unsure' : 'bad field');
      kept[key] = value;
    } else if (!DROPPED.includes(key)) return no('unknown field');
  }
  if ((NEEDS[kind] ?? []).some(key => !kept[key])) return no('bad thing');
  if (kept.unsure?.length) return no('unsure');

  // Who it is for. The app writes this inside its objects too, so a private thing must never go out to all by mistake.
  const asked = [thing.to, body.to].filter(x => x !== undefined && x !== null && x !== 'all');
  if (!asked.every(member) || new Set(asked).size > 1) return no('unknown person');
  let to = asked[0];
  if (kind === 'react') to = target?.by;
  if (kind === 'held') to = by;
  // An answer to something private stays between the same two.
  if (kind === 'reply' && target?.to) to = target.by === by ? target.to : target.by;
  if ((kind === 'react' || kind === 'prank') && !member(to)) return no(kind === 'react' ? 'no such story' : 'bad thing');
  if (kind === 'answer' && to) return no('bad thing');
  // A wave is from one person to one other.
  if (kind === 'wave' && (!member(to) || to === by)) return no('bad thing');
  if (kept.private && !to) return no('bad thing');
  // An answer to one person goes to the teller, or to somebody who can see the story: never to the one it hides from.
  if (kind === 'reply' && to && target && to !== target.by && !visibleTo({ by: target.by, to: target.to, about: target.about, kind: 'story' }, to)) return no('no such story');

  // Who it is about: what the phone says, joined with everyone its words name. A phone can add to this, never take away.
  if (thing.about !== undefined && !Array.isArray(thing.about)) return no('bad thing');
  const told = [...(thing.about ?? []), ...(kept.people ?? []), ...(kept.hide ?? [])];
  if (told.length > 120 || !told.every(member)) return no('unknown person');
  const words = [];
  const read = v => { if (typeof v === 'string') words.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(read); };
  for (const [key, value] of Object.entries(kept)) if (!['photo', 'filePhoto', 'clip', 'id', 'storyId', 'people', 'hide', 'unsure', 'number', 'via', 'why'].includes(key)) read(value);
  // Characters nobody can see must not hide a name.
  const text = words.join(' . ').normalize('NFKC').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '');
  const ref = typeof kept.about === 'string' ? kept.about.split(':').at(-1) : null;
  const about = [...new Set([...told, ...(known?.about ?? []), ...peopleIn(text, people, by), ...(member(ref) ? [ref] : [])])].filter(x => x !== by && member(x));

  if (!to) {
    // Our word checks read English letters only. Words in other letters need their English meaning first.
    if (needsReading(text) && !(kept.means?.trim() && !needsReading(kept.means))) return no('unread');
    const sensitive = kept.sensitive || needsYes(text) || topicsOf(text).includes('health');
    // Big news about somebody else is theirs to tell. It may still go to one person.
    if (sensitive && about.length && kind !== 'react') return no('sensitive');
  }

  const out = { ...kept };
  if (kind === 'story') Object.assign(out, { by, people: [by, ...about], sensitive: Boolean(kept.sensitive || needsYes(text) || topicsOf(text).includes('health')), unsure: [] });
  else out.from = by;
  // A file photo only ever goes with news for everyone that may have one, whatever the phone says.
  if (out.filePhoto && (to || !mayHaveFilePhoto(out))) delete out.filePhoto;
  if (kind === 'picture') Object.assign(out, { to: to ?? 'all', hide: about });
  else if (kind === 'note' || kind === 'prank') out.to = to ?? 'all';
  const done = { id, kind, by, at: isNum(at) ? Math.min(at, Date.now()) : Date.now(), ...(to && { to }), about, body: out };
  return size(done) > MOST_BYTES ? no('too big') : { ok: true, thing: done };
}
