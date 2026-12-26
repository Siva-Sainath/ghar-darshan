// What the family has said and chosen. Saved on this device only.
import { useSyncExternalStore } from 'react';
import { familyOf } from '../core/families.js';
import { newsFrom, sharedThings, namedIn } from '../core/submissions.js';
import { createDirector } from '../core/director.js';
import { mayAir } from '../core/bulletin.js';
import { episodeFor } from '../core/episode.js';
import { open as openGift } from '../core/gifts.js';
import { answersTo } from '../core/family.js';
import { checkPicture, makePrank, KEEP_PICTURES } from '../core/share.js';
import { goodYear, titleFrom } from '../core/memories.js';
import reactions from '../data/reactions.json';
import { createVoice } from '../voice/voice.js';
import { toldFor, getReady, deskNow, tongueNow } from './telling.js';
import { ownVoice } from '../voice/own.js';

// This device: which family, and how the screen behaves.
const DEVICE = 'ghar-device-v1';
const DEVICE_KEYS = ['family', 'own', 'muted', 'quiet', 'big', 'contrast', 'still', 'style'];
// Yours alone, and kept apart for each family.
const KEY = 'ghar-darshan-v3';
// The things in the house everyone shares; other tabs on this device see them change.
const SHARED = 'ghar-shared-v1';
const MINE = ['viewer', 'room', 'sent', 'arrived', 'results', 'yes', 'off', 'prefs', 'silent', 'way', 'heard', 'needs', 'greeted', 'look', 'notify', 'visited', 'noticed', 'asked', 'seenPics'];
const OURS = ['decor', 'diyas', 'notes', 'gifts', 'reactions', 'memories', 'here', 'recipes', 'sat', 'moti', 'pictures', 'pranks', 'noPranks', 'read', 'eggs'];
// The Raichands keep the names these were first saved under.
const under = (key, family) => (family === 'raichand' ? key : `${key}:${family}`);

const read = key => { try { return JSON.parse(localStorage.getItem(key)) ?? {}; } catch { return {}; } };
const pick = (from, keys) => Object.fromEntries(keys.filter(k => k in from).map(k => [k, from[k]]));
const device = () => ({ family: 'raichand', own: null, muted: false, quiet: false, big: 0, contrast: false, still: false, style: null, ...pick(read(DEVICE), DEVICE_KEYS) });
// Everything kept for one family: sample beginnings, then what was saved.
function load(id, own) {
  const f = familyOf(id, own);
  const start = {
    viewer: f.you, room: [], sent: [], arrived: [], results: {}, yes: f.yes, off: [], prefs: {}, silent: [], way: {}, heard: [], needs: {}, greeted: [], look: {}, notify: {}, visited: [], noticed: [], asked: false, seenPics: [],
    decor: f.decor, diyas: f.diyas, notes: [], gifts: [], reactions: [], memories: [], here: {}, recipes: [], sat: {}, moti: [], pictures: f.pictures ?? [], pranks: f.pranks ?? [], noPranks: [], read: {}, eggs: [],
  };
  const saved = { ...start, ...pick(read(under(KEY, f.key)), MINE), ...pick(read(under(SHARED, f.key)), OURS) };
  return f.people.some(p => p.id === saved.viewer) ? saved : { ...saved, viewer: f.you };
}
const first = device();
let state = { ...first, ...load(first.family, first.own) };

const listeners = new Set();
const tell = () => listeners.forEach(f => f());
export const get = () => state;
export function set(patch) {
  const next = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...next };
  let kept = true;
  const has = keys => Object.keys(next).some(k => keys.includes(k));
  try {
    if (has(DEVICE_KEYS)) localStorage.setItem(DEVICE, JSON.stringify(pick(state, DEVICE_KEYS)));
    if (has(MINE)) localStorage.setItem(under(KEY, familyNow().key), JSON.stringify(pick(state, MINE)));
    if (has(OURS)) localStorage.setItem(under(SHARED, familyNow().key), JSON.stringify(pick(state, OURS)));
  } catch { kept = false; /* storage full or blocked: this visit still works */ }
  tell();
  if (has(['pictures', 'moti', 'pranks'])) readShared();
  return kept;
}
globalThis.addEventListener?.('storage', e => { const key = under(SHARED, familyNow().key); if (e.key === key) { state = { ...state, ...pick(read(key), OURS) }; tell(); } });
const subscribe = f => (listeners.add(f), () => listeners.delete(f));
export const useStore = () => useSyncExternalStore(subscribe, get);

