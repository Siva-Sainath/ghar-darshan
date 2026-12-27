// A story with no photo of its own gets a "File photo", as TV news does. Pure. The library is fetched only when one
// is wanted, and a story carries nothing but the picture's id.
import { touches } from './audience.js';
import { needsReading } from './tongues.js';
import { wordsOf } from './feed.js';

export const fileLibrary = () => import('../data/filephotos.json', { with: { type: 'json' } }).then(m => m.default);
export const isFileId = id => typeof id === 'string' && /^[\w-]{1,60}$/.test(id);
// What a story or a tape shows: their own photo first, or else the file photo.
export const pictureOf = item => item?.photo || (isFileId(item?.filePhoto) ? `file/${item.filePhoto}.jpg` : null);

// Painful news, money trouble and the like. Leaving a story without a photo is the safe mistake.
const TENDER = /\b(die[ds]?|dying|dead|death|funeral|cremat\w*|miscarr\w*|passed (away|on)|no more|rip|condolences?|hurts?|injur\w*|fractur\w*|fell down|bleed\w*|pain|ambulance|police|stole\w*|theft|robbed|scam\w*|cheated|fraud|fired|laid off|lost (\w+ )?(job|money|purse|wallet)|loans?|debts?|EMI|owes?|borrow\w*|pay cut|divorce\w*|separat\w*|miss(es|ing)? (you|him|her)|cry|cried|crying|sad|upset|worried|scared|fail(ed|s|ure)?)\b/i;
const NEVER = ['health', 'marriage', 'a quarrel', 'a private number'];

export function mayHaveFilePhoto(story) {
  if (story.photo || story.prank || story.picture || story.sensitive || story.show === 'tender' || story.topics?.includes('health')) return false;
  return [story.means, story.source, story.anchor].every(words => !words || (!TENDER.test(words) && !NEVER.includes(touches(words))));
}

// Words that say too little to choose a picture by.
const VAGUE = new Set(['new', 'old', 'home', 'family', 'day', 'today', 'morning', 'night', 'first', 'good', 'made', 'make', 'went', 'got', 'one', 'time', 'people', 'hand', 'india', 'indian']);
// Other forms and other names of a word, so "cooked" finds "cooking".
const SAME = { ran: 'run', running: 'run', cooked: 'cook', cooking: 'cook', drove: 'drive', driving: 'drive', planted: 'plant', planting: 'plant', painted: 'paint', painting: 'paint', baked: 'bake', baking: 'bake', shopped: 'shop', shopping: 'shop', swam: 'swim', swimming: 'swim', sang: 'sing', singing: 'sing', danced: 'dance', dancing: 'dance', played: 'play', playing: 'play', rained: 'rain', raining: 'rain', rainy: 'rain', cycled: 'cycle', cycling: 'cycle', motorbike: 'bike', motorcycle: 'bike', airplane: 'plane', aeroplane: 'plane', puppy: 'dog', puppies: 'dog', buses: 'bus', bus: 'bus', mangoes: 'mango', tomatoes: 'tomato' };
const base = w => SAME[w] ?? (w.length > 3 ? w.replace(/ies$/, 'y').replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1') : w);
const plain = text => wordsOf(text).map(base).join(' ');

// The id of the picture for this story, or undefined when nothing matches. It reads the checked English meaning,
// never words in another script. A longer or rarer match wins; `used` is oldest first, and a picture comes round
// again only when every other match has been shown since.
export function pickPhoto(library, story, members, used = []) {
  const read = story.means ?? story.source;
  if (!read || needsReading(read)) return undefined;
  const names = new Set(members.flatMap(m => wordsOf(`${m.name} ${m.call ?? ''}`)));
  const said = ` ${plain(wordsOf(read).filter(w => !names.has(w)).join(' '))} `;
  const tags = library.map(p => [...new Set(p.tags.map(plain))]), rarity = new Map();
  for (const tag of tags.flat()) rarity.set(tag, (rarity.get(tag) ?? 0) + 1);
  const found = library.flatMap((p, i) => {
    const scores = tags[i].filter(t => !VAGUE.has(t) && said.includes(` ${t} `))
      .map(t => t.split(' ').length * 1000 + 100 / rarity.get(t) + t.length);
    return scores.length ? [{ id: p.id, last: used.lastIndexOf(p.id), score: Math.max(...scores) + scores.length }] : [];
  });
  return found.sort((a, b) => a.last - b.last || b.score - a.score)[0]?.id;
}

// Things from somewhere else keep a file photo only if the library here has it.
export async function onlyKnown(things, library = fileLibrary) {
  if (!things.some(t => t.body?.filePhoto !== undefined)) return things;
  const ids = new Set((await library().catch(() => [])).map(p => p.id));
  return things.map(t => {
    if (t.body?.filePhoto === undefined || ids.has(t.body.filePhoto)) return t;
    const { filePhoto, ...body } = t.body;
    return { ...t, body };
  });
}
