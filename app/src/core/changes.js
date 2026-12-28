// Changing the home by asking: the house itself, the size of the words, sound, speed, movement, language.
// Pure. A change is one short id, `kind:value`, from a fixed list, so nothing said can set anything else.
// Only this device's own settings move; nothing is sent to anyone.
import { HOMES } from '../iso/homes.js';
import { TONGUES } from './tongues.js';
import families from '../data/families.json' with { type: 'json' };

// What people call each kind of home. A new style in iso/homes.js can bring its own `words`.
const CALLED = {
  modern: ['city flat', 'modern flat', 'modern', 'flat'], south: ['south indian', 'kerala', 'tamil'], north: ['haveli', 'old city', 'old delhi'],
  joint: ['joint family'], village: ['village', 'gaon', 'mud'], chawl: ['chawl', 'one room', 'one-room'], hills: ['hill', 'hills', 'mountain', 'pahadi'], assam: ['northeast', 'north east', 'assam', 'assamese'],
};
const namesOf = id => [...new Set([HOMES[id].label.toLowerCase(), ...(CALLED[id] ?? []), ...(HOMES[id].words ?? [])])];

const FAMILIES = Object.fromEntries(families.families.map(f => [f.id, f.name]));
const CITIES = Object.fromEntries(families.families.map(f => [f.id, f.city]));
const COLOURS = ['blue', 'maroon', 'green', 'mustard'];

const FIXED = {
  'view:front': 'see the room straight on, facing the wall', 'view:corner': 'see the room from the corner, at an angle', 'view:other': 'change the view of the house',
  'wear:blue': 'wear blue', 'wear:maroon': 'wear maroon', 'wear:green': 'wear green', 'wear:mustard': 'wear mustard', 'wear:usual': 'my usual colours',
  'avatar:next': 'give me another look or avatar', 'avatar:own': 'my usual look again',
  'listen:on': 'keep listening without tapping, hands-free', 'listen:off': 'stop listening',
  'home:next': 'show another style of home', 'home:own': 'the family’s own home again', 'words:bigger': 'bigger words', 'words:smaller': 'smaller words',
  'colours:strong': 'stronger colours', 'colours:soft': 'usual colours', 'sound:off': 'sound off', 'sound:on': 'sound on', 'pace:slow': 'speak slowly', 'pace:normal': 'speak at the usual speed',
  'motion:still': 'stop things moving', 'motion:on': 'let things move', 'buttons:big': 'four big buttons', 'buttons:usual': 'the usual buttons', 'undo:last': 'put the last change back',
};
export const MEANINGS = {
  ...Object.fromEntries(Object.keys(HOMES).map(id => [`home:${id}`, `make the house a ${HOMES[id].label}`])),
  ...Object.fromEntries(Object.entries(TONGUES).map(([id, t]) => [`tongue:${id}`, `tell the news in ${t.name}`])),
  ...Object.fromEntries(Object.entries(FAMILIES).map(([id, name]) => [`family:${id}`, `step into another demo family, ${name} of ${CITIES[id]}`])),
  ...FIXED,
};
export const CHANGES = Object.keys(MEANINGS);

const any = list => list.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|');
const HOUSE = '(?:house|home|flat|style|one)';
const ASK = '(?:(?:change|make|switch|turn|set|try|use|show|give|take)(?: me| us)?(?: (?:it|this|the (?:house|home)|my (?:house|home)|our (?:house|home)))?(?: (?:to|into|in))?|i (?:want|would like)|let\'?s (?:try|see|have|live in)|move (?:us|me) (?:to|into))';
const home = id => [
  // "make it a village house", "show me the haveli"
  new RegExp(`^${ASK}(?: (?:a|an|the))?(?: (?:${any(namesOf(id))}))(?: ${HOUSE}| style)*$`),
  // "village house", "haveli"
  new RegExp(`^(?:(?:a|an|the) )?(?:${any(namesOf(id))})(?: (?:house|home|style))+$`),
  // its name in full: "house in the hills"
  new RegExp(`^(?:(?:a|an|the) )?${any([HOMES[id].label.toLowerCase()])}$`),
];
const LANGUAGE = () => Object.entries(TONGUES).map(([id, t]) => [id, any([t.name.toLowerCase(), t.own])]);

