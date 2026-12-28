// Who everyone is to everyone else. A family is a small tree: { id: { sex, parents: [ids], spouse } }.
// People who are not in the app can still be in the tree (ids starting with ~), so "your father's sister"
// is right even when your father never joined. Pure.

const pick = (sex, f, m) => (sex === 'f' ? f : m);
const both = (a, b) => (a && b ? [...new Set([...a, ...b])] : a ?? b ?? []);

export function siblingsOf(tree, id) {
  const mine = tree[id]?.parents ?? [];
  return Object.keys(tree).filter(x => x !== id && (tree[x].parents ?? []).some(p => mine.includes(p)));
}
const childrenOf = (tree, id) => Object.keys(tree).filter(x => (tree[x].parents ?? []).includes(id));
const spouseOf = (tree, id) => tree[id]?.spouse ?? Object.keys(tree).find(x => tree[x].spouse === id);

// One step from a person: [who, what they are]. P parent, S sibling, C child, W husband or wife.
const steps = (tree, id) => [
  ...(tree[id]?.parents ?? []).map(x => [x, 'P']), ...siblingsOf(tree, id).map(x => [x, 'S']),
  ...childrenOf(tree, id).map(x => [x, 'C']), ...[spouseOf(tree, id)].filter(Boolean).map(x => [x, 'W']),
];

// The shortest way from one person to another: [{ id, step }], or null when nothing joins them.
export function pathBetween(tree, a, b) {
  if (!tree[a] || !tree[b] || a === b) return null;
  const from = new Map([[a, null]]), queue = [a];
  while (queue.length) {
    const at = queue.shift();
    if (at === b) break;
    for (const [next, step] of steps(tree, at)) if (tree[next] && !from.has(next)) { from.set(next, { at, step }); queue.push(next); }
  }
  if (!from.has(b)) return null;
  const path = [];
  for (let id = b; id !== a; id = from.get(id).at) path.unshift({ id, step: from.get(id).step });
  return path;
}

const ONE = { P: ['mother', 'father'], S: ['sister', 'brother'], C: ['daughter', 'son'], W: ['wife', 'husband'] };
// Ways with a word of their own. Anything else is said one step at a time.
const WORD = {
  P: ONE.P, S: ONE.S, C: ONE.C, W: ONE.W, PP: ['grandmother', 'grandfather'], CC: ['granddaughter', 'grandson'],
  PPP: ['great-grandmother', 'great-grandfather'], CCC: ['great-granddaughter', 'great-grandson'],
  WP: ['mother-in-law', 'father-in-law'], CW: ['daughter-in-law', 'son-in-law'], CCW: ['granddaughter-in-law', 'grandson-in-law'],
  PSC: ['cousin', 'cousin'],
};
// What people call each other at home, by the way that joins them and whether it runs through a man or a woman.
const CALL = {
  'P:f': ['maa', 'ma', 'mom', 'mum', 'mummy', 'amma', 'aai', 'mother'], 'P:m': ['dad', 'papa', 'appa', 'achan', 'nanna', 'baba', 'father'],
  'S:f': ['didi', 'di', 'behen', 'sister'], 'S:m': ['bhai', 'bhaiya', 'brother'], 'C:f': ['beti', 'daughter'], 'C:m': ['beta', 'son'], 'W:f': ['wife'], 'W:m': ['husband'],
  'PmP:f': ['dadi', 'dadiji', 'nanamma', 'achamma', 'jejema', 'paati', 'ajji', 'aaji', 'thakuma', 'grandma'], 'PmP:m': ['dada', 'dadu', 'dadaji', 'thathayya', 'tatayya', 'thatha', 'ajja', 'ajoba', 'grandpa'], 'PfP:f': ['nani', 'ammamma', 'paati', 'ajji', 'aaji', 'dida', 'grandma'], 'PfP:m': ['nana', 'thathayya', 'tatayya', 'thatha', 'ajja', 'ajoba', 'grandpa'],
  'CC:f': ['poti', 'granddaughter'], 'CC:m': ['pota', 'grandson'], 'CW:f': ['bahu'], 'CW:m': ['damaad'],
  'PmS:m': ['chacha', 'chachu', 'tau', 'kaka', 'uncle'], 'PmS:f': ['bua', 'attayya', 'athai', 'aunty'], 'PfS:m': ['mama', 'mavayya', 'mamayya', 'uncle'], 'PfS:f': ['masi', 'mausi', 'aunty'],
  'PmSW:f': ['chachi', 'tai', 'kaki', 'aunty'], 'PmSW:m': ['fufa', 'uncle'], 'PfSW:f': ['mami', 'aunty'], 'PfSW:m': ['mausa', 'uncle'],
  'SW:f': ['bhabhi'], 'SW:m': ['jiju'], 'WS:f': ['nanad', 'saali'], 'WS:m': ['devar', 'jeth', 'saala'], 'WP:f': ['maa', 'mummy', 'saas'], 'WP:m': ['papa', 'sasur'],
  'PSC:f': ['cousin', 'didi'], 'PSC:m': ['cousin', 'bhai', 'bhaiya'],
};

