// The family that was chosen, in one shape whatever it came from: the Raichands with their recordings,
// one of the other made-up families, or a family the person typed in. Pure.
import list from '../data/families.json' with { type: 'json' };
import raichand from '../data/raichand.json' with { type: 'json' };
import home from '../data/home.json' with { type: 'json' };
import archive from '../data/archive.json' with { type: 'json' };
import reactions from '../data/reactions.json' with { type: 'json' };
import shared from '../data/shared.json' with { type: 'json' };
import { TOPICS, topicsOf } from './topics.js';
import { relation, treeFrom, whose, RELATIONS } from './kin.js';

export const FAMILIES = list.families;
export const CITIES = { Delhi: 330, Mumbai: 330, Jaipur: 330, Amritsar: 330, Bengaluru: 330, Kochi: 330, Dubai: 240, London: 0, Toronto: -300 };
const ZONES = { Dubai: 'Asia/Dubai', London: 'Europe/London', Toronto: 'America/Toronto' };
// The real time in someone's city, summer time and all.
export const clockFor = (city, now = new Date()) => {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ZONES[city] ?? 'Asia/Kolkata', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(p => [p.type, p.value]));
  const offset = Math.round((Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute) - now) / 60000);
  return { city, offset, time: `${part.hour}:${part.minute}` };
};

export const ROOM_DOING = { living: 'In the living room', chai: 'On the chai balcony', kitchen: 'In the kitchen', archive: 'Looking at old memories', pets: 'Out in the courtyard', bedroom: 'Lying down for a bit' };
// Who a typed-in person looks like until they pick for themselves, by age and sex. Only 0, the grandparents, is grey.
const BORROW = { f0: ['dadi', 'lata', 'maaji', 'ammamma'], m0: ['babuji', 'joseph', 'raghavan', 'yash', 'harish'], f1: ['leela', 'nandini', 'sunita', 'zoya'], m1: ['vinod', 'kabir', 'imran', 'arjun', 'dev'], f2: ['tara', 'mira', 'anjali', 'ayesha', 'poo', 'meenu', 'zoya'], m2: ['dev', 'rohan', 'arjun', 'imran', 'kabir', 'harpreet'], f3: ['guddi'], m3: ['chintu', 'golu', 'krish'] };

// How old someone counts as: 0 the grandparents, 1 the parents, 2 their children, 3 the little ones.
function agesOf(f) {
  if (f.custom) return Object.fromEntries(f.people.map(p => [p.id, p.gen ?? 2]));
  const deep = id => { const ps = (f.tree[id]?.parents ?? []).filter(p => f.tree[p]); return ps.length ? 1 + Math.max(...ps.map(deep)) : 0; };
  const own = Object.fromEntries(f.people.map(p => [p.id, deep(p.id)]));
  const start = f.people.some(p => /^grand(mother|father)$/.test(p.role)) ? 0 : 1;
  // Someone who married in is the same age as the one they married.
  return Object.fromEntries(f.people.map(p => [p.id, start + Math.max(own[p.id], own[f.tree[p.id]?.spouse] ?? 0)]));
}
// The words one person uses for the others, so "bua" in their message is understood.
function wordsFor(tree, people, me) {
  const kin = {};
  for (const p of people) {
    if (p.id === me) continue;
    for (const word of relation(tree, me, p.id)?.words ?? []) (kin[word] ??= []).push(p.id);
  }
  return kin;
}
const related = tree => (viewer, id) => relation(tree, viewer, id);

const quiet = gen => (gen === 0 ? ['21:00', '07:00'] : ['22:30', '07:00']);
const prefs = gen => ({ cares: Object.keys(TOPICS), close: [], neverAbout: [], comedy: true, pace: gen === 0 ? 'slow' : 'normal', text: gen === 0 ? 'large' : 'normal', home: 'tv', length: 6, quiet: quiet(gen) });
const showFor = topics => (topics.includes('celebrations') ? 'card' : topics.includes('arrivals') ? 'board' : 'matchbox');

function storyFrom(s, people) {
  const topics = topicsOf(`${s.source} ${s.headline}`);
  return { topics: topics.length ? topics : ['funny'], show: showFor(topics), audio: {}, scene: { title: people.find(p => p.id === s.by)?.name ?? '', sub: 'From the family chat' }, ...s };
}

// At least two people to sit with in the living room, three in a joint home or a big family.
function filled(rooms, ids, want) {
  const inRoom = room => ids.filter(id => rooms[id] === room);
  while (inRoom('living').length < want) {
    const from = ['chai', 'kitchen', 'pets'].sort((a, b) => inRoom(b).length - inRoom(a).length)[0];
    const id = inRoom(from).at(-1);
    if (!id) break;
    rooms[id] = 'living';
  }
  return rooms;
}
function roomFor(x, n) {
  if (x.gen === 0) return 'chai';
  if (x.gen === 1) return x.sex === 'f' ? 'kitchen' : 'living';
  return ['living', 'pets', 'kitchen', 'chai'][n % 4];
}

