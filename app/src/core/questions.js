// One good question for someone at home. Families who know each other's old stories are closer for it, and most of us
// have never asked. A new one each day; "Another one" moves on. Pure.
import questions from '../data/questions.json' with { type: 'json' };

const ELDER = /grand|mother-in-law|father-in-law/, PARENT = /^(mother|father)$/;
export const setFor = short => (ELDER.test(short ?? '') ? 'elder' : PARENT.test(short ?? '') ? 'parent' : 'close');
export function questionFor({ short, person, day, skip = 0 }) {
  const list = questions[setFor(short)], start = [...person].reduce((n, c) => n + c.charCodeAt(0), 0);
  return list[(start + day + skip) % list.length];
}
// The language each sample family speaks at home, for a line to say to them.
const SPEAKS = { raichand: 'hi', saraf: 'gu', menon: 'ml', agarwal: 'hi', sandhu: 'pa' };
export const speaksAt = (family, prefs) => (prefs?.tongue && prefs.tongue !== 'en' ? prefs.tongue : SPEAKS[family] ?? 'hi');
