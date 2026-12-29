// Two phones, one home. Off until someone opens a home; then every new thing is sent once, and what the others
// send is asked for while the page is in view. What may be read is decided on the server, never here.
import { useSyncExternalStore } from 'react';
import { get, subscribe, familyNow, arrive, chooseFamily, watchAs, set, director, storiesOf, membersOf, consentOf, borrowSeat, returnSeat, keepAnswers, dropAnswer, offerExtra, growFamily, readAgain, cameIn } from './store.js';
import { sampleAnswer } from '../core/talkback.js';
import { floor } from '../voice/floor.js';
import { keepFilm, filmHere } from './films.js';
import { inviteLink, inviteFrom } from '../core/invite.js';
import { concerned, mayAir } from '../core/bulletin.js';
import { familyPart } from '../core/daily.js';
import { onlyKnown } from '../core/filephoto.js';
import { gap, asking as askFor, heardFrom, SLOW, QUIET } from '../core/asking.js';

const KEY = 'ghar-home-v1', PENDING = 'ghar-key';
// A little under the server's 200 KB for one thing.
const MOST = 185_000, MOST_PHOTO = 150_000;

// A door key, or the family's one link, arrives after the #. It is taken out of the address bar at once, and kept for
// this tab until it is used.
const linked = /^(#join=[\w-]+)&key=([\w.-]+)$/.exec(globalThis.location?.hash ?? '');
const doored = /^#door=([\w.-]{1,200})$/.exec(globalThis.location?.hash ?? '');
if (linked || doored) {
  try { sessionStorage.setItem(PENDING, JSON.stringify(linked ? { code: linked[1], key: linked[2] } : { code: '', door: doored[1] })); } catch { /* private mode */ }
  history.replaceState(null, '', location.pathname + location.search + (linked ? linked[1] : ''));
}
function pending() {
  try { const p = JSON.parse(sessionStorage.getItem(PENDING)); return p?.code === location.hash ? p : null; } catch { return null; }
}
export const pendingKey = () => pending()?.key ?? null;
export const pendingDoor = () => pending()?.door ?? null;
export const forgetKey = () => { try { sessionStorage.removeItem(PENDING); } catch { /* private mode */ } };

// ---- what is kept: one record for each family that has a home
let memory = null; // used when the browser will not store anything
const all = () => { try { return memory ?? JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return memory ?? {}; } };
function save(family, record) {
  const next = { ...all(), [family]: record };
  try { localStorage.setItem(KEY, JSON.stringify(next)); memory = null; } catch { memory = next; }
  changed();
}
const patch = (family, change) => { const now = all()[family]; if (now) save(family, { ...now, ...change(now) }); };
export const homeNow = () => all()[familyNow().key] ?? null;
export const isShared = () => { const h = homeNow(); return Boolean(h && !h.gone); };

// ---- what the screens watch
const listeners = new Set();
let version = 0, notice = null, ready = null, mine = null;
function changed() { version += 1; listeners.forEach(f => f()); }
const watch = f => (listeners.add(f), () => listeners.delete(f));
export function useHome() {
  useSyncExternalStore(watch, () => version);
  return { home: homeNow(), waiting: held(), notice, ready, mine, around, arrivals, waves, today: today?.family === familyNow().key ? today : null };
}
export function tellSender(text, gone) { notice = { text, gone, at: Date.now() }; changed(); }
// Whether somebody will answer back about this story: whoever told it on another phone, or, with one phone, the
// pretend family, whose answers are labelled as samples.
export function canAnswer(s, story) {
  if (!story || !story.by || [s.viewer, 'desk'].includes(story.by)) return false;
  return isShared() ? cameIn(s, story) : !s.seat && familyNow(s).key === 'raichand' && Boolean(sampleAnswer(story.by));
}
export const dismiss = () => { notice = null; changed(); };

// True while the server cannot be reached at all.
let lost = false;
function reached(yes) {
  if (lost === !yes) return;
  lost = !yes;
  changed();
  // What could not be written down or read is tried again.
  if (yes) readAgain();
}
// Something made here that has not gone, because there is no network.
function held() {
  const home = homeNow(), s = get();
  if (!lost || !home || home.gone) return false;
  return home.out.length > 0 || s.daily.some(a => a.waiting) || s.pictures.some(p => p.from === home.as && !p.received && !home.seen[p.id] && s.read[p.id]?.kind === 'unread');
}

async function call(body, wait = 15_000) {
  try {
    const res = await fetch('/api/home', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(wait) });
    const out = await res.json().catch(() => ({}));
    reached(true);
    return { ...out, status: res.status };
  } catch { reached(false); return { status: 0 }; }
}