const WEAR = '(?:(?:wear|put on)(?: a| the| my)?|(?:make|change|turn)(?: my)? (?:clothes|shirt|kurta|dress|outfit)(?: to| into)?)';
const PLAIN = [
  ...COLOURS.map(c => [`wear:${c}`, new RegExp(`^${WEAR} ${c}(?: (?:one|clothes|shirt|kurta|dress|colou?r))?$`)]),
  ...Object.entries(FAMILIES).map(([id, name]) => [`family:${id}`, new RegExp(`^(?:(?:show|switch|change|go|take)(?: me| us)?(?: over)?(?: to| into)? )(?:the )?${name.toLowerCase().replace(/^the /, '').replace(/s$/, 's?')}(?: family| house| home)?$`)]),
  ['view:front', /^((show (me )?|give me |use |switch to |change to )?(the )?(front|facing|straight|parallel|flat) view|face the wall)$/],
  ['view:corner', /^((show (me )?|give me |use |switch to |change to )?(the )?(corner|side|lateral|angled|isometric) view|(show |see )?(it )?from the (corner|side))$/],
  ['view:other', /^((change|switch|turn)( the)? view|(another|different|other) view)$/],
  ['wear:usual', /^(wear )?(my )?(usual|own) (colou?rs|clothes)$/],
  ['avatar:next', /^((change|switch)( my)? (avatar|character|look)|(give me |show me )?(another|a different|new) (avatar|look|character))$/],
  ['avatar:own', /^((my|the) (usual|own) (avatar|look)( again)?|be myself( again)?)$/],
  ['listen:on', /^((keep|stay) listening|(turn on )?hands[ -]?free( mode)?( on)?|listen to me)$/],
  ['listen:off', /^(stop listening|hands[ -]?free( mode)? off|turn off hands[ -]?free)$/],
  ['undo:last', /^(undo( that| it)?|(change|put|turn) (it|that) back)$/],
  ['home:own', /^((go|change|switch) back to |show (me )?|give me )?(my|our|the) (own|old|original|usual) (house|home)( back)?$/],
  ['home:next', /^((show|try|give)( me)? (another|a different|the next)( kind of| style of)? (house|home|style)|(change|switch)( the| my| our)? (house|home)( style)?|(next|another|different) (house|home|style)( style)?)$/],
  ['words:bigger', /^((make )?(the )?(words|letters|text|writing) (a bit |a little )?(bigger|larger)|(bigger|larger) (words|letters|text|writing))$/],
  ['words:smaller', /^((make )?(the )?(words|letters|text|writing) (a bit |a little )?smaller|(smaller|normal) (words|letters|text|writing))$/],
  ['colours:strong', /^((turn on |use )?(stronger colou?rs|high contrast)( on)?|make (the )?colou?rs stronger)$/],
  ['colours:soft', /^((turn off )?high contrast off|turn off high contrast|(normal|usual|softer) colou?rs)$/],
  ['sound:off', /^(mute( (it|the sound))?|sound off|turn (the )?sound off|turn off (the )?sound)$/],
  ['sound:on', /^(unmute|sound on|turn (the )?sound on|turn on (the )?sound)$/],
  ['pace:slow', /^(speak|talk|read)( to me)? (more )?(slowly|slower)$/],
  ['pace:normal', /^(speak|talk|read)( to me)? (faster|normally|at normal speed)$/],
  ['motion:still', /^(stop (the )?(animations?|moving( things)?|everything moving)|(make (it|everything) )?stay still|turn off (the )?animations?)$/],
  ['motion:on', /^(start (the )?animations?|turn on (the )?animations?|(let )?(things|it) move( again)?)$/],
  ['buttons:big', /^((show me |give me |use )?(four )?big buttons( on)?|make (the )?buttons bigger)$/],
  ['buttons:usual', /^((normal|usual) buttons|big buttons off|turn off (the )?big buttons)$/],
];

// The change asked for in so many words, or null. Anything said less plainly is left to Sarvam 105B.
export function changeIn(words) {
  const t = String(words).trim().toLowerCase().replace(/’/g, "'").replace(/[.!?।]+$/, '').replace(/^(?:(?:please|can you|could you|now|hey) )+/, '').replace(/(?: please| from now(?: on)?)+$/, '');
  const plain = PLAIN.find(([, re]) => re.test(t));
  if (plain) return plain[0];
  const style = Object.keys(HOMES).find(id => home(id).some(re => re.test(t)));
  if (style) return `home:${style}`;
  const tongue = LANGUAGE().find(([, n]) => new RegExp(`^(?:(?:speak|talk)(?: to me)?(?: in)?|(?:tell|read)(?: me)?(?: the)?(?: news)? in|(?:change|switch|set) (?:the )?language to|(?:i want )?(?:the )?news in) (?:${n})$`).test(t));
  return tongue ? `tongue:${tongue[0]}` : null;
}

