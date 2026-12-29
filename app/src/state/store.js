// What the family has said and chosen. Saved on this device only.
import { useSyncExternalStore } from 'react';
import { familyOf, customFamily } from '../core/families.js';
import { newsFrom, sharedThings, namedIn } from '../core/submissions.js';
import { peopleIn } from '../core/feed.js';
import { needsReading } from '../core/tongues.js';
import { dayBefore } from '../core/daily.js';
import { createDirector } from '../core/director.js';
import { floor } from '../voice/floor.js';
import { inTongue } from '../core/intongue.js';
import { showTongue } from '../core/showtongues.js';
import { mayAir, concerned } from '../core/bulletin.js';
import { episodeFor, FRESH } from '../core/episode.js';
import { open as openGift } from '../core/gifts.js';
import { answersTo } from '../core/family.js';
import { checkPicture, makePrank, sceneFor, newestFirst, KEEP_PICTURES } from '../core/share.js';
import { sharedUpdates } from '../core/updates.js';
import { goodYear, titleFrom } from '../core/memories.js';
import reactions from '../data/reactions.json';
import { keepWaiting, chosen } from '../core/anywhere.js';
import { createVoice } from '../voice/voice.js';
import { toldFor, getReady, deskNow, tongueNow } from './telling.js';
import { ownVoice } from '../voice/own.js';
import { MOST_LINES, replyId } from '../core/talkback.js';
import { onAirPart } from '../core/onair.js';
import { ready } from '../voice/listen.js';

// This device: which family, and how the screen behaves.
const DEVICE = 'ghar-device-v1';
const DEVICE_KEYS = ['family', 'own', 'muted', 'quiet', 'big', 'contrast', 'still', 'style', 'view', 'moved', 'watched', 'doorTongue'];
// Yours alone, and kept apart for each family.
const KEY = 'ghar-darshan-v3';
// The things in the house everyone shares; other tabs on this device see them change.
const SHARED = 'ghar-shared-v1';
const MINE = ['viewer', 'seat', 'room', 'sent', 'arrived', 'results', 'yes', 'off', 'prefs', 'silent', 'way', 'heard', 'needs', 'greeted', 'look', 'notify', 'visited', 'noticed', 'asked', 'seenPics', 'held', 'settled', 'lamp', 'glowed'];
const OURS = ['decor', 'diyas', 'notes', 'gifts', 'reactions', 'memories', 'here', 'recipes', 'sat', 'moti', 'pictures', 'pranks', 'noPranks', 'noJumps', 'read', 'eggs', 'replies', 'daily'];
// The Raichands keep the names these were first saved under.
const under = (key, family) => (family === 'raichand' ? key : `${key}:${family}`);

const read = key => { try { return JSON.parse(localStorage.getItem(key)) ?? {}; } catch { return {}; } };
const pick = (from, keys) => Object.fromEntries(keys.filter(k => k in from).map(k => [k, from[k]]));
const device = () => ({ family: 'raichand', own: null, muted: false, quiet: false, big: 0, contrast: false, still: false, style: null, view: undefined, watched: false, ...pick(read(DEVICE), DEVICE_KEYS) });
const sameSort = (v, was) => was === null || was === undefined || (Array.isArray(was) ? Array.isArray(v) : typeof was === 'object' ? Boolean(v) && typeof v === 'object' && !Array.isArray(v) : typeof v === typeof was);
// Everything kept for one family: sample beginnings, then what was saved.
function load(id, own) {
  const f = familyOf(id, own);
  const start = {
    viewer: f.you, seat: null, room: [], sent: [], arrived: [], results: {}, yes: f.yes, off: [], prefs: {}, silent: [], way: {}, heard: [], needs: {}, greeted: [], look: {}, notify: {}, visited: [], noticed: [], asked: false, seenPics: [], held: [], settled: [], lamp: '', glowed: '',
    decor: f.decor, diyas: f.diyas, notes: [], gifts: [], reactions: [], memories: [], here: {}, recipes: [], sat: {}, moti: [], pictures: f.pictures ?? [], pranks: f.pranks ?? [], noPranks: [], noJumps: [], read: {}, eggs: [], replies: [], daily: [],
  };
  // Kept data that is no longer the sort of thing it was (an old version, a hand edit) is left behind, not trusted.
  const sound = kept => Object.fromEntries(Object.entries(kept).filter(([k, v]) => sameSort(v, start[k])));
  const saved = { ...start, ...sound(pick(read(under(KEY, f.key)), MINE)), ...sound(pick(read(under(SHARED, f.key)), OURS)) };
  const known = id => f.people.some(p => p.id === id);
  if (saved.seat && !known(saved.seat)) saved.seat = null;
  return known(saved.viewer) ? saved : { ...saved, viewer: f.you };
}
const first = device();
let state = { ...first, ...load(first.family, first.own) };