// A video of one's own goes ahead of the note that names it, so the note never arrives without it. True when it is safe
// to leave the note: the family's server has it, or nobody is on another phone.
const asText = blob => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
export async function sendFilm(id, to, blob) {
  const kept = await keepFilm(id, blob), home = homeNow();
  if (!home || home.gone || get().viewer !== home.as) return kept;
  const res = await call({ op: 'film', key: home.key, id, to, type: blob.type.split(';')[0], data: await asText(blob) }, 45_000);
  return res.status === 200;
}
export async function seeFilm(id) {
  const here = await filmHere(id), home = homeNow();
  if (here || !home || home.gone) return here;
  const res = await call({ op: 'seefilm', key: home.key, id }, 45_000);
  if (res.status !== 200) return null;
  const blob = new Blob([Uint8Array.from(atob(res.data), c => c.charCodeAt(0))], { type: res.type });
  keepFilm(id, blob);
  return blob;
}

// Is there a shared home on this server at all? When there is not, nothing about sharing is shown.
let asking = null;
export function askReady() {
  asking ??= call({ op: 'ready' }).then(out => {
    ready = out.status === 200 && out.ready === true;
    // No answer, or a busy server, is not an answer: ask again next time.
    if (out.status !== 200) asking = null;
    changed();
    return ready;
  });
  return asking;
}

// ---- what this person has that the others have not had
const SENTENCE = {
  sensitive: 'This is theirs to tell. Send it to one person?',
  unsure: 'I’m not sure who you meant, so this one stays on this phone.',
  unread: 'Tara couldn’t read this one, so it stays on this phone.',
  'no-words': 'Tara couldn’t write down your words, so this one stays on this phone.',
  'too big': 'That one is too big to travel. It stays on this phone.',
  'bad media': 'That one couldn’t travel. It stays on this phone.',
  seat: 'You’re looking as someone else, so that stayed on this phone.',
};
const STORY = ['id', 'source', 'headline', 'anchor', 'sidekick', 'ask', 'topics', 'show', 'sensitive', 'unsure', 'people', 'photo', 'filePhoto', 'own', 'picture', 'prank', 'audio', 'scene', 'sent', 'at', 'means', 'sample', 'voice', 'series', 'clip', 'seconds'];
const only = (from, keys) => Object.fromEntries(keys.filter(k => from[k] !== undefined && from[k] !== null).map(k => [k, from[k]]));
const agreed = (s, story) => !story.unsure?.length && (!story.sensitive || concerned(story).every(p => s.yes[story.id]?.includes(p)));