// A family with no recordings and nothing written by hand: everything comes from its people and stories.
function plain(f) {
  const tree = f.tree ?? {}, ages = agesOf(f), at = f.people.map(p => ({ p, sex: tree[p.id]?.sex ?? 'm', gen: ages[p.id] }));
  const members = at.map(x => {
    const kin = wordsFor(tree, f.people, x.p.id);
    // What you call them wins over the usual word.
    if (x.p.id === f.you) for (const p of f.people) if (p.call && p.id !== f.you) kin[p.call.toLowerCase()] = [p.id];
    return { ...x.p, find: [x.p.name.toLowerCase()], kin, prefs: prefs(x.gen) };
  });
  const others = at.map(x => x.p.id).filter(id => id !== f.you);
  const rooms = filled(Object.fromEntries(at.map((x, n) => [x.p.id, roomFor(x, n)])), others, f.home === 'joint' || others.length > 4 ? 3 : 2);
  const stories = (f.stories ?? []).map(s => storyFrom(s, f.people));
  const cooks = at.filter(x => x.gen < 2 && x.sex === 'f' && x.p.id !== f.you).map(x => x.p.id);
  const elders = at.filter(x => x.gen < 2 && x.p.id !== f.you).map(x => x.p.id);
  const used = new Set();
  const sprites = Object.fromEntries(at.map(x => {
    if (!f.custom) return [x.p.id, x.p.look ?? x.p.id]; // `look` borrows someone's drawing
    const like = `${x.sex}${Math.min(3, x.gen)}`, free = [...BORROW[like], ...Object.entries(BORROW).filter(([k]) => k[0] === x.sex && (k[1] === '0') === (x.gen === 0)).flatMap(([, v]) => v)].find(s => !used.has(s));
    used.add(free);
    return [x.p.id, free ?? BORROW[like][0]];
  }));
  return {
    people: members, stories, rooms, sprites,
    doing: Object.fromEntries(members.map(m => [m.id, ROOM_DOING[rooms[m.id]]])),
    relation: related(tree), tree,
    cooks: { any: cooks }, advisers: { any: elders },
    tapes: [], incoming: [], suggestions: {}, letters: [], reactions: [], diyas: [], decor: [],
    chat: stories.map((s, i) => ({ id: `${f.id}-c${i}`, by: s.by, at: `${4 + i}:${15 + i * 7} pm`, story: s.id, text: s.source })),
  };
}

const listed = key => Object.entries(home.people).reduce((all, [id, p]) => { for (const x of p[key]) (all[x] ??= []).push(id); return all; }, {});
const theRaichands = tree => ({
  // Their own words first, then whatever the tree adds.
  people: raichand.people.map(p => ({ ...p, kin: { ...wordsFor(tree, raichand.people, p.id), ...p.kin } })), stories: raichand.stories, tapes: raichand.tapes, chat: raichand.chat,
  incoming: raichand.incoming, suggestions: raichand.suggestions, letters: raichand.letters,
  reactions: reactions.seeded, diyas: home.seedDiyas, decor: home.seedDecor,
  rooms: Object.fromEntries(Object.entries(home.people).map(([id, p]) => [id, p.room])),
  sprites: Object.fromEntries(raichand.people.map(p => [p.id, p.id])),
  doing: Object.fromEntries(Object.entries(home.people).map(([id, p]) => [id, p.doing])),
  relation: related(tree), tree,
  cooks: { ...listed('cook'), any: ['nandini', 'dadi'] }, advisers: { ...listed('advice'), any: ['yash', 'nandini'] },
});

// The most a typed-in family may be, you included.
export const MOST_PEOPLE = 12;
// Everyone's age counts from the eldest here.
// With grandchildren and nobody older, you are the grandparent.
function eldest(people) {
  const ages = [0, ...people.map(p => RELATIONS[p.is].age)], low = Math.min(...ages), high = Math.max(...ages);
  return low === 0 && high >= 1 ? (high >= 2 ? 0 : -1) : -2;
}
const plainName = v => v.normalize('NFKC').trim().toLowerCase();