const listeners = new Set();
const tell = () => listeners.forEach(f => f());
export const get = () => state;
export function set(patch) {
  const next = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...next };
  if ('muted' in next) voice.hush();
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
export const subscribe = f => (listeners.add(f), () => listeners.delete(f));
export const useStore = () => useSyncExternalStore(subscribe, get);

export const familyNow = (s = state) => familyOf(s.family, s.own);
// Moving to another family: its own people, stories and saved things. `own` describes one typed in here.
export function chooseFamily(id, own) {
  director.forget();
  const entry = own ?? state.own;
  const family = familyOf(id, entry).id;
  // A new family brings its own home; you can change it afterwards.
  state = { ...state, ...load(family, entry), family, own: entry, style: null };
  try { localStorage.setItem(DEVICE, JSON.stringify(pick(state, DEVICE_KEYS))); } catch { /* this visit still works */ }
  tell();
  readShared();
}
// The typed-in family has one more in it: the same home, and everything on the screen stays as it was.
export const growFamily = told => set(s => ({ own: customFamily({ ...told, fid: s.own.fid }) }));
export const membersOf = s => familyNow(s).people.map(p => ({ ...p, prefs: { ...p.prefs, ...s.prefs[p.id] } }));
export const audienceOf = s => [s.viewer, ...s.room.filter(id => id !== s.viewer)];
export const consentOf = s => ({ yes: s.yes, off: s.off });
// The same, for choosing tonight's order: the first evening on a device leads with its best story.
export const showState = s => ({ ...consentOf(s), first: !s.watched });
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
    const m = s.sent.find(y => y.storyId === x.id && (!y.received || y.remote));
    return m ? { ...x, sent: true, at: m.sentAt } : x;
  });
  return [...fromShared, ...fromMessages, ...curated];
}
const voiced = (s, story) => {
  const m = s.sent.find(x => `m-${x.id}` === story.id);
  return m?.clip ? { ...story, clip: m.clip, seconds: m.voice } : story;
};
// While you look from somebody else's seat, what is about you stays out of the headlines round the set.
export const tonight = s => episodeFor(audienceOf(s), storiesOf(s), membersOf(s), showState(s)).items.filter(x => !s.seat || mayAir(x.story, [s.seat], membersOf(s), consentOf(s)));
export const nameOf = id => familyNow().people.find(p => p.id === id)?.name ?? (id === 'desk' ? 'The family album' : id);
export const messagesOf = s => [...familyNow(s).chat.map(m => ({ ...m, storyId: m.story })), ...s.sent];
// The Family updates list: the chat, and everything told to everyone since, in the order it came.
export const updatesOf = s => [
  ...familyNow(s).chat.map(m => ({ ...m, storyId: m.story })),
  ...[...s.sent, ...sharedUpdates(s, s.viewer, story => mayAir(story, [s.viewer], membersOf(s), consentOf(s)))].sort((a, b) => (a.sentAt ?? 0) - (b.sentAt ?? 0)),
];

// Their own message in your language and their voice, when they said yes to that.
export const isShe = id => { const sex = familyNow().tree?.[id]?.sex; return sex ? sex === 'f' : undefined; };
export const ownFor = (thing, to = tongueNow(state)) => ownVoice(thing, to, isShe(thing.by ?? thing.from));