// Everything `me` has made here, as { id, at, ready, why?, make }. Samples and things that arrived are never in it.
function outgoing(s, me) {
  const family = familyNow(s), out = [];
  const samples = new Set([...(family.pictures ?? []), ...(family.pranks ?? [])].map(x => x.id));
  const other = to => to && to !== 'all';
  const reachable = to => !other(to) || (to !== me && family.people.some(p => p.id === to));
  const add = (id, at, thing, more = {}) => out.push({ id, at: at ?? Date.now(), ready: true, make: () => ({ id, at: at ?? Date.now(), ...thing }), ...more });
  // A voice goes as a thing of its own when a picture is going too.
  const withClip = (id, at, kind, to, body) => {
    const { clip, seconds, ...rest } = body;
    if (!clip || (!rest.photo?.startsWith('data:') && clip.length + JSON.stringify(rest).length < MOST)) return add(id, at, { kind, to, body });
    add(id, at, { kind, to, body: rest });
    const part = { ...only(rest, ['id', 'headline', 'anchor', 'words', 'about', 'hide', 'people', 'topics', 'show', 'sensitive', 'means', 'source', 'text']), clip, seconds };
    if (clip.length + JSON.stringify(part).length < MOST) add(`${id}:clip`, at, { kind, to, body: part });
    else add(`${id}:clip`, at, { kind, to, body: part }, { ready: false, why: SENTENCE['too big'] });
  };
  const story = (st, at) => withClip(st.id, at, 'story', undefined, only(st, STORY));

  for (const p of s.pictures) {
    if (p.from !== me) {
      if (!p.remote) continue;
      for (const x of p.said ?? []) if (x.from === me) add(`say-${p.id}-${x.kind}`, p.at, { kind: 'react', body: { id: `say-${p.id}-${x.kind}`, storyId: p.id, kind: x.kind } });
      if (p.heardBy?.includes(me)) add(`heard-${p.id}`, p.at, { kind: 'react', body: { id: `heard-${p.id}`, storyId: p.id, kind: 'heard' } });
      continue;
    }
    if (p.received || p.sample || samples.has(p.id) || !reachable(p.to)) continue;
    const read = s.read[p.id], to = other(p.to) ? p.to : undefined;
    const body = only({ ...p, id: p.id, about: p.about === 'moti' ? 'moti' : undefined, means: read?.story?.means }, ['id', 'words', 'photo', 'about', 'own', 'asked', 'wrote', 'hide', 'clip', 'seconds', 'means', 'at']);
    const stop = !to && (read?.kind === 'refused' ? read.why : read?.kind === 'unsure' ? SENTENCE.unsure : read?.why === 'no-words' ? SENTENCE['no-words'] : null);
    // For everyone, it waits until Tara has read it. For one person it can go straight away.
    if (stop) add(p.id, p.at, {}, { ready: false, why: stop });
    else if (!to && (!read || read.kind === 'unread')) add(p.id, p.at, {}, { ready: false });
    else {
      withClip(p.id, p.at, 'picture', to, body);
      if (!to && read.story && ['story', 'waiting'].includes(read.kind)) {
        const { photo, clip, seconds, ...words } = read.story;
        if (agreed(s, read.story)) story(words, p.at); else add(words.id, p.at, {}, { ready: false });
      }
    }
  }
  for (const x of s.moti) {
    const read = s.read[x.id];
    if (x.what === 'said' && x.from === me && !x.received && read?.story && agreed(s, read.story)) story(read.story, x.at);
  }
  for (const m of s.sent) {
    if (m.by !== me || m.received) continue;
    const r = s.results[m.id], sample = r?.storyId && family.stories.find(x => x.id === r.storyId);
    const st = r?.story ?? sample;
    if (!st || !['story', 'waiting'].includes(r.kind)) continue;
    if (!agreed(s, st)) add(st.id, m.sentAt, {}, { ready: false });
    else story(sample ? only(sample, ['id', 'headline', 'anchor', 'source', 'people', 'topics', 'show', 'sensitive']) : { ...st, clip: m.clip, seconds: m.voice }, m.sentAt);
  }
  for (const n of s.notes) {
    // A private note with nobody to read it stays here.
    if (n.from !== me || n.received || !reachable(n.to) || (n.private && !other(n.to))) continue;
    const body = only({ ...n, about: typeof n.about === 'string' ? n.about : undefined, ask: n.ask === true ? true : undefined }, ['id', 'text', 'clip', 'seconds', 'video', 'room', 'private', 'about', 'ask']);
    withClip(n.id, n.at, 'note', other(n.to) ? n.to : undefined, body);
  }
  for (const a of s.daily) if (a.from === me && !a.received) add(`ans:${a.day}`, a.at, { kind: 'answer', body: only({ ...a, id: `ans:${a.day}` }, ['id', 'day', 'text', 'clip', 'seconds', 'means', 'at']) },
    a.waiting ? { ready: false } : a.stays ? { ready: false, why: SENTENCE['no-words'] } : {});
  for (const r of s.replies) if (r.from === me && !r.received) add(r.id, r.at, { kind: 'reply', to: r.to, body: only(r, ['id', 'storyId', 'text', 'clip', 'seconds', 'onAir']) });
  for (const r of s.reactions) if (r.from === me && !r.received) add(r.id, undefined, { kind: 'react', body: only(r, ['id', 'storyId', 'kind']) });
  for (const p of s.pranks) {
    if (samples.has(p.id) || p.id.startsWith('hello-')) continue;
    if (p.from === me && !p.received) add(p.id, p.at, { kind: 'prank', to: p.to, body: only({ ...p, ...(p.kind === 'own' && p.scene) }, ['id', 'at', 'kind', 'words', 'hindi', 'act', 'thing', 'noise', 'bait', 'photo', 'clip', 'seconds']) });
    if (p.to === me && p.remote) for (const k of ['found', 'laughed']) if (p[k]) add(`${p.id}:${k}`, p.at, { kind: 'prank', to: p.from, body: { id: p.id, kind: p.kind, found: p.found, laughed: p.laughed } });
  }
  return out;
}