export const familyNow = (s = state) => familyOf(s.family, s.own);
// Moving to another family: its own people, stories and saved things. `own` describes one typed in here.
export function chooseFamily(id, own) {
  director.stop();
  const entry = own ?? state.own;
  const family = familyOf(id, entry).id;
  // A new family brings its own home; you can change it afterwards.
  state = { ...state, ...load(family, entry), family, own: entry, style: null };
  try { localStorage.setItem(DEVICE, JSON.stringify(pick(state, DEVICE_KEYS))); } catch { /* this visit still works */ }
  tell();
  readShared();
}
export const membersOf = s => familyNow(s).people.map(p => ({ ...p, prefs: { ...p.prefs, ...s.prefs[p.id] } }));
export const audienceOf = s => [s.viewer, ...s.room.filter(id => id !== s.viewer)];
export const consentOf = s => ({ yes: s.yes, off: s.off });
// Sample photos from the internet, freely licensed; they sit on the story of the same name.
const PHOTOS = ['outfits', 'homework', 'letters', 'marathon', 'sunday', 'kheer'];
export const withPhoto = x => (PHOTOS.includes(x.id) && !x.photo ? { ...x, photo: `${x.id}.jpg`, sample: true } : x);
// Every story the family has so far: this morning's, plus what messages have brought in.
export function storiesOf(s) {
  const shared = new Map(sharedThings(s).map(t => [`m-${t.id}`, t]));
  // Photos and voices are kept once, with the thing that was sent, and joined up here.
  const fromShared = Object.values(s.read).flatMap(({ story }) => {
    const t = story && shared.get(story.id);
    return t ? [{ ...story, photo: t.photo, clip: t.clip, seconds: t.seconds, own: t.own }] : [];
  });
  const fromMessages = Object.values(s.results).map(r => r.story).filter(Boolean).map(story => voiced(s, story));
  // A sample line you sent yourself is one of tonight's things too.
  const curated = familyNow(s).stories.filter(x => !x.live || s.arrived.includes(x.id)).map(x => {
    const m = s.sent.find(y => y.storyId === x.id && !y.received);
    return withPhoto(m ? { ...x, sent: true, at: m.sentAt } : x);
  });
  return [...fromShared, ...fromMessages, ...curated];
}
const voiced = (s, story) => {
  const m = s.sent.find(x => `m-${x.id}` === story.id);
  return m?.clip ? { ...story, clip: m.clip, seconds: m.voice } : story;
};
export const tonight = s => episodeFor(audienceOf(s), storiesOf(s), membersOf(s), consentOf(s)).items;
export const nameOf = id => familyNow().people.find(p => p.id === id)?.name ?? (id === 'desk' ? 'The family album' : id);
export const messagesOf = s => [...familyNow(s).chat.map(m => ({ ...m, storyId: m.story })), ...s.sent];

// Their own message in your language and their voice, when they said yes to that.
export const isShe = id => { const sex = familyNow().tree?.[id]?.sex; return sex ? sex === 'f' : undefined; };
export const ownFor = (thing, to = tongueNow(state)) => ownVoice(thing, to, isShe(thing.by ?? thing.from));

export const voice = createVoice({ isMuted: () => state.muted });
export const director = createDirector({
  say: voice.say,
  cue: voice.cue,
  context: () => ({ audience: audienceOf(state), members: membersOf(state), stories: storiesOf(state), tapes: familyNow().tapes, state: consentOf(state), desk: deskNow(familyNow().desk), told: toldFor, own: ownFor, prepare: getReady, silent: state.silent, waits: needsOf(state).waits, answers: story => answersTo(story, state.viewer, answersIn()) }),
});