// One more person in a typed-in family, by the form's own checks: { told } with them at the end, or { why } in plain words.
export function addTo(told, person) {
  const text = v => (typeof v === 'string' ? v.trim().slice(0, 20) : '');
  const name = text(person?.name), is = person?.is, people = told.people;
  if (!name) return { why: 'What’s their name?' };
  if (typeof is !== 'string' || !Object.hasOwn(RELATIONS, is)) return { why: `What is ${name} to you?` };
  if (people.length + 1 >= MOST_PEOPLE) return { why: `This home is full. ${MOST_PEOPLE} people is the most.` };
  if ([told.you.name, ...people.map(p => p.name)].some(n => plainName(n) === plainName(name))) return { why: `There is already a ${name} at home. Use a name that tells them apart.` };
  if (RELATIONS[is].one && people.some(p => p.is === is)) return { why: 'Somebody is that already.' };
  const choices = whose(is, people);
  const id = `p${1 + Math.max(0, ...people.map(p => Number(p.id.slice(1)) || 0))}`;
  const added = { id, name, is, of: choices.some(c => c.id === person.of) ? person.of : choices[0]?.id,
    sex: person.sex === 'f' || person.sex === 'm' ? person.sex : undefined, city: CITIES[person.city] === undefined ? told.city : person.city, call: text(person.call) };
  // Ages keep counting from where they did, so nobody already here grows older or looks different.
  return { told: { ...told, base: told.base ?? eldest(people), people: [...people, added] } };
}

// A family the person typed in: { name, home, city, you: { name, sex, city }, people: [{ id, name, is, of, sex, city, call }] }.
export function customFamily({ fid, name, home: style, city, you, people, base }) {
  city = CITIES[city] === undefined ? 'Delhi' : city; style = ['modern', 'south', 'north', 'joint', 'village', 'chawl', 'hills', 'assam'].includes(style) ? style : 'modern';
  const me = { id: 'own-me', name: you.name.trim().slice(0, 20), role: 'you', city: CITIES[you.city] === undefined ? city : you.city, is: '' };
  const named = people.filter(p => p.name?.trim() && RELATIONS[p.is]);
  const first = base ?? eldest(named), gen = age => Math.max(0, Math.min(3, age - first));
  const tree = treeFrom({ id: me.id, sex: you.sex }, named);
  const rest = named.map(p => ({ id: p.id, name: p.name.trim().slice(0, 20), role: relation(tree, me.id, p.id)?.short ?? 'like family', city: CITIES[p.city] === undefined ? city : p.city, call: p.call?.trim().slice(0, 20) || undefined, gen: gen(RELATIONS[p.is].age), is: '' }));
  // `told` is what was typed, so an invitation can carry it.
  const told = { name, home: style, city, you, people: named.map(({ id, name, is, of, sex, city, call }) => ({ id, name, is, of, sex, city, call })), ...(base !== undefined && { base }) };
  return { id: 'own', fid: fid || Math.random().toString(36).slice(2, 10), told, custom: true, name: name?.trim().slice(0, 40) || 'Our family', home: style, city, you: me.id, tree, people: [{ ...me, gen: gen(0) }, ...rest], stories: [] };
}

// The sample pictures and pranks, timed from now. A typed-in family starts with none.
function sharedBy(id) {
  const timed = ({ minsAgo = 0, ...x }) => ({ ...x, at: Date.now() - minsAgo * 60000 });
  return { pictures: (shared[id]?.pictures ?? []).map(timed), pranks: (shared[id]?.pranks ?? []).map(timed) };
}

const built = new Map();
// `own` is the typed-in family, used when the id is 'own'. One made before families had a tree is left out.
export function familyOf(id, own = null) {
  const entry = id === 'own' && own?.tree ? own : FAMILIES.find(f => f.id === id) ?? FAMILIES[0];
  const cached = built.get(entry);
  if (cached) return cached;
  const body = entry.data === 'raichand' ? theRaichands(entry.tree) : plain(entry);
  const cities = [...new Set([entry.city, ...body.people.map(p => p.city)])];
  const family = {
    id: entry.id, key: entry.fid ? `own-${entry.fid}` : entry.id, name: entry.name, home: entry.home, city: entry.city, you: entry.you, line: entry.line, wink: entry.wink,
    desk: raichand.desk, get clocks() { return cities.map(c => clockFor(c)); },
    elders: Object.entries(entry.tree ? agesOf({ ...entry, people: body.people }) : {}).filter(([, a]) => a < 2).map(([id]) => id),
    // Big sample news its own person has already said yes to.
    yes: entry.yes ?? {},
    memories: entry.data === 'raichand' ? archive.memories : entry.memories ?? [],
    ...body,
    ...sharedBy(entry.id),
    cast: viewer => (entry.cast ?? entry.people.map(p => p.id)).map(member => ({ id: body.sprites[member], member, room: body.rooms[member] ?? 'living', you: member === viewer })),
  };
  built.set(entry, family);
  return family;
}