// What `b` is to `a`: { line: "your father's sister", short: 'aunt', words: ['bua', ...] }, or null when nobody has told us.
export function relation(tree, a, b) {
  const path = pathBetween(tree, a, b);
  if (!path) return null;
  const sex = id => tree[id].sex, last = path.at(-1).id, way = path.map(p => p.step).join('');
  const word = WORD[way] && pick(sex(last), ...WORD[way]);
  const said = path.map(p => pick(sex(p.id), ...ONE[p.step]));
  const long = `your ${said.join('’s ')}`;
  const line = word ? `your ${word}` : long;
  const short = word ?? (way === 'PS' || way === 'PSW' ? pick(sex(last), 'aunt', 'uncle') : way === 'SC' ? pick(sex(last), 'niece', 'nephew') : ['SW', 'WS', 'WSW'].includes(way) ? pick(sex(last), 'sister-in-law', 'brother-in-law') : said.join('’s '));
  const side = sex(path[0].id), words = both(CALL[`${way}:${sex(last)}`], CALL[`${way[0]}${side}${way.slice(1)}:${sex(last)}`]);
  // Which side a grandparent or a cousin is on is worth saying too.
  // The longest start of the way that has a word of its own, then the rest: "your granddaughter-in-law’s sister".
  let named = long;
  if (!word) for (let n = path.length - 1; n > 1; n--) { const w = WORD[way.slice(0, n)]; if (w) { named = `your ${[pick(sex(path[n - 1].id), ...w), ...said.slice(n)].join('’s ')}`; break; } }
  // A grandparent's side is worth saying; a grandchild is just a grandchild.
  const detail = word && way !== 'PSC' && path.length === 2 && way !== 'CW' && way !== 'WP' && way !== 'CC' ? long : way === 'PSC' ? `your ${pick(side, 'mother', 'father')}’s ${pick(sex(path[1].id), 'sister', 'brother')}’s ${pick(sex(last), 'daughter', 'son')}` : word ? line : named;
  return { line, short, detail, words };
}