export const voice = createVoice({ isMuted: () => state.muted });
// What the shared home adds to the evening, if there is one (see sync.js).
let extraPart = null;
export const offerExtra = f => { extraPart = f; };
export const director = createDirector({
  floor,
  say: voice.say,
  cue: voice.cue,
  context: () => {
    const stories = storiesOf(state);
    // For the big show: every sample the family has, arrived or not, and what has really been sent lately.
    const samples = familyNow().stories, sent = stories.filter(x => x.sent && Date.now() - (x.at ?? 0) < FRESH);
    return { audience: audienceOf(state), members: membersOf(state), stories, samples, sent, tapes: familyNow().tapes, state: showState(state), desk: deskNow(familyNow().desk), told: toldFor, own: ownFor, prepare: getReady, silent: state.silent, waits: needsOf(state).waits, answers: story => answersTo(story, state.viewer, answersIn()), extra: () => [onAirPart({ replies: state.replies, stories, members: membersOf(state), audience: audienceOf(state), heard: state.heard }), extraPart?.(audienceOf(state))].filter(Boolean), aired: ids => set(s => ({ heard: [...new Set([...s.heard, ...ids])] })) };
  },
});

// The big show: the Raichands' first evening on a device, and whenever it is asked for again. Its script is fetched only
// then, so the front door stays light, and another language's words only for who has chosen it.
const WORDS = import.meta.glob('../data/special.*.json');
// The language is that of whoever is really watching, also while they look from a borrowed seat.
const watcher = s => s.seat ?? s.viewer;
export const askedTongue = s => tongueNow({ ...s, viewer: watcher(s) });
export const chooseTongue = tongue => set(s => ({ prefs: { ...s.prefs, [watcher(s)]: { ...s.prefs[watcher(s)], tongue } } }));
// Chosen at the front door: it holds for whoever comes in on this device, until they pick another for themselves.
export const chooseDoorTongue = tongue => { set({ doorTongue: tongue }); chooseTongue(tongue); };
// What the show on now is being told in.
let heard = 'en';
const bigScript = () => {
  const tongue = heard = showTongue(askedTongue(state)), words = WORDS[`../data/special.${tongue}.json`];
  // Words that can't be fetched leave the show in English.
  return Promise.all([import('../data/special.json'), tongue === 'en' ? null : words?.().catch(() => null)])
    .then(([script, w]) => (w ? inTongue(script.default, w.default, tongue) : script.default), () => null);
};
export const watchBigShow = only => director.special(bigScript(), { only });
// Changed in the middle, by the button or by asking, the show carries on from the same line in the new language.
subscribe(() => { if (director.get().special && showTongue(askedTongue(state)) !== heard) director.retell(bigScript()); });
// It opens the first evening where it is ready in their language; anyone else hears the short news in their own.
export const specialTonight = s => !s.watched && familyNow(s).key === 'raichand' && showTongue(askedTongue(s)) === askedTongue(s);
export const startEvening = opts => (specialTonight(state) ? watchBigShow() : director.start(opts));
export const watchAgain = () => (director.get().special ? watchBigShow() : director.start());

// An evening counts as watched once it is over or left, so the order never changes in the middle of one. The big show
// counts only once its end is reached: whoever closes it or reloads halfway gets it again, and not the short news.
let seenOne = false, inBig = false;
const watched = () => { if (seenOne && !inBig && !state.watched) set({ watched: true }); };
director.subscribe(() => {
  const { at, special } = director.get();
  if (at === 'story' || at === 'part') seenOne = true;
  if (special && (at === 'open' || at === 'part')) inBig = true;
  else if (at === 'signoff') { inBig = false; watched(); }
  else if (at === 'idle' || at === 'off') { watched(); inBig = false; if (!state.watched) seenOne = false; }
});
globalThis.addEventListener?.('pagehide', watched);

// The family's recorded answers, with the kinds of answer everyone has.
export const answersIn = (s = state) => ({ ...reactions, seeded: familyNow(s).reactions });
const clock = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const storyFor = (s, message) => {
  const known = s.results[message.id] ?? s.read[message.id], id = known?.storyId ?? message.storyId;
  const found = known?.story ?? familyNow(s).stories.find(x => x.id === id);
  return found ? voiced(s, found) : null;
};
export const canAir = (s, story) => mayAir(story, audienceOf(s), membersOf(s), consentOf(s));

