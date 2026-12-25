// The family that was chosen, in one shape whatever it came from: the Raichands with their recordings,
// one of the other made-up families, or a family the person typed in. Pure.
import list from '../data/families.json' with { type: 'json' };
import raichand from '../data/raichand.json' with { type: 'json' };
import home from '../data/home.json' with { type: 'json' };
import reactions from '../data/reactions.json' with { type: 'json' };
import { TOPICS, topicsOf } from './topics.js';

export const FAMILIES = list.families;
export const CITIES = { Delhi: 330, Mumbai: 330, Jaipur: 330, Bengaluru: 330, Kochi: 330, Dubai: 240, London: 0, Toronto: -300 };
export const ROLES = ['grandmother', 'grandfather', 'mother', 'father', 'daughter', 'son', 'granddaughter', 'grandson'];
// The demo runs on one fixed evening: 7:40 pm in India.
const NOON_UTC = 14 * 60 + 10;
export const clockFor = city => {
  const offset = CITIES[city] ?? 330, m = ((NOON_UTC + offset) % 1440 + 1440) % 1440;
  return { city, offset, time: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` };
};

const ROOM_DOING = { living: 'In the living room', chai: 'On the chai balcony', kitchen: 'In the kitchen', archive: 'Looking at old memories', pets: 'Out in the courtyard' };
const KIN = {
  mother: ['maa', 'ma', 'mom', 'mum', 'mummy', 'amma'], father: ['dad', 'papa', 'appa', 'achan'],
  grandmother: ['dadi', 'nani', 'ammamma'], grandfather: ['dada', 'nana'],
  son: ['son', 'beta'], daughter: ['daughter', 'beti'], brother: ['bhai', 'bhaiya'], sister: ['didi', 'di'],
  wife: ['wife'], husband: ['husband'], 'daughter-in-law': ['bahu'], "brother's wife": ['bhabhi'],
  grandson: ['pota'], granddaughter: ['poti'],
};
// Sprites a typed-in family borrows, by role, until they have their own.
const BORROW = { grandmother: ['dadi'], grandfather: ['yash'], mother: ['nandini', 'anjali'], father: ['yash', 'rahul'], daughter: ['poo', 'anjali'], son: ['rahul', 'rohan'], granddaughter: ['poo', 'anjali'], grandson: ['krish', 'rohan'] };

// Where each person stands in the family, from the few words we have. Only what is certain is kept.
function places(people) {
  const parents = people.some(p => /^(father|mother)$/.test(p.role));
  const at = people.map(p => {
    const role = p.role;
    const married = role.match(/^(.+?)['’]s (wife|husband)$/i);
    if (married) return { p, partner: married[1], sex: married[2] === 'wife' ? 'f' : 'm' };
    const sex = /mother|daughter/.test(role) ? 'f' : 'm';
    if (/^grand(mother|father)$/.test(role)) return { p, sex, gen: 0 };
    if (/^(mother|father)$/.test(role)) return { p, sex, gen: 1 };
    if (/^grand(son|daughter)$/.test(role)) return { p, sex, gen: 2, child: true };
    return { p, sex, gen: parents ? 2 : 1, child: true };
  });
  for (const x of at.filter(x => x.partner)) {
    const of = at.find(y => y.p.name === x.partner);
    x.gen = of?.gen; x.spouse = of?.p.id; x.inlaw = true;
    if (of) of.spouse = x.p.id;
  }
  const mum = at.filter(x => x.p.role === 'mother'), dad = at.filter(x => x.p.role === 'father');
  if (mum.length === 1 && dad.length === 1) { mum[0].spouse = dad[0].p.id; dad[0].spouse = mum[0].p.id; }
  const top = at.filter(x => x.gen === 0);
  if (top.length === 2 && top[0].sex !== top[1].sex) { top[0].spouse = top[1].p.id; top[1].spouse = top[0].p.id; }
  return at;
}

// What `b` is to `a`, in one word, or null when we would be guessing.
function relate(a, b) {
  const f = b.sex === 'f', word = (female, male) => (f ? female : male);
  if (a.spouse === b.p.id) return word('wife', 'husband');
  if (a.gen === 2 && b.gen === 0) return word('grandmother', 'grandfather');
  if (a.gen === 0 && b.gen === 2) return word('granddaughter', 'grandson');
  // Parents and children: the parent's generation must be the one the child's role was told against.
  const grown = (parent, child) => child.gen === parent.gen + 1 && (parent.gen === 1 ? child.gen === 2 : /^grand/.test(parent.p.role) && child.gen === 1);
  if (grown(a, b)) return b.inlaw ? word('daughter-in-law', 'son-in-law') : b.child ? word('daughter', 'son') : null;
  if (grown(b, a)) return a.inlaw ? word('mother-in-law', 'father-in-law') : a.child ? word('mother', 'father') : null;
  if (a.gen !== b.gen || a.gen === 0) return null;
  if (a.child && b.child && a.gen === b.gen) return a.p.role.startsWith('grand') ? null : word('sister', 'brother');
  if (a.child && b.inlaw && b.spouse) return word("brother's wife", "sister's husband");
  return null;
}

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
  if (x.p.role === 'mother') return 'kitchen';
  if (x.p.role === 'father') return 'living';
  return ['living', 'pets', 'kitchen', 'chai'][n % 4];
}

// A family with no recordings and nothing written by hand: everything comes from its people and stories.
function plain(f) {
  const at = places(f.people);
  const members = at.map(x => {
    const kin = {};
    for (const y of at) {
      if (y === x) continue;
      for (const word of KIN[relate(x, y)] ?? []) (kin[word] ??= []).push(y.p.id);
    }
    return { ...x.p, find: [x.p.name.toLowerCase()], kin, prefs: prefs(x.gen) };
  });
  const others = at.map(x => x.p.id).filter(id => id !== f.you);
  const rooms = filled(Object.fromEntries(at.map((x, n) => [x.p.id, roomFor(x, n)])), others, f.home === 'joint' || others.length > 4 ? 3 : 2);
  const stories = (f.stories ?? []).map(s => storyFrom(s, f.people));
  const cooks = at.filter(x => x.gen < 2 && x.sex === 'f' && x.p.id !== f.you).map(x => x.p.id);
  const elders = at.filter(x => x.gen < 2 && x.p.id !== f.you).map(x => x.p.id);
  const used = new Set();
  const sprites = Object.fromEntries(at.map(x => {
    if (!f.custom) return [x.p.id, x.p.id];
    const free = [...(BORROW[x.p.role] ?? []), 'rahul', 'anjali', 'rohan', 'poo', 'krish', 'yash', 'nandini', 'dadi'].find(s => !used.has(s));
    used.add(free);
    return [x.p.id, free ?? 'rahul'];
  }));
  return {
    people: members, stories, rooms, sprites,
    doing: Object.fromEntries(members.map(m => [m.id, ROOM_DOING[rooms[m.id]]])),
    relation: (viewer, id) => {
      const a = at.find(x => x.p.id === viewer), b = at.find(x => x.p.id === id);
      const word = a && b && a !== b ? relate(a, b) : null;
      return word ? `your ${word}` : null;
    },
    cooks: { any: cooks }, advisers: { any: elders },
    tapes: [], incoming: [], suggestions: {}, letters: [], reactions: [], diyas: [], decor: [],
    chat: stories.map((s, i) => ({ id: `${f.id}-c${i}`, by: s.by, at: `${4 + i}:${15 + i * 7} pm`, story: s.id, text: s.source })),
  };
}

const listed = key => Object.entries(home.people).reduce((all, [id, p]) => { for (const x of p[key]) (all[x] ??= []).push(id); return all; }, {});
const theRaichands = () => ({
  people: raichand.people, stories: raichand.stories, tapes: raichand.tapes, chat: raichand.chat,
  incoming: raichand.incoming, suggestions: raichand.suggestions, letters: raichand.letters,
  reactions: reactions.seeded, diyas: home.seedDiyas, decor: home.seedDecor,
  rooms: Object.fromEntries(Object.entries(home.people).map(([id, p]) => [id, p.room])),
  sprites: Object.fromEntries(raichand.people.map(p => [p.id, p.id])),
  doing: Object.fromEntries(Object.entries(home.people).map(([id, p]) => [id, p.doing])),
  relation: (viewer, id) => home.relation[viewer]?.[id] ?? null,
  cooks: { ...listed('cook'), any: ['nandini', 'dadi'] }, advisers: { ...listed('advice'), any: ['yash', 'nandini'] },
});

// A family the person typed in: { name, home, city, people: [{ name, role, city }], you: index }.
export function customFamily({ name, home: style, city, people, you = 0 }) {
  const named = people.filter(p => p.name?.trim()).map((p, i) => ({ id: `own-${i}`, name: p.name.trim().slice(0, 20), role: ROLES.includes(p.role) ? p.role : 'daughter', city: CITIES[p.city] === undefined ? city : p.city, is: '' }));
  return { id: 'own', custom: true, name: name?.trim().slice(0, 40) || 'Our family', home: style, city, you: named[you]?.id ?? named[0]?.id, people: named, stories: [] };
}

const built = new Map();
// `own` is the typed-in family, used when the id is 'own'.
export function familyOf(id, own = null) {
  const entry = id === 'own' && own?.people?.length ? own : FAMILIES.find(f => f.id === id) ?? FAMILIES[0];
  const cached = built.get(entry);
  if (cached) return cached;
  const body = entry.data === 'raichand' ? theRaichands() : plain(entry);
  const cities = [...new Set([entry.city, ...body.people.map(p => p.city)])];
  const family = {
    id: entry.id, name: entry.name, home: entry.home, city: entry.city, you: entry.you, line: entry.line, wink: entry.wink,
    desk: raichand.desk, clocks: cities.map(clockFor),
    ...body,
    cast: viewer => (entry.cast ?? entry.people.map(p => p.id)).map(member => ({ id: body.sprites[member], member, room: body.rooms[member] ?? 'living', you: member === viewer })),
  };
  built.set(entry, family);
  return family;
}
