// One way in: a message from an assistant, a phone shortcut or a message app becomes family news here on the
// server, with no page open. It goes through the app's own newsroom and the same check as a phone's.
// Nothing in a message is followed as an instruction, and a message cannot say who it is from.
import { createHash } from 'node:crypto';
import { chat } from './_sarvam.js';
import { newsOf } from './_write.js';
import { homes, KEEP_SECONDS } from './_store.js';
import { check, homePeople, visibleTo, VIAS } from '../src/core/homelog.js';
import { newsFrom } from '../src/core/submissions.js';
import { REFUSAL, refusalFor } from '../src/core/safety.js';
import { familyOf, customFamily } from '../src/core/families.js';
import { feedFor } from '../src/core/feed.js';
import { hasYes } from '../src/core/bulletin.js';
import { partTonight } from '../src/core/episode.js';
import { touches, secretNumber } from '../src/core/audience.js';

export const MOST_TEXT = 600, MOST_ID = 200, PER_HOUR = 30, PER_DAY = 100;
export const STATUSES = ['on air', 'sent', 'waiting', 'refused'];
// After this long no new question is put to Sarvam. One question can take 25 seconds, and the function is stopped at 45.
const PATIENCE = 15_000;

const WHY = {
  air: 'It is on the family TV.',
  sensitive: 'This is private or big news, so it is not on the TV. It is waiting for your yes in Ghar Darshan.',
  unsure: 'I am not sure who or what you meant, so it is not on the TV. It is waiting for you in Ghar Darshan.',
  unread: 'I could not read it just now, so it is not on the TV. It is waiting for you in Ghar Darshan.',
  abuse: 'That one stays off the TV. Unkind words are not read out.',
  public: 'Only news about our own family goes on the TV.',
  chat: 'That is very short, or sounds like a hello or a question. Say what happened in a few more words.',
  other: 'That one could not be sent.',
};
const refused = (why, code) => ({ status: 'refused', headline: '', why, ...(code && { code }) });
const hashed = text => createHash('sha256').update(text).digest('base64url').slice(0, 22);
const clipped = text => (text.length <= 60 ? text : `${text.slice(0, 60).replace(/\s+\S*$/, '')}…`);
const treeOf = ({ family, own }) => (family ? familyOf(family).tree : customFamily({ ...own, fid: 'home' }).tree);

// Who one message is for: undefined for everyone, the person, or null when nobody is called that.
function meant(to, people) {
  if (to === undefined || to === null || to === '') return undefined;
  const word = String(to).trim().toLowerCase();
  if (word === 'all' || word === 'everyone') return undefined;
  return people.find(p => [p.id, p.name, p.call].some(n => n?.toLowerCase() === word)) ?? null;
}

async function add(store, home, thing, people) {
  const checked = check(thing, people);
  // Below 0 the home is gone, or somebody was just added: either way nothing was written and the sender tries again.
  if (checked.ok && await store.add(home, checked.thing, people.length) < 0) throw new Error('not kept');
  return checked;
}

// Everything written down for the home, oldest first.
async function logged(store, home, from = 0) {
  const things = [];
  for (let after = from; ;) {
    const page = await store.since(home, after);
    if (!page) throw new Error('gone');
    things.push(...page.things);
    if (page.next === after) return things;
    after = page.next;
  }
}

async function decide({ store, record, people, sender, home, text, via, to, name, at }, ask, now) {
  const by = sender.id;
  // For one person it is a private note, in their own words: nothing to write, so Sarvam never sees it.
  // Unkind words are stopped here too, as they are in the app.
  if (to) {
    if (refusalFor(text) === 'abuse') return refused(WHY.abuse);
    const made = await add(store, home, { id: `in-${name}`, kind: 'note', by, to: to.id, at, body: { text, private: true, room: 'chai' } }, people);
    return made.ok ? { status: 'sent', headline: `A note for ${to.name}`, why: `Only ${to.name} can see it. It is not on the TV.` } : refused(WHY.other);
  }
  let written = null;
  const writer = async () => {
    const started = now(), tree = treeOf(record);
    const quick = async (...q) => (now() - started > PATIENCE ? null : Promise.resolve().then(() => ask(...q)).catch(() => null));
    written = await newsOf(quick, { sender: sender.name, she: tree?.[by] ? tree[by].sex === 'f' : undefined, text, names: people.map(p => p.name) });
    return written;
  };
  // With no writer's answer this quotes their own words; it never makes a story up.
  const told = (await logged(store, home)).flatMap(t => (t.kind === 'story' ? t.body.filePhoto ?? [] : []));
  const out = await newsFrom({ id: `in-${name}`, by, text, at }, people, { writer, used: () => told });
  if (out.kind === 'refused') return refused(out.why === REFUSAL.public ? WHY.public : WHY.abuse);
  if (out.kind === 'chat') return refused(WHY.chat);

  const story = out.story;
  // A word list cannot know that "his wife left him" is private. So when the writer did not answer, nobody has
  // judged it, and it waits for the sender whatever it says. The list only helps to say why.
  const personal = written?.sensitive || story?.sensitive || secretNumber(text) || (!written && touches(text));
  let why = !story ? 'unread' : written?.unsure || story.unsure.length ? 'unsure' : personal ? 'sensitive' : !written ? 'unread' : null;
  if (!why) {
    const checked = check({ id: `in-${name}`, kind: 'story', by, at, body: { ...story, via } }, people);
    // The check reads past characters nobody can see, so it may find big news the newsroom missed.
    if (checked.ok && !checked.thing.body.sensitive) {
      if (await store.add(home, checked.thing, people.length) < 0) throw new Error('not kept');
      return { status: 'on air', headline: story.headline, why: WHY.air };
    }
    why = checked.ok ? 'sensitive' : checked.why;
    if (!['sensitive', 'unsure', 'unread'].includes(why)) return refused(WHY.other);
  }
  const body = { id: `m-in-${name}`, text, via, why, ...(written?.means && { means: written.means }) };
  const held = await add(store, home, { id: `held-${name}`, kind: 'held', by, at, body }, people);
  return held.ok ? { status: 'waiting', headline: story?.headline ?? `${sender.name}: “${clipped(text)}”`, why: WHY[why] } : refused(WHY.other);
}