// The family's recorded answers, with the kinds of answer everyone has.
export const answersIn = (s = state) => ({ ...reactions, seeded: familyNow(s).reactions });
const clock = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const storyFor = (s, message) => {
  const id = s.results[message.id]?.storyId ?? message.storyId;
  const found = s.results[message.id]?.story ?? familyNow(s).stories.find(x => x.id === id);
  return found ? withPhoto(voiced(s, found)) : null;
};
export const canAir = (s, story) => mayAir(story, audienceOf(s), membersOf(s), consentOf(s));

// Sarvam reads the message and writes the story. With no server, the newsroom quotes it instead.
async function remoteWriter(message, sender) {
  const sex = familyNow().tree?.[sender.id]?.sex;
  const body = JSON.stringify({ text: message.text, asked: message.asked, sender: sender.name, she: sex && sex === 'f', names: familyNow().people.map(p => p.name) });
  const res = await fetch('/api/write', { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(15_000) });
  return res.ok ? res.json() : null;
}
export async function hearClip(clip) {
  try {
    const said = await (await fetch(clip)).blob();
    const res = await fetch('/api/hear', { method: 'POST', headers: { 'content-type': said.type, 'x-names': encodeURIComponent(JSON.stringify(familyNow().people.map(p => p.name))) }, body: said, signal: AbortSignal.timeout(16_000) });
    const { text, by } = res.ok ? await res.json() : {};
    return { words: text?.trim() ?? '', by };
  } catch { return { words: '' }; }
}

// Everything sent into the house goes to the newsroom once. What nobody could read yet is tried again.
const reading = new Map();
function readOnce(id, job) {
  if (!reading.has(id)) reading.set(id, job().finally(() => reading.delete(id)));
  return reading.get(id);
}
function readShared() {
  // The samples a family starts with are already written.
  const samples = new Set([...(familyNow().pictures ?? []), ...(familyNow().pranks ?? [])].map(x => x.id));
  for (const thing of sharedThings(state)) {
    if (!samples.has(thing.id) && (state.read[thing.id]?.kind ?? 'unread') === 'unread') readOnce(thing.id, () => readThing(thing));
  }
  for (const m of state.sent) if (state.results[m.id]?.kind === 'unread') readOnce(m.id, () => readMessage(m));
}
async function readThing(thing) {
  const family = familyNow().key, members = membersOf(state);
  const { kind, why, story, trace } = await newsFrom(thing, members, { writer: remoteWriter });
  const result = { kind, why, trace, story: story && { ...story, photo: undefined } };
  if (familyNow().key !== family) return result;
  // Words in another script are only understood now, so the wall learns who to hide it from.
  const hide = story?.means ? namedIn(story, members) : [];
  set(s => ({
    read: { ...s.read, [thing.id]: result },
    ...(hide.length && { pictures: s.pictures.map(p => (p.id === thing.id ? { ...p, hide: [...new Set([...(p.hide ?? []), ...hide])] } : p)) }),
  }));
  return result;
}
async function readMessage(message, sample) {
  const family = familyNow().key, words = message.text || message.heard || (message.clip && !sample ? (await hearClip(message.clip)).words : '');
  const result = await newsFrom({ ...message, text: words, at: message.sentAt }, membersOf(state), { writer: sample ? null : remoteWriter });
  if (familyNow().key !== family) return result;
  if (result.story) Object.assign(result.story, { sent: !message.received }, message.video && { video: message.video });
  set(s => ({
    ...(!message.text && words && { sent: s.sent.map(m => (m.id === message.id ? { ...m, heard: words } : m)) }),
    ...(!sample && { results: { ...s.results, [message.id]: result } }),
  }));
  return result;
}

// A new line in the family chat. A sample line uses its checked script; anything else goes to the newsroom.
export async function post({ id, by, at = clock(), text, photo, photos, video, voice: seconds, clip, story, source }, { received } = {}) {
  const message = { id: id ?? `u${stamp()}`, by, at, sentAt: Date.now(), text, photo: photo ?? photos?.[0], photos, video, voice: seconds, clip, source, received };
  const sample = familyNow().stories.find(x => x.id === story && x.source === text && x.by === by);
  set(s => ({ sent: [...s.sent.filter(m => m.id !== message.id), { ...message, storyId: sample?.id }] }));
  voice.cue('ping');
  const result = await readOnce(message.id, () => readMessage(message, sample));
  if (sample) set(s => ({ arrived: [...new Set([...s.arrived, sample.id])], results: { ...s.results, [message.id]: { kind: sample.sensitive && !s.yes[sample.id] ? 'waiting' : 'story', trace: result.trace, storyId: sample.id } } }));
  return { message, result, story: sample ? withPhoto(sample) : result.story };
}
export const send = (text, extra = {}) => post({ by: state.viewer, text, ...extra });

