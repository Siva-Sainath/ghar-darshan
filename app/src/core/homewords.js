// What you would call this person at home, in the language you are listening in. In Telugu your mother's mother is
// Ammamma and your father's mother is Nanamma; in Tamil both are Paati. So one message is told to a son as "Amma"
// and to a grandson as "Nanamma". Words that depend on who is older (chacha or tau, pinni or peddamma) are left
// out: we don't know, so we say the name.
import { pathBetween } from './kin.js';

const KINDS = {
  M: 'mother', F: 'father', MM: 'grandmother', MF: 'grandfather', FM: 'grandmother', FF: 'grandfather', MB: 'uncle', MZ: 'aunt', FZ: 'aunt',
};
const WORDS = {
  hi: { M: 'माँ', F: 'पापा', MM: 'नानी', MF: 'नाना', FM: 'दादी', FF: 'दादा', MB: 'मामा', MZ: 'मौसी', FZ: 'बुआ' },
  te: { M: 'అమ్మ', F: 'నాన్న', MM: 'అమ్మమ్మ', MF: 'తాతయ్య', FM: 'నానమ్మ', FF: 'తాతయ్య', MB: 'మామయ్య', FZ: 'అత్తయ్య' },
  ta: { M: 'அம்மா', F: 'அப்பா', MM: 'பாட்டி', MF: 'தாத்தா', FM: 'பாட்டி', FF: 'தாத்தா', MB: 'மாமா', FZ: 'அத்தை' },
  ml: { M: 'അമ്മ', F: 'അച്ഛൻ', MM: 'അമ്മമ്മ', MF: 'മുത്തച്ഛൻ', FM: 'അച്ഛമ്മ', FF: 'അച്ഛച്ഛൻ', MB: 'അമ്മാവൻ' },
  kn: { M: 'ಅಮ್ಮ', F: 'ಅಪ್ಪ', MM: 'ಅಜ್ಜಿ', MF: 'ಅಜ್ಜ', FM: 'ಅಜ್ಜಿ', FF: 'ಅಜ್ಜ', MB: 'ಮಾಮ', FZ: 'ಅತ್ತೆ' },
  mr: { M: 'आई', F: 'बाबा', MM: 'आजी', MF: 'आजोबा', FM: 'आजी', FF: 'आजोबा', MB: 'मामा', MZ: 'मावशी', FZ: 'आत्या' },
  gu: { M: 'મમ્મી', F: 'પપ્પા', MM: 'નાની', MF: 'નાના', FM: 'દાદી', FF: 'દાદા', MB: 'મામા', MZ: 'માસી', FZ: 'ફોઈ' },
  pa: { M: 'ਮੰਮੀ', F: 'ਪਾਪਾ', MM: 'ਨਾਨੀ', MF: 'ਨਾਨਾ', FM: 'ਦਾਦੀ', FF: 'ਦਾਦਾ', MB: 'ਮਾਮਾ', MZ: 'ਮਾਸੀ', FZ: 'ਭੂਆ' },
  bn: { M: 'মা', F: 'বাবা', MM: 'দিদা', MF: 'দাদু', FM: 'ঠাকুমা', FF: 'ঠাকুরদা', MB: 'মামা', MZ: 'মাসি', FZ: 'পিসি' },
  od: { M: 'ମା', F: 'ବାପା', MM: 'ଆଈ', MF: 'ଅଜା', FM: 'ଜେଜେମା', FF: 'ଜେଜେବାପା', MB: 'ମାମୁ', MZ: 'ମାଉସୀ', FZ: 'ପିଉସୀ' },
};
// A name that is itself a family word says the side, even when nobody has filled in the tree.
const NAMED = {
  nani: 'MM', ammamma: 'MM', nana: 'MF', dadi: 'FM', nanamma: 'FM', achamma: 'FM', dada: 'FF',
  amma: 'M', maa: 'M', mummy: 'M', aai: 'M', papa: 'F', appa: 'F', achan: 'F', nanna: 'F', mama: 'MB', masi: 'MZ', mausi: 'MZ', bua: 'FZ',
};

function kindOf(tree, viewer, id) {
  const path = pathBetween(tree, viewer, id);
  if (!path) return null;
  const way = path.map(p => p.step).join(''), sexes = path.map(p => (tree[p.id].sex === 'f' ? 'M' : 'F'));
  if (way === 'P') return sexes[0];
  if (way === 'PP') return sexes.join('');
  if (way === 'PS') return { MF: 'MB', MM: 'MZ', FM: 'FZ' }[sexes.join('')] ?? null;
  return null;
}

// Everyone named in a story who has a home word: [{ name: 'Dadi', word: 'నానమ్మ', as: 'grandmother' }].
export function callsFor({ tree, viewer, people, text, to }) {
  const words = WORDS[to];
  if (!words) return [];
  const said = text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  return people.filter(p => p.id !== viewer && said.includes(p.name.toLowerCase())).flatMap(p => {
    const known = Boolean(tree?.[viewer] && tree[p.id] && pathBetween(tree, viewer, p.id));
    const kind = known ? kindOf(tree, viewer, p.id) : NAMED[p.name.toLowerCase()];
    return kind && words[kind] ? [{ name: p.name, word: words[kind], as: KINDS[kind] }] : [];
  });
}
