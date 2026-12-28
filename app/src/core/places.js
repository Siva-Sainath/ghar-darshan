// "Go to the kitchen", "take me to the archive": which room or screen, worked out on the device so it is
// instant, free and always the same. Pure. Saaras hands us English whatever language was spoken.
import { beside } from '../iso/rooms.js';
import { ALMIRAH_WORDS } from './almirah.js';

const ROOMS = {
  living: '(living|drawing|sitting|front) ?room|hall|tv room',
  bedroom: 'bed ?room|sleeping room',
  kitchen: 'kitchen|rasoi( ghar)?',
  archive: 'archives?|memor(y|ies)( room)?|museum|old photos room',
  chai: '(evening )?(chai|tea)( room| time| corner)?|balcony|verandah?',
  pets: "((moti|sultan)'?s? |dog'?s? )?courtyard|(moti|sultan)(('s)? room)?|the dog|dog|garden|yard|aangan",
};
const SCREENS = {
  tv: '(family )?(tv|television|news)',
  radio: 'radio',
  pictures: '(family )?(pictures|photos)',
  chat: '(family )?(updates|chat|messages)',
  // "Connect my assistant", "send news from Claude": the way in for another AI.
  anywhere: '(connect|add|set up) (my |an |the )?(ai )?(assistant|claude|chatgpt|grok)|let (my |the )?((ai )?assistant|claude|chatgpt|grok) send (me )?((the|my) )?news|send ((the|my) )?news (from|with) (my |an )?((ai )?assistant|claude|chatgpt|grok|anywhere)',
  almirah: ALMIRAH_WORDS,
};

// Politeness and throat-clearing around an order, which change nothing.
const LEAD = /^((ok(ay)?|hey|so|now|please|tara|can you|could you|will you|i want to|i wanna|i'd like to|i would like to|let us|let's|lets)[ ,]+)+/;
const TAIL = /([ ,]+(please|now|then|for me|tara|ji|na))+$/;
const GO = "(go|walk|move|head|jump|step|come|get)( back| over| on)?( in)?( ?to| into| inside)?|take (me|us)( back)?( to| into| inside)?|(show|open)( me| us)?|visit|enter|see|switch to";
const ORDER = new RegExp(`^(?:(?:${GO}) )?(?:(?:the|my|our|a) )?(.+)$`);

const tidy = words => words.toLowerCase().replace(/’/g, "'").replace(/[.!?,]+$/g, '').replace(/\s+/g, ' ').trim().replace(LEAD, '').replace(TAIL, '');
const match = (table, name) => Object.keys(table).find(k => new RegExp(`^(?:${table[k]})$`).test(name)) ?? null;

// Only when the whole thing said is an order to go somewhere. "I cooked in the kitchen" is news, not an order.
export function placeIn(words, room = 'living') {
  const said = tidy(words);
  if (/^(go to |take me to |show me )?(the )?next room$|^(go|walk|turn) right$/.test(said)) return { room: beside(room, 1) };
  if (/^(go to |take me to |show me )?(the )?(previous|last|other) room$|^(go|walk|turn) left$/.test(said)) return { room: beside(room, -1) };
  const name = ORDER.exec(said)?.at(-1);
  if (!name) return null;
  const place = match(ROOMS, name);
  if (place) return { room: place };
  const screen = match(SCREENS, name);
  return screen ? { screen } : null;
}

// A room named anywhere, for when Sarvam Prism has already said they want to walk somewhere.
export function roomNamed(words) {
  const said = words.toLowerCase().replace(/’/g, "'");
  return Object.keys(ROOMS).find(k => new RegExp(`\\b(?:${ROOMS[k]})\\b`).test(said)) ?? null;
}