// A line that was on its way from the rest of the family.
export function receive(line) {
  // A sample yes: Poo's own words say "you can tell everyone".
  if (line.story === 'engaged') set(s => ({ yes: { ...s.yes, engaged: ['poo'] } }));
  return post(line, { received: true });
}

// What someone told Tara, turned into how the house behaves for them.
export function applyNeeds(settings) {
  set(s => ({
    needs: { ...s.needs, [s.viewer]: settings },
    big: settings.words === 'xl' ? 2 : settings.words === 'large' ? Math.max(1, s.big) : s.big,
    contrast: settings.strong ?? s.contrast,
    still: settings.still ?? s.still,
    way: { ...s.way, [s.viewer]: settings.see ? 'see' : settings.listen ? 'listen' : 'watch' },
    prefs: settings.slow ? { ...s.prefs, [s.viewer]: { ...s.prefs[s.viewer], pace: 'slow' } } : s.prefs,
  }));
}
export const needsOf = s => s.needs[s.viewer] ?? {};
export function watchAs(id) { set({ viewer: id, room: [] }); }
// The person a story is about says yes. Nobody else can.
export function sayYes(storyId, personId) {
  set(s => ({ yes: { ...s.yes, [storyId]: [...new Set([...(s.yes[storyId] ?? []), personId])] } }));
}
export function keepOff(storyId) { set(s => ({ off: [...new Set([...s.off, storyId])] })); }
// The sender says who a family word meant.
export function whoIs(messageId, personId) {
  set(s => {
    const r = s.results[messageId];
    const story = { ...r.story, unsure: [], people: personId ? [...new Set([...r.story.people, personId])] : r.story.people };
    return { results: { ...s.results, [messageId]: { ...r, kind: story.sensitive ? 'waiting' : 'story', story } } };
  });
}

