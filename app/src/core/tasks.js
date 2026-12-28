// One breath, several jobs: "play a prank on Rohan, show me the train memory and then call him". Pure.
// Also which prank, and which old day, the words are asking for.
import { peopleIn } from './feed.js';
import { PRANKS } from './share.js';

export const MOST_TASKS = 4;
// What can open a new job after "and" or a comma. "Pictures of mum and dad" stays one.
const DO = '(?:please |also )?(?:call|ring|phone|show|open|go|take|play|prank|put|tell|send|read|turn|find|see|watch|make|start|change|switch|mute|speak|do|throw|give|what|who|how|let)';
const BREAK = new RegExp(`\\s*(?:[,.;?!]?\\s*\\b(?:and then|then|after that|and also)\\b,?|(?:\\s*[.;?!]\\s+|\\s*,\\s*(?:and\\s+)?|\\s+and\\s+)(?=${DO}\\b))\\s*`, 'i');
// A message keeps all its words: "tell mum I reached and will call later" is one message, not a job to ring her.
const MESSAGE = /^(?:please )?(?:tell|message|let) (?!me\b)(?:my )?\S+ (?:know )?(?:that )?(?:i|we)\b/i;

export function tasksIn(words, members = [], viewer) {
  const whole = String(words).trim();
  if (MESSAGE.test(whole)) return [whole];
  const parts = [];
  for (const part of whole.split(BREAK)) {
    if (!part?.trim()) continue;
    // Once somebody starts a message, the rest is what the message says.
    if (parts.length && MESSAGE.test(parts.at(-1))) parts[parts.length - 1] += ` and ${part.trim()}`;
    // "I want to hear my grandmother, ring her" is one job: the first half only says why.
    else if (parts.length && /^(i|i'm|we|it'?s)\b/i.test(parts.at(-1)) && /^(?:please )?\w+ (?:him|her|them)\b/i.test(part.trim())) parts[parts.length - 1] += `, ${part.trim()}`;
    else parts.push(part.trim().replace(/[,.;]+$/, ''));
  }
  // "…and call him": whoever was last named.
  let last = null;
  return parts.slice(0, MOST_TASKS).map(part => {
    const named = peopleIn(part, members, viewer).find(id => id !== viewer);
    if (named) { last = members.find(m => m.id === named)?.name ?? last; return part; }
    return last ? part.replace(/\b(him|her|them)\b/i, last) : part;
  });
}

const PRANK_WORDS = {
  own: /\b(make|build) (my|your|our) own\b/, jump: /\b(jump ?scare|look (very )?closely)\b/, bounce: /\bbounc\w*\b/, spider: /\b(spider|makdi)\b/,
  lizard: /\b(lizard|chipkali)\b/, names: /\b(name ?tags?|swap (the )?names?)\b/, upside: /\b(upside|turn the room|room over)\b/, boxes: /\b(box(es)? in|gift box|box prank)\b/,
  station: /\b(railway|trains?|station|announcement|loudspeaker)\b/, calls: /\bmissed calls?\b/, breaking: /\bbreaking news\b/, motis: /\b(too many|nine|lots of|hundred) (motis?|brunos?|dogs?)\b/,
  powercut: /\b(power ?cut|light (gayi|goes|out|off)|lights? (out|off))\b/, monkey: /\b(monkey|bandar)\b/,
  slippers: /\b(slipper flood|flood (of|with) (chappals|slippers)|(lots|hundreds|every|all) (of )?(the )?(chappals|slippers))\b/, chappal: /\b(chappal|slipper|sandal)\b/, rishta: /\b(rishta|proposal|aunty)\b/,
  holi: /\b(holi|colou?rs?|gulal|rang)\b/, cow: /\b(cow|gaay|gai)\b/, jump2: /\b(ghost|bhoot|scare)\b/,
};
export const prankIn = words => { const k = Object.keys(PRANK_WORDS).find(id => PRANK_WORDS[id].test(String(words).toLowerCase())); return k === 'jump2' ? 'jump' : k ?? null; };

// A prank described in someone's own words, matched to the one it sounds most like by what each one does.
// Nothing close enough means they want to make their own. Pure, and it spends nothing.
const SMALL = new Set(['the', 'a', 'an', 'and', 'on', 'in', 'of', 'to', 'it', 'is', 'for', 'with', 'their', 'them', 'his', 'her', 'make', 'play', 'prank', 'trick', 'want', 'one', 'that', 'can', 'you', 'some', 'something', 'only', 'very', 'then', 'all', 'everyone']);
// Where it happens and how it moves fit any prank: "a train arrives in the kitchen" is no lizard for the kitchen's sake.
const ANYWHERE = new Set(['room', 'living', 'kitchen', 'courtyard', 'bedroom', 'home', 'house', 'floor', 'wall', 'glass', 'run', 'come', 'walk', 'crawl', 'stand', 'middle', 'around', 'through', 'across', 'over', 'from', 'into', 'off', 'last', 'every', 'big', 'touch', 'get']);
const wordsOf = text => String(text).toLowerCase().match(/[a-z]+/g)?.filter(w => w.length > 2 && !SMALL.has(w) && !ANYWHERE.has(w)).map(w => w.replace(/(es|s)$/, '')).filter(w => !ANYWHERE.has(w)) ?? [];
export function prankFor(words) {
  const named = prankIn(words);
  if (named) return named;
  const said = new Set(wordsOf(words));
  if (!said.size) return null;
  const best = Object.entries(PRANKS).filter(([id]) => id !== 'own').map(([id, p]) => [wordsOf(`${p.name} ${p.does}`).filter(w => said.has(w)).length, id]).sort((a, b) => b[0] - a[0])[0];
  return best?.[0] >= 1 ? best[1] : null;
}

// Every prank the house can play, said out loud: a handful by name, and how to ask for any of them.
export function pranksSaid(gentle = false) {
  const list = Object.entries(PRANKS).filter(([id]) => id !== 'own' && (!gentle || !['jump', 'chappal'].includes(id))).map(([, p]) => p.name);
  return `I know ${list.length} pranks: ${list.slice(0, -1).join(', ')} and ${list.at(-1)}. Or describe one in your own words, and I’ll find it or help you make your own.`;
}

const WORLDS = { train: /\btrain\b/, sea: /\b(sea|beach)\b/, monsoon: /\b(rain\w*|monsoon|pakoras?)\b/, diwali: /\bdiwali\b/, hills: /\b(hills?|mountains?)\b/ };
const PLAIN = new Set(['that', 'with', 'from', 'memory', 'show', 'about', 'time', 'what', 'when', 'family', 'everyone', 'whole', 'feeds', 'dadi']);

// The old day the words point at, by its year, its place or its title. A name alone is not enough.
export function memoryIn(words, list = []) {
  const t = String(words).toLowerCase();
  const score = m => (new RegExp(`\\b${m.year}\\b`).test(t) ? 5 : 0) + (WORLDS[m.world]?.test(t) ? 3 : 0)
    + 2 * String(m.title).toLowerCase().split(/\W+/).filter(w => w.length > 3 && !PLAIN.has(w) && new RegExp(`\\b${w}\\b`).test(t)).length;
  const best = list.map(m => [score(m), m.id]).sort((a, b) => b[0] - a[0])[0];
  return best?.[0] >= 2 ? best[1] : null;
}