// Sarvam reads the message and writes the story. With no server, the newsroom quotes it instead.
// The "who should hear this" screen reads ahead with the same question, so each answer is kept and paid for once.
const answers = new Map();
export function remoteWriter(message, sender) {
  const sex = familyNow().tree?.[sender.id]?.sex;
  const body = JSON.stringify({ text: message.text, asked: message.asked, sender: sender.name, she: sex && sex === 'f', names: familyNow().people.map(p => p.name) });
  if (!answers.has(body)) {
    const answer = fetch('/api/write', { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(15_000) })
      .then(res => (res.ok ? res.json() : null)).catch(() => null);
    answers.set(body, answer);
    answer.then(out => out || answers.delete(body));
  }
  return answers.get(body);
}
// The recordings that could not be sent to be written down, because there was no network.
const unreached = new Set();
export async function hearClip(clip) {
  try {
    // An iPhone's mp4 goes as plain WAV, which every Sarvam ear reads, like the Speak button's.
    const said = await ready(await (await fetch(clip)).blob(), 30);
    const res = await fetch('/api/hear', { method: 'POST', headers: { 'content-type': said.type, 'x-names': encodeURIComponent(JSON.stringify(familyNow().people.map(p => p.name))) }, body: said, signal: AbortSignal.timeout(16_000) });
    const { text, by } = res.ok ? await res.json() : {};
    unreached.delete(clip);
    return { words: text?.trim() ?? '', by };
  } catch { unreached.add(clip); return { words: '', lost: true }; }
}

// The file photos told so far, oldest first. One just chosen counts before its story is saved.
const justTaken = [];
const filePhotos = {
  used: () => [...storiesOf(state).filter(s => s.filePhoto).sort((a, b) => (a.at ?? 0) - (b.at ?? 0)).map(s => s.filePhoto), ...justTaken],
  take: id => { justTaken.push(id); justTaken.splice(0, justTaken.length - 3); },
};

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
  for (const a of state.daily) if (a.waiting) readOnce(`ans:${a.day}:${a.from}`, () => hearAnswer(a));
}
// Asked again as soon as the network is back.
export const readAgain = () => readShared();
// A voice recorded with no network has no words yet. It is written down once it can be, and waits till then. Answers
// the thing with its words, or null while there is still no network.
async function wordsFor(thing, members, family) {
  const { words, by, lost } = await hearClip(thing.clip);
  if (lost || familyNow().key !== family) return null;
  if (!words) return thing;
  // Whoever it names is not shown it, as with a voice that was written down at once.
  const found = checkPicture({ from: thing.by, to: 'all', words, people: members });
  const hide = [...new Set([...(thing.hide ?? []), ...(found.hide ?? found.about ?? [])])];
  set(s => ({ pictures: s.pictures.map(p => (p.id === thing.id ? { ...p, words, wrote: by, hide } : p)) }));
  return { ...thing, text: words, hide };
}
async function readThing(thing) {
  const family = familyNow().key, members = membersOf(state);
  if (thing.clip && !thing.text?.trim() && (unreached.has(thing.clip) || state.read[thing.id]?.lost)) {
    const heard = await wordsFor(thing, members, family);
    if (!heard) {
      const waits = { kind: 'unread', lost: true, trace: [] };
      if (familyNow().key === family) set(s => ({ read: { ...s.read, [thing.id]: waits } }));
      return waits;
    }
    thing = heard;
  }
  const { kind, why, story, trace } = await newsFrom(thing, members, { writer: remoteWriter, ...filePhotos });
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
  const result = await newsFrom({ ...message, text: words, at: message.sentAt }, membersOf(state), { writer: sample ? null : remoteWriter, ...filePhotos });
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
  return { message, result, story: sample ?? result.story };
}
export const send = (text, extra = {}) => post({ by: state.viewer, text, ...extra });