const stamp = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export const addNote = note => set(s => ({ notes: [...s.notes, { id: stamp(), at: Date.now(), from: s.viewer, ...note }] }));
export const lightDiya = id => set(s => ({ diyas: [...new Set([...s.diyas, id])] }));
// A thank you goes back the same way, to the one person.
export function thankNote(note) {
  set(s => ({ notes: [...s.notes.map(n => (n.id === note.id ? { ...n, thanked: true } : n)), { id: stamp(), at: Date.now(), from: s.viewer, to: note.from, text: 'Thank you. That meant a lot.', room: note.room, private: true }] }));
}
export const addGift = gift => set(s => ({ gifts: [...s.gifts, { ...gift, id: stamp() }] }));
export const unwrap = id => set(s => ({ gifts: s.gifts.map(g => (g.id === id ? openGift(g, s.viewer) : g)) }));
export const thankFor = id => set(s => ({ gifts: s.gifts.map(g => (g.id === id && g.to === s.viewer ? { ...g, thanked: true } : g)) }));
// Tapping the same one again is the same answer, not another.
export const react = (storyId, kind) => state.reactions.some(r => r.storyId === storyId && r.kind === kind && r.from === state.viewer) || set(s => ({ reactions: [...s.reactions, { id: stamp(), storyId, kind, from: s.viewer }] }));
export const addMemory = (itemId, words) => set(s => ({ memories: [...s.memories, { id: stamp(), itemId, from: s.viewer, words }] }));
// A new door in the memory room: a photo or a few words about one old day. The words are checked like a picture's.
export function addDoor({ year, title = '', words = '', photo, people = [], letter }) {
  const when = goodYear(year), told = words.trim(), named = title.trim() || titleFrom(told, when);
  if (!when) return { ok: false, why: `Which year was it? Anything from 1930 to ${new Date().getFullYear()}.` };
  if (!photo && !told) return { ok: false, why: 'Add a photo, or say what happened.' };
  const check = checkPicture({ from: state.viewer, to: 'all', words: `${title} ${told} ${letter?.text ?? ''}`.trim(), people: membersOf(state) });
  if (!check.ok) return check;
  const id = `m-u${stamp()}`;
  const kept = set(s => ({ memories: [...s.memories, { id, door: true, from: s.viewer, year: when, title: named, tell: told ? told.split(/\n+/) : [], photo, people, letter }] }));
  return { ok: true, id, kept };
}
// Only the one who hung it can take it down, with the lines people added under it.
export function removeDoor(id) {
  if (!state.memories.some(m => m.id === id && m.door && m.from === state.viewer)) return;
  set(s => ({ memories: s.memories.filter(m => m.id !== id && m.itemId !== id) }));
}
export const leaveRecipe = ({ text, clip, seconds, jar, to }) => set(s => ({ recipes: [...s.recipes, { id: stamp(), jar, from: s.viewer, to, text, clip, seconds, at: Date.now() }] }));
export const sitHere = () => set(s => ({ sat: { ...s.sat, [s.viewer]: Date.now() } }));
export const forMoti = what => set(s => ({ moti: [...s.moti.filter(x => what.what !== 'photo' || x.what !== 'photo'), { id: stamp(), from: s.viewer, at: Date.now(), ...what }].slice(-20) }));
// How he is today, in a line, with no photo needed.
export function addMotiLine(words) {
  const said = words.trim().slice(0, 140);
  if (!said) return { ok: false, why: 'Say a few words about him.' };
  const check = checkPicture({ from: state.viewer, to: 'all', words: said, people: membersOf(state) });
  if (check.ok) forMoti({ what: 'said', words: said });
  return check;
}
// A picture for everyone or one person. It is checked first; `about: 'moti'` puts it in the dog's album too.
export function sharePicture({ to = 'all', photo, words = '', about, clip, seconds, own, asked, wrote }) {
  const check = checkPicture({ from: state.viewer, to, words, people: membersOf(state) });
  if (!check.ok) return check;
  const picture = { id: stamp(), from: state.viewer, to, photo, words: words.trim(), at: Date.now(), about, clip, seconds, own, asked, wrote, hide: check.hide, said: [], heardBy: [] };
  const kept = set(s => ({ pictures: [picture, ...s.pictures].sort((a, b) => b.at - a.at).slice(0, KEEP_PICTURES) }));
  return { ...check, picture, kept };
}
export const answerPicture = (id, kind) => set(s => ({ pictures: s.pictures.map(p => (p.id === id ? { ...p, said: [...(p.said ?? []).filter(x => x.from !== s.viewer), { from: s.viewer, kind }] } : p)) }));
// Someone who spoke can see who listened.
export const heardPicture = id => set(s => ({ pictures: s.pictures.map(p => (p.id === id && p.from !== s.viewer && !p.heardBy?.includes(s.viewer) ? { ...p, heardBy: [...(p.heardBy ?? []), s.viewer] } : p)) }));
export const removePicture = id => set(s => ({ pictures: s.pictures.filter(p => p.id !== id || p.from !== s.viewer) }));
export const seePictures = ids => { const fresh = ids.filter(id => !state.seenPics.includes(id)); if (fresh.length) set(s => ({ seenPics: [...s.seenPics, ...fresh].slice(-200) })); };
export function playPrank({ to, kind, words, hindi }) {
  const prank = makePrank({ id: stamp(), from: state.viewer, to, kind, words, hindi, at: Date.now(), noPranks: state.noPranks });
  if (prank) set(s => ({ pranks: [...s.pranks, prank].slice(-40) }));
  return prank;
}
export const markPrank = (id, patch) => set(s => ({ pranks: s.pranks.map(p => (p.id === id ? { ...p, ...patch } : p)) }));
export function reset() {
  director.stop();
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('ghar-')) localStorage.removeItem(k); } catch { /* private mode */ }
  location.reload();
}

if (globalThis.window) {
  setTimeout(readShared);
  setInterval(readShared, 60_000);
}
