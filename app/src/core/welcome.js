// The first twenty seconds, as plain rules: who someone says they are, what has been hard, and where to start them.
import { FAMILIES, familyOf } from './families.js';
import { needsIn } from './needs.js';

const words = text => text.toLowerCase().replace(/['’]s\b/g, '').split(/[^\p{L}]+/u).filter(Boolean);
const has = (text, phrase) => new RegExp(`\\b${phrase}\\b`, 'i').test(text);

// "I'm Meenu, the youngest" or "I am the elder son of the Menons" -> { family, person }, or null.
export function whoAmI(text, current) {
  const said = words(text);
  const named = FAMILIES.find(f => said.some(w => f.name.toLowerCase() === `the ${w}` || f.name.toLowerCase() === `the ${w}s`));
  const order = named ? [named.id] : [current, ...FAMILIES.map(f => f.id).filter(id => id !== current)];
  for (const id of order) {
    const person = familyOf(id).people.find(p => said.includes(p.name.toLowerCase()));
    if (person) return { family: id, person: person.id };
  }
  const family = familyOf(order[0]);
  // Longest first, so "grandson" is not heard as "son".
  const byRole = [...family.people].filter(p => p.role).sort((a, b) => b.role.length - a.role.length).find(p => has(text, p.role));
  if (byRole) return { family: family.id, person: byRole.id };
  return named ? { family: named.id, person: named.you } : null;
}

export const HARD = {
  eating: { say: 'I miss eating together', room: 'kitchen', match: /\b(eat(ing)?|meals?|food|dinner|lunch|khana|cook(ing)?)\b/i },
  time: { say: 'Time zones', room: 'living', match: /\b(time ?zones?|time difference|timings?|always asleep|when to call|different hours)\b/i },
  worry: { say: 'I worry about my parents', room: 'chai', match: /\b(worr(y|ied|ies)|tension|chinta|anxious)\b/i },
  see: { say: 'Hard to see or hear', room: 'living', match: null },
  alone: { say: 'I feel alone here', room: 'living', match: /\b(alone|lonely|loneliness|akel[ai]|home ?sick|miss (home|everyone|them|my family))\b/i },
};
// Everything in the words that we know how to help with. Eating wins over "miss everyone" said in the same breath.
export function hardIn(text) {
  const found = Object.keys(HARD).filter(k => (k === 'see' ? needsIn(text).length > 0 : HARD[k].match.test(text)));
  return found.includes('eating') ? found.filter(k => k !== 'alone') : found;
}
export const roomFor = hard => HARD[hard?.[0]]?.room ?? 'living';

export const COLOUR_NAMES = ['blue', 'maroon', 'green', 'mustard'];
export const colourIn = text => COLOUR_NAMES.find(c => has(text, c)) ?? (has(text, 'yellow') ? 'mustard' : has(text, 'red') ? 'maroon' : null);
