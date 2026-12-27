// Each person hears the news in their own language, with the word they use for each relative. Made once, then kept.
import { TONGUES } from '../core/tongues.js';
import { callsFor } from '../core/homewords.js';
import desk from '../data/tongues.json';
import { get, familyNow, nameOf } from './store.js';
import { soundOf } from '../voice/speech.js';

const KEEP = 'ghar-told-v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEEP)) ?? {}; } catch { return {}; } };
const going = new Map();

export const tongueNow = (s = get()) => { const t = s.prefs[s.viewer]?.tongue ?? s.doorTongue; return TONGUES[t] ? t : 'en'; };
// Tara's own lines: the family's recorded ones in English, these in every other language.
export function deskNow(english) {
  const t = tongueNow();
  return t === 'en' ? english : Object.fromEntries(Object.entries(english).map(([line, was]) => [line, desk[t][line] ? { text: desk[t][line], tongue: t } : was]));
}
// As it was already told, without asking anyone: for the headlines that crawl along the bottom.
export const toldAlready = (story, s = get()) => (tongueNow(s) === 'en' ? story : { ...story, ...read()[keyOf(story, s)] });
const keyOf = (story, s) => [familyNow(s).key, story.id, s.viewer, tongueNow(s), story.anchor.length].join('|');

// The story as this person should hear it. When it can't be told truthfully in their language, it stays in English.
export function toldFor(story, s = get()) {
  const to = tongueNow(s), family = familyNow(s);
  if (to === 'en' || !story) return Promise.resolve(story);
  const key = keyOf(story, s);
  const dress = told => (told ? { ...story, ...told, english: story.anchor, sidekick: null, audio: {}, tongue: to } : story);
  const kept = read()[key];
  if (kept) return Promise.resolve(dress(kept));
  if (!going.has(key)) {
    const { headline, anchor, ask } = story, by = nameOf(story.by);
    const calls = callsFor({ tree: family.tree, viewer: s.viewer, people: family.people, text: `${headline} ${anchor} ${ask}`, to });
    going.set(key, fetch('/api/write', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({ text: story.source?.slice(0, 600), sender: by, she: family.tree?.[story.by] ? family.tree[story.by].sex === 'f' : undefined, item: { headline, anchor, ask }, to, calls, names: family.people.map(p => p.name).filter(n => new RegExp(`\\b${n}\\b`).test(`${headline} ${anchor} ${ask}`)) }) })
      .then(r => (r.ok ? r.json() : null)).then(o => {
        if (!o?.anchor) return null;
        const told = { headline: o.headline, anchor: o.anchor, ask: o.ask };
        try { localStorage.setItem(KEEP, JSON.stringify(Object.fromEntries([...Object.entries(read()), [key, told]].slice(-120)))); } catch { /* it is made again next time */ }
        return told;
      }).catch(() => null).finally(() => setTimeout(() => going.delete(key), 0)));
  }
  return going.get(key).then(dress);
}
// Two at a time, as the show opens, so nobody waits for a story or for a voice.
export async function getReady(stories) {
  const queue = [...stories];
  await Promise.all([0, 1].map(async () => { while (queue.length) { const o = await toldFor(queue.shift()); if (!get().muted) soundOf({ text: o.anchor, role: 'tara', audio: o.audio?.anchor, tongue: o.tongue }); } }));
}