// Put what is new on the list to send.
function collect() {
  const family = familyNow().key, home = all()[family];
  if (!home || home.gone) return;
  const s = get(), seen = { ...home.seen }, out = [...home.out];
  let added = false, told = null;
  for (const c of outgoing(s, home.as).sort((a, b) => a.at - b.at)) {
    if (seen[c.id] || out.includes(c.id)) continue;
    if (c.why) { seen[c.id] = 1; told = c.why; added = true; }
    else if (c.ready) { out.push(c.id); added = true; }
  }
  if (s.viewer !== home.as) {
    for (const c of outgoing(s, s.viewer)) if (c.ready && !seen[c.id] && !out.includes(c.id)) { seen[c.id] = 1; told = SENTENCE.seat; added = true; }
  }
  if (!added) return;
  lively = Date.now();
  save(family, { ...home, seen, out });
  if (told) tellSender(told);
}

// A photo too big to travel is drawn again, smaller, until it fits.
async function fit(url) {
  if (!url.startsWith('data:image/') || url.length <= MOST_PHOTO) return url;
  const image = await createImageBitmap(await (await fetch(url)).blob());
  let out = url;
  for (const [side, quality] of [[900, .7], [720, .7], [560, .65], [420, .6], [300, .55]]) {
    const k = Math.min(1, side / Math.max(image.width, image.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * k), height: Math.round(image.height * k) });
    c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
    out = c.toDataURL('image/jpeg', quality);
    if (out.length <= MOST_PHOTO) break;
  }
  return out;
}

// ---- one request at a time
let busy = false, timer = 0, failures = 0, retryAt = 0, askedAt = 0, lively = Date.now();
// When somebody last touched this phone, and which room they are looking at.
let touched = Date.now(), room = 'living';
export const inRoom = id => { room = id; };
// Someone is using it: a tab left open and forgotten does not count.
const using = () => Date.now() - touched < QUIET || director.get().at !== 'off';
export const showsMe = (s = get()) => s.prefs[s.viewer]?.show !== false;
// With somebody at the phone, the news on, or just after someone asked for a code, it keeps asking often, and oftener
// still with somebody else at home or the show on.
const every = () => gap({ quiet: Date.now() - lively > QUIET && !using(), company: Object.keys(around).length > 0, onAir: director.get().at !== 'off' });
// What the server last said it had told this phone, so that the next ask can be a cheap one.
let heard = null;
// The key this phone last said its room under, while the others may still believe it.
let inside = null;
// Said as the page goes away, when nothing slower would get there.
function leave() {
  if (inside) navigator.sendBeacon?.('/api/home', JSON.stringify({ op: 'leave', key: inside }));
  inside = null;
}

// ---- who is at home now: { person: room }. Held only while the page is open; there is no "last seen" anywhere.
let around = {}, arrivals = [], waves = [];
// When each was last seen here, so that coming home is said once and not every time a screen wakes.
const seenHere = new Map();
let looked = false;
function nowHere(here) {
  const now = Date.now();
  if (looked) for (const id of Object.keys(here)) if (now - (seenHere.get(id) ?? 0) > QUIET) arrivals = [...arrivals, id];
  for (const id of Object.keys(here)) seenHere.set(id, now);
  looked = true;
  if (JSON.stringify(here) === JSON.stringify(around)) return;
  around = here;
  changed();
}
const nobodyHere = () => { if (Object.keys(around).length) { around = {}; changed(); } };
export const heardArrivals = () => { arrivals = []; changed(); };
export const heardWaves = () => { waves = []; changed(); };
// A wave goes at once or not at all: there is no sense in one that arrives tomorrow.
export async function wave(to) {
  const home = homeNow();
  if (!home || home.gone) return { ok: false };
  const id = `w${Date.now().toString(36)}`;
  const res = await call({ op: 'add', key: home.key, thing: { id, kind: 'wave', to, body: { id } } });
  return { ok: res.status === 200, soon: res.status === 429 };
}

