// The kitchen's rules, used by the page and by api/cook.js. Pure.
import kitchen from '../data/kitchen.json' with { type: 'json' };
import home from '../data/home.json' with { type: 'json' };

export const CANT = 'I can’t judge that. Please ask someone you trust before anyone eats it.';
// Allergy, illness and food safety are never ours to judge.
const RISKY = /\b(allerg\w*|sick|ill|fever|vomit\w*|diabet\w*|sugar patient|pregnan\w*|medicine|tablets?|baby|infant|choking|poison\w*|spoil\w*|gone (bad|off)|stale|mou?ld\w*|fungus|expired?|raw chicken|raw meat|under ?cooked|left (it |them )?out|safe)\b|\bsmells? (bad|off|funny|sour|strange)\b/i;
export const unsafe = question => RISKY.test(question);
export const twoSentences = text => (text.replace(/[*_#]+/g, '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]*/g) ?? []).slice(0, 2).join('').trim();

// The Raichands' jars have things in them; other families start with empty ones.
export const jarsFor = familyId => (familyId === 'raichand' ? kitchen.jars : kitchen.jars.map(({ id, label }) => ({ id, label })));
export const canLift = (thing, viewer) => thing.to === 'all' || thing.to === viewer || thing.from === viewer || thing.by === viewer;
// Recipes to cook from. Only the Raichands' carry a name; for others they come from our sample book.
export const recipesFor = familyId => Object.entries(home.recipes).map(([id, r]) => ({ id, title: r.title, lines: r.lines, by: familyId === 'raichand' ? r.by : null }));