const SIZES = ['the usual size', 'bigger', 'as big as they go'];

// What moves, given how things are now. `now` holds the device's settings; `own` is the family's own kind of home.
// `look` is this person's chosen sprite and colour, `avatars` the sprites there are.
// Gives { say, patch?, pref?, easy?, house?, family?, listen?, look? }: patch for the device, pref for this person, house when it shows in the rooms.
export function changeTo(change, now) {
  const [kind, value] = String(change).split(':');
  const at = now.style ?? now.own;
  if (kind === 'home') {
    const ids = Object.keys(HOMES);
    const id = value === 'next' ? ids[(ids.indexOf(at) + 1) % ids.length] : value === 'own' ? now.own : value;
    if (!HOMES[id]) return { say: 'I don’t have that kind of home.' };
    if (id === at) return { say: `This already is the ${HOMES[id].label.toLowerCase()}.`, house: true };
    return { say: `Here’s the ${HOMES[id].label.toLowerCase()}.`, patch: { style: id === now.own ? null : id }, house: true };
  }
  if (kind === 'view') {
    const view = value === 'other' ? (now.view === 'corner' ? 'front' : 'corner') : value;
    return { say: view === 'corner' ? 'Seen from the corner.' : 'Facing the wall.', patch: { view }, house: true };
  }
  if (kind === 'family') {
    if (!FAMILIES[value]) return { say: 'I don’t know that family.' };
    return value === now.family ? { say: `You’re with ${FAMILIES[value]} already.` } : { say: `Here are ${FAMILIES[value]}.`, family: value, house: true };
  }
  if (kind === 'wear' || kind === 'avatar') {
    const parts = (now.look ?? '').split('~').filter(Boolean), colour = parts.find(p => COLOURS.includes(p)), sprite = parts.find(p => !COLOURS.includes(p));
    const sprites = [undefined, ...(now.avatars ?? [])];
    const as = kind === 'wear' ? sprite : value === 'own' ? undefined : sprites[(sprites.indexOf(sprite) + 1) % sprites.length];
    const tint = kind === 'wear' ? (value === 'usual' ? undefined : value) : colour;
    return { say: kind === 'wear' ? (tint ? `You’re in ${tint} now.` : 'Back to your usual colours.') : 'Here’s your new look.', look: [as, tint].filter(Boolean).join('~') || null, house: true };
  }
  if (kind === 'listen') return { say: value === 'on' ? 'I’m listening. Say “stop listening” when you’re done.' : 'All right. Tap “Tap to talk” when you want me.', listen: value === 'on' };
  if (kind === 'words') {
    const big = Math.max(0, Math.min(2, now.big + (value === 'bigger' ? 1 : -1)));
    return big === now.big ? { say: `The words are already ${SIZES[big]}.` } : { say: `The words are ${SIZES[big]} now.`, patch: { big } };
  }
  if (kind === 'colours') return { say: value === 'strong' ? 'Stronger colours are on.' : 'The usual colours are back.', patch: { contrast: value === 'strong' } };
  if (kind === 'sound') return { say: value === 'off' ? 'Sound is off.' : 'Sound is on.', patch: { muted: value === 'off' } };
  if (kind === 'pace') return { say: value === 'slow' ? 'I’ll speak slowly.' : 'Back to the usual speed.', pref: { pace: value === 'slow' ? 'slow' : 'normal' } };
  if (kind === 'motion') return { say: value === 'still' ? 'Everything will stay still.' : 'Things can move again.', patch: { still: value === 'still' } };
  if (kind === 'buttons') return { say: value === 'big' ? 'Four big buttons it is.' : 'The usual buttons are back.', easy: value === 'big' };
  if (kind === 'tongue' && TONGUES[value]) return { say: `I’ll tell you the news in ${TONGUES[value].name}.`, pref: { tongue: value } };
  return { say: 'I can’t change that.' };
}