// ---- the question of the day: which day it is in India, and who has answered. What they said stays on the server
// until this person has answered too.
let today = null;
function heardToday(family, day, answered, lit) {
  if (today?.family === family && today.day === day && answered.join() === today.answered.join() && lit.join() === today.lit.join()) return;
  today = { family, day, answered, lit };
  changed();
}
// This phone's diya for today, in the shared home. It rides on the next asking, and on every one after it until
// midnight, so a lost request loses nothing.
export function lightLamp() {
  const home = homeNow(), s = get();
  if (!home || home.gone || today?.family !== familyNow().key || home.as !== s.viewer || s.lamp === today.day) return false;
  set({ lamp: today.day });
  askedAt = 0; lively = Date.now();
  changed();
  now();
  return true;
}
offerExtra(audience => {
  const home = homeNow(), s = get();
  if (!home || home.gone || today?.family !== familyNow().key || s.viewer !== home.as) return null;
  return familyPart({ answers: s.daily.filter(a => !a.waiting && !a.stays), day: today.day, me: s.viewer, joined: home.in, audience });
});
const ANSWER_REFUSED = {
  sensitive: 'That is theirs to tell, so it stayed with you. You can answer another way.',
  'too late': 'That was an earlier day’s question, so it stayed with you.',
};

// News I sent from outside the app. Nobody sees news about themselves, so it is shown from the seat of someone
// at home who may see it, an elder first. With the set on it breaks in; otherwise the room offers it.
export function seatFor(story) {
  const s = get(), family = familyNow(s), members = membersOf(s);
  const may = members.filter(m => m.id !== story.by && mayAir(story, [m.id], members, consentOf(s)));
  return may.find(m => family.elders.includes(m.id)) ?? may[0] ?? null;
}
export function showMine(story) {
  const seat = seatFor(story);
  mine = null;
  changed();
  if (!seat) return;
  borrowSeat(seat.id);
  // In the middle of the big show, you get your seat back once it has been told.
  const { at, special } = director.get();
  director.play(story, { justIn: true, ...(special && !['off', 'idle', 'signoff'].includes(at) && { after: returnSeat }) });
}

// The same, for news that arrives by itself: it waits while somebody has the floor or a family voice is on, so that
// no seat changes under them.
const mineLater = [];
const floorBusy = () => floor.taken() || director.get().beat === 'voice';
function mineArrived(story) {
  if (floorBusy()) mineLater.push(story);
  else showMine(story);
}
function showWaiting() {
  if (!mineLater.length || floorBusy()) return;
  const [first, ...rest] = mineLater.splice(0);
  if (director.get().at === 'off') { mine = first.id; changed(); return; }
  showMine(first);
  for (const story of rest) director.breaking(story);
}
floor.on(() => queueMicrotask(showWaiting));
director.subscribe(() => { if (mineLater.length) queueMicrotask(showWaiting); });

function over(family) {
  nobodyHere();
  patch(family, () => ({ gone: true, out: [] }));
  tellSender('This shared home has ended. It lasts 14 days. You can start a new one.', true);
}
function later() {
  failures += 1;
  retryAt = Date.now() + Math.min(SLOW, 1000 * 2 ** failures);
}
const sent = (family, id) => patch(family, h => ({ out: h.out.filter(x => x !== id), seen: { ...h.seen, [id]: 1 } }));