// A line that was on its way from the rest of the family.
export function receive(line) {
  // A sample yes: Rahul's own words say "you can tell everyone".
  if (line.story === 'transfer') set(s => ({ yes: { ...s.yes, transfer: ['rahul'] } }));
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
export function watchAs(id) { set({ viewer: id, room: [], seat: null }); }
// Seeing one thing as someone else sees it. `seat` is whose place you came from, and you get it back after.
export function borrowSeat(id) { if (id !== state.viewer) set(s => ({ viewer: id, room: [], seat: s.seat ?? s.viewer })); }
export const returnSeat = () => { if (state.seat) watchAs(state.seat); };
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

// ---- What another phone in the same home sent. It is stored like anything made here, marked `received`, and
// kept once however often it comes. Nothing here asks Sarvam: the sender's phone has already had it read.
const PICTURE_ANSWERS = ['love', 'laugh', 'proud', 'more'];
const byId = (list, id) => list.findIndex(x => x.id === id);
// Adds a new one, or fills in what a second part brings (a voice that travelled on its own).
const put = (list, item) => {
  const i = byId(list, item.id);
  if (i < 0) return [...list, item];
  const filled = Object.fromEntries(Object.entries(item).filter(([k, v]) => v !== undefined && (list[i][k] === undefined || list[i][k] === '')));
  return list.map((x, n) => (n === i ? { ...x, ...filled } : x));
};

// Answers the ids of the stories that are new on this phone.
export function arrive(things, me) {
  const family = familyNow(), fresh = [];
  const name = id => family.people.find(p => p.id === id)?.name ?? 'Family';
  const mark = { received: true, remote: true };
  set(s => {
    let { pictures, sent, results, read, notes, reactions: answers, pranks, yes, arrived, held, settled, replies } = s;
    // Pictures first, so a story in the same page finds the picture it was made from.
    for (const t of [...things].sort((a, b) => (b.kind === 'picture') - (a.kind === 'picture'))) {
      const b = t.body, by = t.by, own = String(b.id ?? t.id).replace(/^m-/, '');
      // My own thing coming back to the phone that made it changes nothing.
      if (by === me && ['picture', 'story', 'note'].includes(t.kind) && [...pictures, ...notes, ...sent].some(x => (x.id === own || x.storyId === b.id) && !x.remote)) continue;
      if (t.kind === 'picture') {
        const i = byId(pictures, b.id);
        pictures = put(pictures, { id: b.id, from: by, to: t.to ?? 'all', photo: b.photo, words: b.words ?? '', at: t.at, about: b.about, clip: b.clip, seconds: b.seconds, own: b.own, asked: b.asked, wrote: b.wrote, hide: t.about ?? [], said: [], heardBy: [], ...mark });
        // Unless the story comes too, it stays off this phone's TV: that was the sender's to decide.
        if (i < 0 && !t.to && !read[b.id]) read = { ...read, [b.id]: { kind: 'chat' } };
      } else if (t.kind === 'story' && t.to) {
        // Something for one person never goes near the TV.
        notes = put(notes, { id: t.id, at: t.at, from: by, to: t.to, text: b.anchor, clip: b.clip, seconds: b.seconds, room: 'chai', private: true, ...mark });
      } else if (t.kind === 'story') {
        const key = b.id.replace(/^m-/, ''), sample = family.stories.find(x => x.id === b.id);
        const story = { source: '', ask: `Call ${name(by)} and ask.`, topics: ['funny'], show: 'matchbox', audio: {}, sidekick: null, scene: { title: name(by), sub: 'From the family', rows: [] }, ...b, by, at: t.at, unsure: [], live: true, sent: true, people: b.people ?? [by, ...t.about], remote: true };
        if (story.sensitive) yes = { ...yes, [story.id]: [...new Set([...(yes[story.id] ?? []), ...concerned(story)])] };
        const message = { id: sample ? t.id : key, by, at: clock(), sentAt: t.at, text: sample?.source ?? story.source, photo: story.photo, clip: story.clip, voice: story.seconds, storyId: sample?.id, via: story.via, ...mark };
        if (sample) {
          if (!arrived.includes(sample.id)) { arrived = [...arrived, sample.id]; fresh.push(sample.id); }
          sent = put(sent, message);
          continue;
        }
        const had = results[key]?.story ?? (read[key]?.story);
        if (!had) fresh.push(story.id);
        if (byId(pictures, key) >= 0) read = { ...read, [key]: { kind: 'story', story: { ...had, ...story, clip: undefined } } };
        else {
          results = { ...results, [key]: { kind: 'story', trace: [], story: { ...story, clip: undefined } } };
          sent = put(sent, message);
          // A new object, so the house notices that something came in.
          read = { ...read };
        }
      } else if (t.kind === 'held') {
        // News of mine that waits for my yes. It is never read out, and never goes on a TV from here.
        held = keepWaiting(held, settled, t, me);
      } else if (t.kind === 'note') {
        notes = put(notes, { id: b.id ?? t.id, at: t.at, from: by, to: t.to ?? 'all', text: b.text ?? '', clip: b.clip, seconds: b.seconds, video: b.video, room: b.room, private: b.private, thanked: false, about: b.about, ask: b.ask, ...mark });
      } else if (t.kind === 'reply' && t.to) {
        // An answer from one person to one other. It is theirs to hear: on a TV only when they watch alone.
        if (!replies.some(r => r.id === t.id && r.from === by)) replies = [...replies, { id: t.id, storyId: b.storyId, from: by, to: t.to, text: b.text ?? '', clip: b.clip, seconds: b.seconds, at: t.at, ...(b.onAir && { onAir: true }), ...mark }].slice(-60);
      } else if (t.kind === 'react') {
        const picture = pictures.find(p => p.id === b.storyId || `m-${p.id}` === b.storyId);
        if (picture && (b.kind === 'heard' || PICTURE_ANSWERS.includes(b.kind))) {
          pictures = pictures.map(p => (p !== picture ? p : b.kind === 'heard' ? { ...p, heardBy: [...new Set([...(p.heardBy ?? []), by])] } : { ...p, said: [...(p.said ?? []).filter(x => x.from !== by), { from: by, kind: b.kind }] }));
        }
        // An answer given on the TV is news to its sender, even when the story was made from a picture.
        if ((!picture || b.storyId === `m-${picture.id}`) && Object.hasOwn(reactions.kinds, b.kind) && !answers.some(r => r.storyId === b.storyId && r.kind === b.kind && r.from === by)) {
          answers = [...answers, { id: t.id, storyId: b.storyId, kind: b.kind, from: by, ...mark }];
        }
      } else if (t.kind === 'prank') {
        const id = b.id ?? t.id, had = pranks.find(p => p.id === id);
        // Only the one it was played on can say it was found.
        if (had) { if (by === had.to && b.found) pranks = pranks.map(p => (p.id === id ? { ...p, found: p.found ?? b.found, laughed: p.laughed || Boolean(b.laughed) } : p)); }
        else if (t.to === me && by !== me) pranks = [...pranks, { id, from: by, to: t.to, kind: b.kind, words: b.words ?? '', hindi: b.hindi, scene: sceneFor(b.kind, b) ?? undefined, at: t.at, found: null, laughed: false, told: false, ...mark }].slice(-40);
      }
    }
    pictures = [...pictures].sort(newestFirst).slice(0, KEEP_PICTURES);
    return { pictures, sent, results, read, notes, reactions: answers, pranks, yes, arrived, held, replies };
  });
  return fresh;
}
// The sender has chosen what to do with something that was waiting: it never comes back.
export const settle = id => set(s => chosen(s.held, s.settled, id));
export const addNote = note => set(s => ({ notes: [...s.notes, { id: stamp(), at: Date.now(), from: s.viewer, ...note }] }));
// One answer each way about one story: the id says which, so it can only be sent once.
// One more line between two people about one story. `from` is only ever another person for the pretend family's answer
// back, which arrives as if from their phone.
export const addReply = (storyId, to, said, from) => set(s => {
  const by = from ?? s.viewer, mine = s.replies.filter(r => r.storyId === storyId && r.from === by && r.to === to);
  if (mine.length + s.replies.filter(r => r.storyId === storyId && r.from === to && r.to === by).length >= MOST_LINES) return {};
  const id = replyId(storyId, by, to, mine.length);
  return s.replies.some(r => r.id === id) ? {} : { replies: [...s.replies, { id, storyId, from: by, to, at: Date.now(), ...said, ...(from && { received: true }) }].slice(-60), ...(from && { heard: [...s.heard, id] }) };
});
// ---- the question of the day. Yesterday's and today's answers are kept: mine, and those the server has let me hear.
export const keepAnswers = list => set(s => {
  const next = [...s.daily];
  for (const a of list) if (!next.some(x => x.day === a.day && x.from === a.from)) next.push(a);
  const newest = next.map(a => a.day).sort().at(-1);
  return { daily: next.filter(a => !newest || a.day >= dayBefore(newest)) };
});
export const dropAnswer = (day, from) => set(s => ({ daily: s.daily.filter(a => a.day !== day || a.from !== from) }));
// My answer, by voice or typed. A voice needs its words so that names in it are seen, and words in other letters need
// their English meaning. Answers { ok } or { ok: false, why }.
export async function answerToday(day, { text = '', clip, seconds }) {
  const me = state.viewer, members = membersOf(state), family = familyNow().key;
  const heard = !text.trim() && clip ? await hearClip(clip) : null;
  const words = text.trim() || (heard?.words ?? '');
  // With no network the voice is kept, to be written down and sent later.
  if (heard?.lost) {
    if (familyNow().key !== family || state.viewer !== me) return { ok: false };
    keepAnswers([{ day, from: me, text: '', clip, seconds, at: Date.now(), about: [], waiting: true }]);
    return { ok: true };
  }
  if (!words) return { ok: false, why: 'Tara couldn’t write down your words. You can type your answer.' };
  const read = await answerRead(day, words, me, members);
  if (!read) return { ok: false, why: 'Tara couldn’t read this one just now. Please try again.' };
  if (familyNow().key !== family || state.viewer !== me) return { ok: false };
  keepAnswers([{ day, from: me, text: words, clip, seconds, ...read, at: Date.now() }]);
  return { ok: true };
}
// What an answer's words mean and whom they name: { means, about }, or null when they could not be read.
async function answerRead(day, words, me, members) {
  let means;
  if (needsReading(words)) {
    means = (await newsFrom({ id: `ans-${day}`, by: me, text: words, at: Date.now() }, members, { writer: remoteWriter })).story?.means;
    if (!means) return null;
  }
  return { means, about: peopleIn(means ?? words, members, me).filter(id => id !== me) };
}
async function hearAnswer({ day, from, clip }) {
  const family = familyNow().key, members = membersOf(state);
  const { words, lost } = await hearClip(clip);
  if (lost || familyNow().key !== family) return;
  // With nothing to write down it stays on this phone, and the sender is told.
  const found = words ? await answerRead(day, words, from, members) : { stays: true };
  if (!found || familyNow().key !== family) return;
  set(s => ({ daily: s.daily.map(a => (a.day === day && a.from === from ? { ...a, ...found, text: words, waiting: undefined } : a)) }));
}
// News that came from somebody else's phone, which can be answered.
export const cameIn = (s, story) => Boolean(story) && (Boolean(story.remote) || s.sent.some(m => m.storyId === story.id && m.remote));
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
  const kept = set(s => ({ pictures: [picture, ...s.pictures].sort(newestFirst).slice(0, KEEP_PICTURES) }));
  return { ...check, picture, kept };
}
export const answerPicture = (id, kind) => set(s => ({ pictures: s.pictures.map(p => (p.id === id ? { ...p, said: [...(p.said ?? []).filter(x => x.from !== s.viewer), { from: s.viewer, kind }] } : p)) }));
// Someone who spoke can see who listened.
export const heardPicture = id => set(s => ({ pictures: s.pictures.map(p => (p.id === id && p.from !== s.viewer && !p.heardBy?.includes(s.viewer) ? { ...p, heardBy: [...(p.heardBy ?? []), s.viewer] } : p)) }));
export const removePicture = id => set(s => ({ pictures: s.pictures.filter(p => p.id !== id || p.from !== s.viewer) }));
export const seePictures = ids => { const fresh = ids.filter(id => !state.seenPics.includes(id)); if (fresh.length) set(s => ({ seenPics: [...s.seenPics, ...fresh].slice(-200) })); };
// Nothing jumps at someone who likes no hurry, or who said so.
export const gentleOf = (s = state) => [...(s.noJumps ?? []), ...membersOf(s).filter(m => m.prefs.pace === 'slow').map(m => m.id)];
export function playPrank({ to, kind, words, hindi, scene }) {
  const prank = makePrank({ id: stamp(), from: state.viewer, to, kind, words, hindi, scene, at: Date.now(), noPranks: state.noPranks, gentle: gentleOf() });
  if (prank) set(s => ({ pranks: [...s.pranks, prank].slice(-40) }));
  return prank;
}
// Once it is over for either of them, its photo and sound are let go on that phone.
export const markPrank = (id, patch) => set(s => ({ pranks: s.pranks.map(p => (p.id === id ? { ...p, ...patch, ...((patch.told || patch.open === false) && p.scene && { scene: { ...p.scene, photo: undefined, clip: undefined } }) } : p)) }));
export function reset() {
  director.stop();
  try { for (const store of [localStorage, sessionStorage]) for (const k of Object.keys(store)) if (k.startsWith('ghar-')) store.removeItem(k); } catch { /* private mode */ }
  location.reload();
}

if (globalThis.window) {
  setTimeout(readShared);
  setInterval(readShared, 60_000);
}
