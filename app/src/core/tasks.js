// One breath, several jobs: "play a prank on Rohan, show me the train memory and then call him". Pure.
// Also which prank, and which old day, the words are asking for.
import { peopleIn } from './feed.js';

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
  station: /\b(railway|station|announcement|loudspeaker)\b/, calls: /\bmissed calls?\b/, breaking: /\bbreaking news\b/, motis: /\b(too many|nine|lots of|hundred) (motis?|dogs?)\b/,
  powercut: /\b(power ?cut|light (gayi|goes|out|off)|lights? (out|off))\b/, monkey: /\b(monkey|bandar)\b/, chappal: /\b(chappal|slipper|sandal)\b/, rishta: /\b(rishta|proposal|aunty)\b/,
};
export const prankIn = words => Object.keys(PRANK_WORDS).find(k => PRANK_WORDS[k].test(String(words).toLowerCase())) ?? null;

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