async function sendNext(family, home) {
  const id = home.out[0], c = outgoing(get(), home.as).find(x => x.id === id);
  // Taken back before it went, or not ready after all.
  if (!c?.ready) return patch(family, h => ({ out: h.out.filter(x => x !== id) }));
  let thing;
  try {
    thing = c.make();
    if (thing.body.photo) thing = { ...thing, body: { ...thing.body, photo: await fit(thing.body.photo) } };
  } catch { sent(family, id); return tellSender(SENTENCE['bad media']); }
  const res = await call({ op: 'add', key: home.key, thing });
  if (res.status === 200) {
    failures = 0; retryAt = 0; lively = Date.now();
    // Mine is in, so the others' can be asked for at once.
    if (thing.kind === 'answer') askedAt = 0;
    return sent(family, id);
  }
  if (res.status === 410 || res.error === 'bad key') return over(family);
  if (res.status === 400 || res.status === 413) {
    failures = 0;
    // A refused answer is taken back off this phone, so that it can be given again. It is not marked as sent.
    if (thing.kind === 'answer') {
      patch(family, h => ({ out: h.out.filter(x => x !== id) }));
      dropAnswer(thing.body.day, home.as);
      return tellSender(ANSWER_REFUSED[res.error] ?? SENTENCE[res.error] ?? SENTENCE['bad media']);
    }
    sent(family, id);
    // An answer to something that was never shared is not worth a word.
    if (res.error !== 'no such story') tellSender(SENTENCE[res.error] ?? SENTENCE['bad media']);
    return;
  }
  later();
}

// The family as the server has it now, when somebody has been added to it. Whoever started the home is sent the new key too.
function grow(family, { own, keys }) {
  if (familyNow().key !== family || own.people.length < get().own.told.people.length) return;
  patch(family, h => (keys && h.keys ? { keys: { ...h.keys, ...keys } } : {}));
  if (own.people.length > get().own.told.people.length) growFamily(own);
}
// Adds one person to the shared home: { ok } or { ok: false, why }.
export async function addPerson(person) {
  const family = familyNow().key, home = homeNow();
  const res = await call({ op: 'person', key: home.key, person });
  if (res.status === 410 || res.error === 'bad key') { over(family); return { ok: false, why: 'This shared home has ended.' }; }
  if (res.status !== 200) return { ok: false, why: res.status === 400 || res.status === 403 ? res.error : 'That didn’t go through. Please try again.' };
  grow(family, { own: res.own, keys: res.key && { [res.id]: res.key } });
  lively = Date.now();
  return { ok: true };
}

// Who has come into the home. In a family that was typed in, the others are told once about each newcomer. The first
// answer to somebody who has just joined only says who was there already.
function whoIsIn(family, ids) {
  const h = all()[family];
  if (!h || (h.in && ids.length === h.in.length && ids.every(id => h.in.includes(id)))) return;
  const fresh = h.in && familyNow().id === 'own' ? ids.filter(id => id !== h.as && !h.in.includes(id)) : [];
  // Their coming in is said as joining, so it is not said a second time as coming home.
  for (const id of fresh) seenHere.set(id, Date.now());
  patch(family, () => ({ in: ids, came: [...(h.came ?? []), ...fresh] }));
}
export const heardCame = () => patch(familyNow().key, () => ({ came: [] }));
// While who is in is on the screen, keep asking often.
export function keepAsking() { lively = Date.now(); if (!busy) schedule(); }