// `who` is { home, person } from a key. Answers { status, headline, why }, and `code` when the request itself was at fault.
// The same id, or the same words again within ten minutes, is one message and gets the same answer.
export async function receive({ redis, who, text, via, id, to }, { chat: ask = chat, now = Date.now, pause = ms => new Promise(go => setTimeout(go, ms)) } = {}) {
  const store = homes(redis), record = await store.family(who.home);
  if (!record) throw new Error('gone');
  const people = homePeople(record), sender = people.find(p => p.id === who.person);
  if (typeof text !== 'string' || !text.trim()) return refused('There is nothing to send.', 400);
  const words = text.trim();
  if (words.length > MOST_TEXT) return refused(`That is too long. Keep it under ${MOST_TEXT} letters.`, 400);
  const given = id !== undefined && id !== null && id !== '';
  if (given && (typeof id !== 'string' || id.length > MOST_ID)) return refused('That id is not one I can use.', 400);
  const one = meant(to, people);
  if (one === null) return refused(`I don't know who that is. Say one of: ${people.filter(p => p !== sender).map(p => p.name).join(', ')}.`, 400);
  if (one === sender) return refused('That is you. Say who else it is for.', 400);

  const at = now(), name = hashed(given ? `id|${id}` : `text|${Math.floor(at / 600_000)}|${one?.id ?? ''}|${words}`);
  const key = `heard:${who.home}:${who.person}:${name}`;
  // Whoever claims the key does the work. A second copy arriving meanwhile waits for the same answer.
  let mine = false;
  for (let go = 0; go < 80 && !mine; go++) {
    mine = await redis('SET', key, '', 'NX', 'EX', 60) === 'OK';
    if (mine) break;
    const had = await redis('GET', key);
    if (had) return JSON.parse(had);
    await pause(500);
  }
  if (!mine) throw new Error('busy');
  try {
    if (!await store.allow(who.home, who.person, PER_HOUR, PER_DAY)) {
      await redis('DEL', key);
      return refused('That is a lot of messages for now. Try again later.', 429);
    }
    const answer = await decide({ store, record, people, sender, home: who.home, text: words, via: VIAS.includes(via) ? via : 'other', to: one, name, at }, ask, now);
    await redis('SET', key, JSON.stringify(answer), 'EX', KEEP_SECONDS);
    return answer;
  } catch (failed) {
    // Let a retry start again.
    await redis('DEL', key).catch(() => {});
    throw failed;
  }
}

// The news this person may hear: what the others sent, then the sample family's own stories. Never their own,
// never anything about them, and nothing says that something was left out.
export async function familyNews(redis, who, now = Date.now()) {
  const store = homes(redis), record = await store.family(who.home);
  if (!record) throw new Error('gone');
  const people = homePeople(record), name = id => people.find(p => p.id === id)?.name ?? 'Family';
  const things = await logged(store, who.home, await store.joined(who.home, who.person));
  const family = record.family ? familyOf(record.family) : null;
  const samples = new Set(family?.stories.map(s => s.id));
  const item = (headline, by, when, ask, sample) => ({ headline, from: name(by), when, ask: ask || `Call ${name(by)} and ask about it.`, ...(sample && { sample: true }) });
  const sent = things.filter(t => t.kind === 'story' && t.by !== who.person && visibleTo(t, who.person)).reverse().slice(0, 10);
  const seen = new Set(sent.map(t => t.body.id));
  // The same as on the TV: `live` stories arrive during the show, big ones wait for a yes, and a story told in
  // parts gives only tonight's part, so the ending is not told early.
  const told = feedFor(who.person, family?.stories ?? []).filter(s => !s.live && !seen.has(s.id) && hasYes(s, { yes: family.yes }) && (!s.series || s.series.part === partTonight(s.series, now)));
  return [
    ...sent.map(t => item(t.body.headline, t.by, new Date(t.at).toISOString(), t.body.ask, samples.has(t.body.id))),
    ...told.slice(0, 10).map(s => item(s.headline, s.by, family.chat.find(c => c.story === s.id)?.at ?? 'earlier today', s.ask, true)),
  ];
}
