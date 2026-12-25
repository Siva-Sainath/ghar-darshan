// What the family has said and chosen. Saved on this device only.
import { useSyncExternalStore } from 'react';
import data from '../data/raichand.json';
import { toStory } from '../core/newsroom.js';
import { createDirector } from '../core/director.js';
import { mayAir } from '../core/bulletin.js';
import { createVoice } from '../voice/voice.js';

const KEY = 'ghar-darshan-v2';
const fresh = () => ({ viewer: 'rahul', room: [], sent: [], arrived: [], results: {}, yes: {}, off: [], prefs: {}, tips: [], muted: false, loud: false });
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* private mode */ }
let state = { ...fresh(), ...saved, view: 'tv', chat: false, unread: 0, live: false, toast: null, tuned: false, sheet: null };

const listeners = new Set();
export const get = () => state;
export function set(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try {
    const { viewer, room, sent, arrived, results, yes, off, prefs, tips, muted } = state;
    localStorage.setItem(KEY, JSON.stringify({ viewer, room, sent, arrived, results, yes, off, prefs, tips, muted }));
  } catch { /* storage full or blocked */ }
  listeners.forEach(f => f());
}
const subscribe = f => (listeners.add(f), () => listeners.delete(f));
export const useStore = () => useSyncExternalStore(subscribe, get);

export const membersOf = s => data.people.map(p => ({ ...p, prefs: { ...p.prefs, ...s.prefs[p.id] } }));
export const audienceOf = s => [s.viewer, ...s.room.filter(id => id !== s.viewer)];
export const consentOf = s => ({ yes: s.yes, off: s.off });
// Every story the family has so far: this morning's, plus what messages have brought in.
export function storiesOf(s) {
  const fromMessages = Object.values(s.results).map(r => r.story).filter(Boolean);
  const curated = data.stories.filter(x => !x.live || s.arrived.includes(x.id));
  return [...fromMessages, ...curated];
}
export const messagesOf = s => [...data.chat.map(m => ({ ...m, storyId: m.story })), ...s.sent];

export const signed = new Map();
export const voice = createVoice({ isMuted: () => state.muted, signed });
export const director = createDirector({
  say: voice.say,
  cue: voice.cue,
  context: () => ({ audience: audienceOf(state), members: membersOf(state), stories: storiesOf(state), tapes: data.tapes, state: consentOf(state), desk: data.desk }),
});

const clock = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const storyFor = (s, message) => s.results[message.id]?.story ?? data.stories.find(x => x.id === message.storyId) ?? null;
export const canAir = (s, story) => mayAir(story, audienceOf(s), membersOf(s), consentOf(s));

async function remoteWriter(message, sender) {
  const res = await fetch('/api/write', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: message.text, sender: sender.id }) });
  if (!res.ok) return null;
  const out = await res.json();
  for (const [text, sig] of Object.entries(out.sigs ?? {})) signed.set(text, sig);
  return out;
}

// A new line in the family chat. A sample line uses its checked script; anything else goes to the newsroom.
export async function post({ id, by, at = clock(), text, photo, voice: seconds, story, source }) {
  const message = { id: id ?? `u${Date.now()}`, by, at, text, photo, voice: seconds, source };
  const sample = data.stories.find(x => x.id === story && x.source === text && x.by === by);
  set(s => ({ sent: [...s.sent.filter(m => m.id !== message.id), { ...message, storyId: sample?.id }], unread: s.chat ? 0 : s.unread + 1 }));
  voice.cue('ping');
  const result = await toStory(message, membersOf(state), { writer: !sample && state.live ? remoteWriter : null });
  if (sample) {
    set(s => ({ arrived: [...new Set([...s.arrived, sample.id])], results: { ...s.results, [message.id]: { kind: sample.sensitive ? 'waiting' : 'story', trace: result.trace, storyId: sample.id } } }));
  } else set(s => ({ results: { ...s.results, [message.id]: result } }));
  return { message, result, story: sample ?? result.story };
}

export function send(text, extra = {}) {
  const by = state.viewer;
  return post({ by, text, ...extra }).then(({ message, result, story }) => {
    if (story && !result.trace.some(t => t.name === 'Kindness check' && result.kind === 'refused')) set({ toast: { messageId: message.id, by } });
    return { message, result, story };
  });
}

export function watchAs(id) {
  set({ viewer: id, room: [], toast: null, view: 'tv' });
}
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
export function reset() {
  director.stop();
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
  location.reload();
}