async function askSince(family, home) {
  askedAt = Date.now();
  const here = !document.hidden && using() && showsMe() ? room : undefined;
  const have = get().daily.map(a => `${a.day}:${a.from}`);
  // How many of the family this phone has, or has keys for, so that it is told of anyone added.
  const knows = familyNow().id === 'own' ? Math.min(familyNow().people.length, home.keys ? Object.keys(home.keys).length : Infinity) : undefined;
  const asked = askFor({ op: 'since', key: home.key, after: home.after, who: true, ...(knows && { knows }), ...(knows && !home.keys && !home.from && { whose: true }), ...(here && { room: here }), ...(have.length && { have }), ...(get().lamp && { lamp: get().lamp }) }, heard, askedAt);
  if (here) inside = home.key; else leave();
  const res = await call(asked.body);
  if (res.status === 410 || res.error === 'bad key') return over(family);
  if (res.status !== 200 || familyNow().key !== family) { heard = null; return nobodyHere(); }
  if (res.same) return;
  // Not remembered until all of it has been taken in.
  heard = null;
  // Before anything else, so that news from somebody new has their name on it.
  if (res.own) grow(family, res);
  if (res.from) { patch(family, () => ({ from: res.from })); changed(); }
  if (res.in) whoIsIn(family, res.in);
  nowHere(res.here ?? {});
  if (res.day) heardToday(family, res.day, res.answered ?? [], res.lamps ?? []);
  if (res.answers) {
    lively = Date.now();
    keepAnswers(res.answers.map(t => ({ day: t.body.day, from: t.by, text: t.body.text, clip: t.body.clip, seconds: t.body.seconds, means: t.body.means, at: t.at, about: t.about, received: true })));
  }
  if (res.waves) { waves = [...new Set([...waves, ...res.waves])]; lively = Date.now(); changed(); }
  if (res.things.length) {
    lively = Date.now();
    // Marked before they are stored, so nothing that arrived is ever sent back.
    patch(family, h => ({ seen: { ...h.seen, ...Object.fromEntries(res.things.map(t => [t.id, 1])) } }));
    const things = await onlyKnown(res.things);
    if (familyNow().key !== family) return;
    // Every one is handed over: on air they queue, and with the news off they wait for "Watch it".
    for (const id of arrive(things, home.as)) {
      const story = storiesOf(get()).find(x => x.id === id);
      if (!story) continue;
      if (story.by !== get().viewer || !story.via) director.breaking(story);
      else if (director.get().at !== 'off') mineArrived(story);
      else { mine = story.id; changed(); }
    }
  }
  patch(family, () => ({ after: res.next }));
  heard = heardFrom(asked, res);
  // There may be another page.
  if (res.next > home.after && res.things.length) askedAt = 0;
}

async function pump() {
  clearTimeout(timer);
  if (busy || document.hidden) return;
  const family = familyNow().key, home = all()[family];
  if (!home || home.gone) return;
  busy = true;
  try {
    if (home.out.length && Date.now() >= retryAt) await sendNext(family, home);
    else if (Date.now() - askedAt >= every()) await askSince(family, home);
  } catch { later(); }
  busy = false;
  schedule();
}
function schedule() {
  clearTimeout(timer);
  const home = homeNow();
  if (!home || home.gone || document.hidden) return;
  const due = Math.min(askedAt + every(), home.out.length ? retryAt : Infinity);
  timer = setTimeout(pump, Math.max(50, due - Date.now()));
}
const now = () => { clearTimeout(timer); timer = setTimeout(pump, 0); };

// ---- a key for this person's own assistant or phone page. Kept only in the memory of whoever asked.
export async function askAgent(renew = false) {
  const family = familyNow().key, home = homeNow();
  if (!home || home.gone) return null;
  const res = await call({ op: 'agent', key: home.key, ...(renew && { renew: true }) });
  if (res.status === 410 || res.error === 'bad key') { over(family); return null; }
  if (res.status !== 200) return null;
  // Something may be on its way, so ask often for a while.
  lively = Date.now();
  now();
  return { key: res.key, url: res.url };
}

// ---- opening and joining
// Everything already here before the home was opened stays here.
function begin(family, record) {
  // Answers belong to the home they were given in.
  today = null;
  set({ daily: [], lamp: '' });
  const s = get();
  const seen = Object.fromEntries(familyNow().people.flatMap(p => outgoing(s, p.id)).map(c => [c.id, 1]));
  askedAt = 0; retryAt = 0; failures = 0; lively = Date.now(); heard = null;
  save(family, { ...record, after: 0, seen, out: [] });
  now();
}

// A new home for this family, for 14 days. Answers { ok } or { ok: false, why }.
export async function openHome() {
  const s = get(), family = familyNow(s);
  const res = await call({ op: 'open', ...(family.custom || s.family === 'own' ? { own: s.own.told } : { family: family.id }), as: s.viewer });
  if (res.status !== 200) return { ok: false, why: res.status === 429 ? 'Too many homes were opened just now. Try again in an hour.' : 'The home didn’t open just now. Please try again.' };
  begin(family.key, { key: res.key, keys: res.keys, door: res.door, as: s.viewer, in: [] });
  notice = null;
  changed();
  return { ok: true };
}

// A link from the family: this phone is that person, in that family.
export function joinHome(invite, key) {
  const person = key.split('.')[1];
  chooseFamily(invite.family, invite.own);
  if (!familyNow().people.some(p => p.id === person)) return;
  watchAs(person);
  set(s => ({ greeted: [...new Set([...s.greeted, person])] }));
  const family = familyNow().key, had = all()[family];
  if (had?.key !== key) begin(family, { key, as: person });
  forgetKey();
  now();
}