// For a typed-in family: what each person is to you, and which people the answer may hang on.
// `of` lists the relations that could be "whose"; `else` is an unseen person of that kind.
export const RELATIONS = {
  mother: { label: 'Mother', sex: 'f', group: 'Parents', age: -1, one: true }, father: { label: 'Father', sex: 'm', group: 'Parents', age: -1, one: true },
  wife: { label: 'Wife', sex: 'f', group: 'You two', age: 0, one: true }, husband: { label: 'Husband', sex: 'm', group: 'You two', age: 0, one: true },
  sister: { label: 'Sister', sex: 'f', group: 'Brothers and sisters', age: 0 }, brother: { label: 'Brother', sex: 'm', group: 'Brothers and sisters', age: 0 },
  daughter: { label: 'Daughter', sex: 'f', group: 'Children', age: 1 }, son: { label: 'Son', sex: 'm', group: 'Children', age: 1 },
  dadi: { label: 'Father’s mother (Dadi)', sex: 'f', group: 'Grandparents', age: -2, one: true }, dada: { label: 'Father’s father (Dada)', sex: 'm', group: 'Grandparents', age: -2, one: true },
  nani: { label: 'Mother’s mother (Nani)', sex: 'f', group: 'Grandparents', age: -2, one: true }, nana: { label: 'Mother’s father (Nana)', sex: 'm', group: 'Grandparents', age: -2, one: true },
  chacha: { label: 'Father’s brother (Chacha, Tau)', sex: 'm', group: 'Father’s side', age: -1 }, bua: { label: 'Father’s sister (Bua)', sex: 'f', group: 'Father’s side', age: -1 },
  chachi: { label: 'Father’s brother’s wife (Chachi, Tai)', sex: 'f', group: 'Father’s side', age: -1, marries: ['chacha'] }, fufa: { label: 'Father’s sister’s husband (Fufa)', sex: 'm', group: 'Father’s side', age: -1, marries: ['bua'] },
  mama: { label: 'Mother’s brother (Mama)', sex: 'm', group: 'Mother’s side', age: -1 }, masi: { label: 'Mother’s sister (Masi)', sex: 'f', group: 'Mother’s side', age: -1 },
  mami: { label: 'Mother’s brother’s wife (Mami)', sex: 'f', group: 'Mother’s side', age: -1, marries: ['mama'] }, mausa: { label: 'Mother’s sister’s husband (Mausa)', sex: 'm', group: 'Mother’s side', age: -1, marries: ['masi'] },
  bhabhi: { label: 'Brother’s wife (Bhabhi)', sex: 'f', group: 'By marriage', age: 0, marries: ['brother'] }, jiju: { label: 'Sister’s husband (Jiju)', sex: 'm', group: 'By marriage', age: 0, marries: ['sister'] },
  bahu: { label: 'Son’s wife (Bahu)', sex: 'f', group: 'By marriage', age: 1, marries: ['son'] }, damaad: { label: 'Daughter’s husband (Damaad)', sex: 'm', group: 'By marriage', age: 1, marries: ['daughter'] },
  saas: { label: 'Mother-in-law', sex: 'f', group: 'By marriage', age: -1, one: true }, sasur: { label: 'Father-in-law', sex: 'm', group: 'By marriage', age: -1, one: true },
  spousesister: { label: 'Husband or wife’s sister', sex: 'f', group: 'By marriage', age: 0 }, spousebrother: { label: 'Husband or wife’s brother', sex: 'm', group: 'By marriage', age: 0 },
  cousinf: { label: 'Cousin (she)', sex: 'f', group: 'Cousins, nieces, nephews', age: 0, childOf: ['chacha', 'bua', 'mama', 'masi'] }, cousinm: { label: 'Cousin (he)', sex: 'm', group: 'Cousins, nieces, nephews', age: 0, childOf: ['chacha', 'bua', 'mama', 'masi'] },
  niece: { label: 'Niece', sex: 'f', group: 'Cousins, nieces, nephews', age: 1, childOf: ['brother', 'sister'] }, nephew: { label: 'Nephew', sex: 'm', group: 'Cousins, nieces, nephews', age: 1, childOf: ['brother', 'sister'] },
  granddaughter: { label: 'Granddaughter', sex: 'f', group: 'Children', age: 2, childOf: ['son', 'daughter'] }, grandson: { label: 'Grandson', sex: 'm', group: 'Children', age: 2, childOf: ['son', 'daughter'] },
  friend: { label: 'Like family', sex: null, group: 'Like family', age: 0 },
};
const ELSE = { chacha: 'Another of my father’s brothers', bua: 'Another of my father’s sisters', mama: 'Another of my mother’s brothers', masi: 'Another of my mother’s sisters', brother: 'A brother who isn’t here', sister: 'A sister who isn’t here', son: 'A son who isn’t here', daughter: 'A daughter who isn’t here' };

