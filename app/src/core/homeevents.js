// What happened at home, shown in the house: "the dog tore the sofa" leaves the sofa torn. Pure.
// It reads the story's checked English meaning, never the raw words, and picks from a short fixed list,
// so every phone that has the story draws the same thing and no extra call to Sarvam is made.
import { TENDER } from './filephoto.js';

const DAY = 864e5;
const NEAR = '[^.!?]{0,40}';
// `room` is where it shows, or 'all'. `lasts` is how long it stays without anyone saying it was put right.
export const EVENTS = {
  sofa: {
    room: 'living', lasts: 3 * DAY, label: 'Torn sofa',
    happened: new RegExp(`\\b(tore|torn|tear|tearing|ripped|rip|ripping|chewed|chewing|scratched|shredded|ruined|destroyed|bit|bitten|ate|eaten|eating)\\b${NEAR}\\b(sofa|couch|settee|cushions?|diwan)\\b|\\b(sofa|couch|settee|cushions?|diwan)\\b${NEAR}\\b(torn|ripped|chewed|scratched|shredded|ruined|destroyed|eaten)\\b`, 'i'),
    mended: new RegExp(`\\b(fix|fixed|mend|mended|repair|repaired|stitch|stitched|sew|sewed|sewn)\\b${NEAR}\\b(sofa|couch|settee|cushions?)\\b|\\b(bought|got|ordered|have|has)\\b${NEAR}\\bnew (sofa|couch|settee|cushions?)\\b|\\bnew (sofa|couch|settee) (came|arrived|is here)\\b|\\b(sofa|couch|settee|cushions?)\\b${NEAR}\\b(fixed|mended|repaired|stitched|good as new)\\b`, 'i'),
    says: 'The sofa, after the dog had a go at it. Tell the family once it’s mended, and it’s mended here too.',
  },
  cup: {
    room: 'living', lasts: DAY, label: 'Broken cup',
    happened: new RegExp(`\\b(broke|broken|break|smashed|shattered|cracked|dropped(?! (?:by|in|off|over)))\\b${NEAR}\\b((?<!world )cups?|mugs?|glass|(?<!(?:her|his|my|your|their|our|'s|reading) )glasses|plates?|bowls?|kulhad|tea ?set|crockery)\\b|\\b(cups?|mugs?|glass|plates?|bowls?|kulhad|crockery)\\b${NEAR}\\b(broke|broken|smashed|shattered|cracked)\\b`, 'i'),
    mended: /\b(swept|cleaned|glued)\b[^.!?]{0,40}\b(cups?|glass|pieces|plates?)\b|\bnew (cups?|mugs?|glasses|plates?|tea ?set)\b/i,
    says: 'A cup came off the shelf. Nobody saw who did it, so nobody is saying.',
  },
  power: {
    room: 'all', lasts: DAY / 2, label: 'Power cut',
    happened: /\b(power|current|electricity|light|lights|bijli)\b[^.!?]{0,25}\b(cut|went (?:out|off|away)|went(?=[.!,]|$)|gone|off|out|failed|failure)\b|\b(power cut|power outage|blackout|load ?shedding|no (power|electricity|current|light))\b/i,
    mended: /\b(power|current|electricity|light|lights|bijli)\b[^.!?]{0,25}\b(back|returned|came back|is on)\b/i,
    says: 'Power cut. Candles out, and everyone has opinions about the inverter.',
  },
  plant: {
    room: 'living', lasts: 5 * DAY, label: 'New plant',
    happened: /\b(planted|bought|brought|got|potted|new|gifted)\b[^.!?]{0,30}\b((?<!(?:power|car|steel|chemical|water) )plants?|tulsi|sapling|money ?plant|rose (bush|plant)|flower ?pot|bonsai|cactus)\b|\b(plants?|tulsi|sapling|money ?plant)\b[^.!?]{0,25}\b(planted|arrived|came home)\b/i,
    mended: /\b(plant|tulsi|sapling)\b[^.!?]{0,25}\b(died|dead|dried up)\b/i,
    says: 'A new plant. Someone will water it twice and someone else will forget.',
  },
  guests: {
    room: 'living', lasts: DAY, label: 'Guests’ shoes',
    happened: /\b(guests?|relatives|visitors|mehmaan|cousins|in-laws|chacha|chachi|mama|mami|bua|mausi|uncle|aunty|auntie)\b(?!'s)[^.!?]{0,30}\b(came|come|coming|arrived|here|visiting|staying|over|dropped in)\b/i,
    mended: /\b(guests?|relatives|visitors|mehmaan|cousins|they)\b[^.!?]{0,30}\b(left|gone|went home)\b/i,
    says: 'Guests are in. Count the chappals at the door and you know how many.',
  },
};
export const KINDS = Object.keys(EVENTS);

// Never for painful, private or held news, never for a prank, and only what the words really say.
export function mayShow(story) {
  if (!story || story.prank || story.sensitive || story.show === 'tender' || story.topics?.includes('health')) return false;
  const read = story.means ?? story.source;
  return typeof read === 'string' && read.length > 0 && !TENDER.test(read);
}

// "The dog did not tear the sofa", "he is not coming": said, but it did not happen. Read a clause at a time.
const NOT = /\b(?:not|never|nobody|cannot|almost|nearly)\b|n't\b/i;
const says = (rule, read) => read.split(/[.!?;,]|\b(?:but|because|so)\b/).some(part => rule.test(part) && !NOT.test(part)) || (!NOT.test(read) && rule.test(read));

// Which of the fixed events one story tells of, and which it puts right. `{ happened: [], mended: [] }`.
export function eventsIn(story) {
  const read = (story?.means ?? story?.source)?.replace?.(/’/g, "'");
  if (typeof read !== 'string' || !read) return { happened: [], mended: [] };
  const mended = KINDS.filter(k => says(EVENTS[k].mended, read));
  const happened = mayShow(story) ? KINDS.filter(k => !mended.includes(k) && says(EVENTS[k].happened, read)) : [];
  return { happened, mended };
}

// What the house shows now: the newest telling of each event, unless a later story or a tap put it right, or it is old.
// `stories` is every story this phone may show; `fixed` holds the ids of stories somebody said were sorted.
export function eventsNow(stories, { now = Date.now(), fixed = [] } = {}) {
  const latest = {};
  for (const story of [...stories].sort((a, b) => (a.at ?? 0) - (b.at ?? 0))) {
    const { happened, mended } = eventsIn(story);
    for (const k of mended) delete latest[k];
    for (const k of happened) latest[k] = story;
  }
  return KINDS.filter(k => latest[k] && !fixed.includes(latest[k].id) && (latest[k].at == null || now - latest[k].at < EVENTS[k].lasts))
    .map(k => ({ kind: k, room: EVENTS[k].room, story: latest[k].id, by: latest[k].by }));
}

export const inRoom = (events, room) => events.filter(e => e.room === 'all' || e.room === room);