// ---- the family's one link
const DOOR = {
  gone: 'This home has ended. A shared home lasts 14 days. Ask your family for a new link.',
  'bad key': 'That link didn’t work. Ask your family to send it again.',
  'unknown person': 'That link didn’t work. Ask your family to send it again.',
  'not set up': 'Shared homes aren’t open just now. Please try again in a little while.',
  resting: 'Too many tries just now. Please try again in a little while.',
};
const refused = res => ({ ok: false, error: res.error, why: DOOR[res.error] ?? 'The home didn’t answer. Check your connection and try again.' });
const homeOf = key => key.split('.')[0];
// The home this device is already in behind a door: [family's key here, record], or nothing.
const mineBehind = door => Object.entries(all()).find(([, h]) => !h.gone && homeOf(h.key) === door.split('.')[1]) ?? [];

// A token this phone makes before it claims, and keeps: if the answer is lost, the same token gets the same seat.
const CLAIMS = 'ghar-claim-v1';
let claims = null;
const claimed = door => { try { return claims?.[door] ?? JSON.parse(localStorage.getItem(CLAIMS))?.[door]; } catch { return claims?.[door]; } };
function claiming(door, person) {
  const token = claimed(door)?.token ?? Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
  claims = { ...claims, [door]: { token, as: person } };
  try { localStorage.setItem(CLAIMS, JSON.stringify({ ...JSON.parse(localStorage.getItem(CLAIMS)), ...claims })); } catch { /* private mode */ }
  return token;
}

// What is behind a family's link: the family, which seats are free, and whether this phone is in already or was asking.
export async function askSeats(door) {
  const res = await call({ op: 'seats', door });
  if (res.status !== 200) return refused(res);
  const [family, had] = mineBehind(door);
  // A typed-in family keeps the name this device already stores it under.
  const invite = inviteFrom(res, family?.replace(/^own-/, '') ?? door.split('.')[1].slice(0, 8));
  if (!invite) return refused({ error: 'bad key' });
  return { ok: true, invite, seats: res.seats, key: had?.key ?? null, tried: claimed(door)?.as ?? null };
}
// Takes a seat and comes in as that person.
export async function claimSeat(invite, door, person) {
  const res = await call({ op: 'claim', door, as: person, token: claiming(door, person) });
  // Somebody else's for certain, so it is not one this phone is still asking about.
  if (res.error === 'taken') claiming(door, null);
  if (res.status !== 200) return refused(res);
  joinHome(invite, res.key);
  return { ok: true };
}
// The one link for the family group, or null when this phone did not start the home. It is short, so its square is easy to scan.
export function familyLink() {
  const home = homeNow();
  return home?.door && !home.gone ? `${location.origin}/#door=${home.door}` : null;
}

// The link that opens this home as one person, or null when this phone does not hold their key.
export function linkFor(person, talk) {
  const s = get(), home = homeNow();
  const key = home?.keys?.[person] ?? (home?.as === person ? home.key : null);
  return key ? inviteLink(location.origin, { family: s.family, own: s.own, as: person, talk, key }) : null;
}

if (globalThis.window) {
  subscribe(() => { collect(); if (homeNow()?.out.length && !busy && Date.now() >= retryAt) now(); else schedule(); });
  // A page out of sight is not at home, and what it last saw is not shown when it comes back.
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); leave(); nobodyHere(); heard = null; } else { askedAt = 0; heard = null; touched = Date.now(); now(); } });
  addEventListener('pagehide', leave);
  for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, () => { const idle = !using(); touched = Date.now(); if (idle) schedule(); }, { capture: true, passive: true });
  addEventListener('online', () => { heard = null; askedAt = 0; retryAt = 0; failures = 0; now(); readAgain(); });
  // A phone brought back from the background (Safari keeps whole pages) or a window clicked into asks at once.
  const back = () => { if (document.hidden) return; askedAt = 0; heard = null; touched = Date.now(); now(); };
  addEventListener('pageshow', e => { if (e.persisted) back(); });
  addEventListener('focus', back);
  addEventListener('offline', () => reached(false));
  setTimeout(() => { collect(); now(); });
}
