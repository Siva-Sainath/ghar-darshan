// What the family sends in, and what of it may be on the TV. Pure: the store does the saving and asking.
import { toStory } from './newsroom.js';
import { peopleIn } from './feed.js';
import { needsReading } from './tongues.js';
import { PRANKS } from './share.js';
import { fileLibrary, mayHaveFilePhoto, pickPhoto } from './filephoto.js';

// Pictures, voices, lines about the dog and pranks that were found out. Anything for one person stays out.
export function sharedThings({ pictures = [], moti = [], pranks = [], noPranks = [] }) {
  const open = x => !x.to || x.to === 'all';
  return [
    ...pictures.filter(open).map(p => ({ id: p.id, by: p.from, text: p.words ?? '', photo: p.photo, clip: p.clip, seconds: p.seconds, own: p.own, asked: p.asked, hide: p.hide, at: p.at })),
    ...moti.filter(x => x.what === 'said' && open(x)).map(x => ({ id: x.id, by: x.from, text: x.words, at: x.at, moti: true })),
    ...pranks.filter(p => p.found && !noPranks.includes(p.to)).map(p => ({ id: p.id, by: p.from, at: p.found, prank: { to: p.to, kind: p.kind } })),
  ];
}

const wordCount = text => text.split(/\s+/).filter(Boolean).length;
const PRANK_LINES = { own: 'walked into a homemade trap', jump: 'looked very closely, and jumped', bounce: 'was buried in bouncing laddoos', spider: 'chased a spider across the screen', holi: 'got an early Holi', cow: 'found a cow in the living room', slippers: 'waded through a flood of slippers', lizard: 'met a rubber lizard', names: 'found the name tags swapped', upside: 'saw the room turn upside down', boxes: 'opened a box inside a box', motis: 'saw nine Motis', station: 'heard a railway announcement at home', calls: 'found 42 missed calls', breaking: 'was a suspect in a laddoo case', powercut: 'sat through a power cut', monkey: 'chased a monkey for their glasses', chappal: 'met a flying chappal', rishta: 'hid from a rishta aunty' };

function prankStory({ id, by, at, prank: { to, kind } }, members) {
  const name = x => members.find(m => m.id === x)?.name;
  if (!PRANKS[kind] || !name(by) || !name(to)) return { kind: 'chat' };
  return {
    kind: 'story',
    story: {
      id: `m-${id}`, by, people: [by, to], unsure: [], sensitive: false, live: true, sent: true, prank: true, at,
      topics: ['funny'], show: 'matchbox', audio: {}, sidekick: null, source: '',
      headline: `${name(to)} ${PRANK_LINES[kind]}`,
      anchor: `${name(by)} played a prank. ${name(to)} ${PRANK_LINES[kind]}.`,
      ask: `Call ${name(to)} and ask what they did first.`,
      scene: { title: name(by), sub: 'Prank report', rows: [] },
    },
  };
}

// One thing in, one decision out: { kind: 'story' | 'waiting' | 'unsure' | 'chat' | 'refused' | 'unread', story?, why? }.
// A story that came with nothing to show gets its file photo here, once, so every phone shows the same one.
// `used` answers the file photos told so far, oldest first, and `take` hears which one was chosen.
export async function newsFrom(message, members, { writer, library = fileLibrary, used = () => [], take } = {}) {
  const out = await decided(message, members, writer), { story } = out;
  // Sultan is a real dog, so a stranger's dog is never put up for him.
  if (!story || message.photo || message.video || message.moti || !mayHaveFilePhoto(story)) return out;
  const id = pickPhoto(await library().catch(() => []), story, members, used());
  if (!id) return out;
  take?.(id);
  return { ...out, story: { ...story, filePhoto: id } };
}

async function decided(message, members, writer) {
  if (message.prank) return prankStory(message, members);
  const sender = members.find(m => m.id === message.by), text = (message.text ?? '').trim();
  if (!sender) return { kind: 'chat' };
  const { photo } = message, mark = { sent: true, at: message.at, ...(photo && wordCount(text) <= 4 && { picture: true }) };
  const about = story => [...new Set([...story.people, ...(message.hide ?? [])])];
  if (!text) {
    // A voice nobody has written down cannot be checked, so it stays off.
    if (!photo || message.clip) return { kind: 'chat', ...(message.clip && { why: 'no-words' }) };
    const story = {
      id: `m-${message.id}`, by: sender.id, people: [sender.id], unsure: [], sensitive: false, live: true, source: '',
      topics: ['memories'], show: 'matchbox', photo, audio: {}, sidekick: null,
      headline: `${sender.name} sent a picture`, anchor: `${sender.name} sent a picture.`, ask: `Call ${sender.name} and ask about it.`,
      scene: { title: sender.name, sub: 'A picture from home', rows: [] },
    };
    story.people = about(story);
    return { kind: 'story', story: { ...story, ...mark }, trace: [{ name: 'Picture', result: 'No words came with it, so Tara says who sent it and nothing more.' }] };
  }
  const out = await toStory(message, members, { writer, always: Boolean(photo || message.moti) });
  if (!out.story) return out;
  const story = { ...out.story, ...mark, people: about(out.story) };
  // A few words under a photo are read out as they are.
  if (mark.picture && !needsReading(text)) Object.assign(story, { headline: `${sender.name} sent a picture`, anchor: `${sender.name} sent a picture. It says, “${text}”.`, ask: `Call ${sender.name} and ask about it.` });
  return { ...out, story };
}

// Who the English meaning names, so a picture's words in another script still stay off their own wall.
export const namedIn = (story, members) => peopleIn(story.means ?? story.source ?? '', members, story.by).filter(id => id !== story.by);