// Who a relation could hang on: the ones already added, then someone who isn't in the app.
export function whose(is, people) {
  const kinds = RELATIONS[is]?.marries ?? RELATIONS[is]?.childOf;
  if (!kinds) return [];
  return [...people.filter(p => kinds.includes(p.is) && p.name?.trim()).map(p => ({ id: p.id, label: p.name })), ...kinds.map(k => ({ id: `~${k}`, label: ELSE[k] }))];
}

// people: [{ id, is, of?, sex? }] as told by `you` ({ id, sex }). Returns the tree.
export function treeFrom(you, people) {
  const tree = {}, slot = {};
  for (const p of people) if (RELATIONS[p.is]?.one) slot[p.is] ??= p.id;
  const add = (id, sex, more = {}) => { tree[id] = { sex, parents: [], ...tree[id], ...more, sex }; return id; };
  const S = (is, sex) => slot[is] ?? add(`~${is}`, sex);
  const mother = S('mother', 'f'), father = S('father', 'm'), other = you.sex === 'f' ? 'husband' : 'wife';
  // Same-sex couples keep the word they chose.
  const mate = slot.wife ?? slot.husband ?? null;
  const partner = () => mate ?? add(`~${other}`, you.sex === 'f' ? 'm' : 'f', { spouse: you.id });
  const grand = side => (side === 'm' ? [S('dadi', 'f'), S('dada', 'm')] : [S('nani', 'f'), S('nana', 'm')]);
  add(mother, 'f', { spouse: father, parents: grand('f') }); add(father, 'm', { spouse: mother, parents: grand('m') });
  add(grand('m')[0], 'f', { spouse: grand('m')[1] }); add(grand('m')[1], 'm', { spouse: grand('m')[0] });
  add(grand('f')[0], 'f', { spouse: grand('f')[1] }); add(grand('f')[1], 'm', { spouse: grand('f')[0] });
  add(you.id, you.sex, { parents: [mother, father] });
  if (mate) { add(mate, slot.wife ? 'f' : 'm', { spouse: you.id }); tree[you.id].spouse = mate; }
  const inlaws = () => { const w = partner(); tree[you.id].spouse = w; const ps = [S('saas', 'f'), S('sasur', 'm')]; add(ps[0], 'f', { spouse: ps[1] }); add(ps[1], 'm', { spouse: ps[0] }); tree[w].parents = ps; return ps; };
  const blood = { sister: () => [mother, father], brother: () => [mother, father], chacha: () => grand('m'), bua: () => grand('m'), mama: () => grand('f'), masi: () => grand('f'), son: () => { const w = partner(); tree[you.id].spouse = w; return [you.id, w]; }, spousesister: inlaws, spousebrother: inlaws };
  blood.daughter = blood.son;
  const place = (id, is) => { if (blood[is]) add(id, RELATIONS[is].sex, { parents: blood[is]() }); return id; };
  for (const p of people) if (blood[p.is]) place(p.id, p.is);
  if (people.some(p => p.is === 'saas' || p.is === 'sasur')) inlaws();
  for (const p of people) {
    const r = RELATIONS[p.is];
    if (!r) continue;
    const kinds = r.marries ?? r.childOf;
    if (kinds) {
      const of = p.of && (tree[p.of] || p.of.startsWith('~')) ? p.of : `~${kinds[0]}`;
      // Each unseen relative is their own person, so two cousins are only brother and sister if they share a named parent.
      const root = tree[of] ? of : place(`${of}:${p.id}`, of.slice(1));
      if (r.marries) { add(p.id, r.sex, { spouse: root }); tree[root].spouse = p.id; } else add(p.id, r.sex, { parents: [root] });
    } else if (!tree[p.id]) add(p.id, p.sex ?? 'm');
  }
  return tree;
}
