// Words, and what Sarvam Prism made of them, to one thing for the home to do. Pure: no screen, no network,
// no drawing. Whatever draws the rooms calls this and carries out what comes back:
//   { say, open?, params?, do?: 'home' | 'go' | 'hush' | 'comfort' | 'react' | 'diya' | 'change', change?, room?, kind?, offer?: { label, plan }, miss? }
// Nothing here ever points at a screen that does not exist.
import { asksForHelpCorner, hardThing } from './helpcorner.js';
import { asksForVideo, videoFor } from './videohello.js';
import { asksForRooms } from './memoryrooms.js';
import { soundsTold } from './told.js';
import { route, REACTIONS, DISHES } from './intent.js';
import { peopleIn } from './feed.js';
import { findTell, findMiss, isPrivate, compose } from './together.js';
import { placeIn, roomNamed } from './places.js';
import { changeIn } from './changes.js';
import { prankIn, prankFor, pranksSaid, memoryIn } from './tasks.js';
import { withPerson } from './memories.js';
import { touches } from './audience.js';
import { secretsFor } from './eggs.js';
import { everyday, suggestFor } from './suggest.js';
import actions from '../data/actions.json' with { type: 'json' };

export const SURE = { act: .7, ask: .4 };
// The screens that are built.
export const SCREENS = ['rooms', 'poo', 'tv', 'radio', 'see', 'chat', 'everyone', 'person', 'easy', 'who', 'tell', 'miss', 'compose', 'notes', 'cook', 'picture', 'pictures', 'prank', 'say', 'paper', 'memory', 'remind', 'anywhere', 'almirah', 'sunday', 'guess', 'slideshow', 'help', 'spaces', 'video', 'sayable'];

const BY_CARD = { tv: 'news', radio: 'radio', see: 'quiet', paper: 'newspaper', year: 'year', react: 'react', cook: 'cooking', study: 'advice', person: 'call', everyone: 'who', court: 'activity', decorate: 'decorate', needs: 'comfort', quiet: 'hush' };
const ASK = {
  change: 'to change something here', calls: 'to see who is ringing', bigshow: 'the big show', settings: 'your settings', help: 'to hear what you can say', hint: 'a hint', walk: 'to walk to another room', news: 'the family news', radio: 'the radio', easyradio: 'the simple radio', quiet: 'the news without sound', newspaper: 'the newspaper', year: 'our year', share: 'to tell the family',
  react: 'to answer the story', gift: 'to leave a gift', support: 'to send some love', cooking: 'help with cooking', advice: 'some advice',
  call: 'to call someone', who: 'to see who is free', tell: 'to tell them something', picture: 'to share a picture', pictures: 'to see the family pictures', prank: 'to play a prank', miss: 'to tell me what you miss', activity: 'to do something together', decorate: 'to decorate', comfort: 'to make this easier', home: 'to go back',
};
const NEWSPAPER = { say: 'Here is the family newspaper.', open: 'paper' };
const SHARE = /^\s*(?:please\s+)?(?:tell|message)\s+(?:everyone|everybody|the family|all)(?:\s+that)?\b[:,]?\s*/i;

// Words that need no help to understand.
export function shortcut(words) {
  const t = words.trim().toLowerCase().replace(/’/g, "'").replace(/[.!?]+$/, '');
  if (/^(help|help me|what can i (do|say)( here)?|what do i say|what can you do)$/.test(t)) return 'help';
  if (/\b(simple|easy|big|big button|family) radio\b|\b(dadi|dada|nani|nana|grandma|grandpa)('s)? radio\b/.test(t)) return 'easyradio';
  if (/\b(what|which) (pranks?|tricks?)\b|\b(list|tell me|show me) (all )?(the |your |of the )?(pranks?|tricks?)\b|\bpranks? (can|do) you\b|\b(all|every) (the )?pranks?\b/.test(t)) return 'pranks';
  if (asksForHelpCorner(t)) return 'helpcorner';
  if (asksForRooms(t)) return 'spaces';
  if (asksForVideo(t)) return 'video';
  // "Show me the monkey prank on Rohan" is one of yours to play, not a secret to find.
  if (/\bprank\b/.test(t) && prankIn(t)) return 'prank';
  // Looking for what the house is hiding, as against playing a prank of your own.
  if (/\b(hint|easter eggs?)\b|\b(find|where|any|show)\b.*\b(pranks?|secrets?)\b|^(the )?secrets?$/.test(t)) return 'hint';
  if (/^(who('s| is) (ringing|calling)( me)?|(answer|pick up)( the)? (phone|call)|let poo (make a call|ring))$/.test(t)) return 'calls';
  if (/\b(big show|(full|whole) news|p(oo|u)ra (samachar|khabar))\b|पूरा समाचार/.test(t)) return 'bigshow';
  // "Make it a village house", "bigger words", "speak in Telugu": done on the device.
  // Asked of us, not a message for somebody: "tell mum to remind me" is left alone.
  if (/^(?:(?:please|can you|could you|will you|hey|tara)[, ]+)*(?:remind (?:me|us)\b|(?:set|make|add|put) (?:a |an |my )?reminder\b)|\byaad dila(?:na|do|o|iye| do| dena)\b|याद दिला(?:ना|ओ|इए| दो| देना)/.test(t)) return 'remind';
  if (/^(let'?s )?(sit with|look at|show me|play) (the |our )?(family )?(album|old photos)$/.test(t)) return 'slideshow';
  if (/\bguess who said it\b|^(let'?s )?(play )?guess who\??$/.test(t)) return 'guess';
  if (/\b(when is|when'?s|what time is) (the |our )?(family |sunday )+show\b|\bsunday show\b/.test(t)) return 'sunday';
  if (/^(what'?s|what is|show me what'?s|let me see what'?s) (kept )?in(side)? (the |dadi'?s |our )?(godrej |steel )?(almirah|almari|alamari|almira|cupboard|wardrobe)\??$/.test(t)) return 'almirah';
  // Only the plain ask: "invite Dadi for lunch" is something to tell her.
  if (/^(?:please |can you |i want to )?(?:(?:invite|add) (?:my )?(?:family|mum|mom|mother|maa|dad|father|papa)|bring (?:my )?family)(?: (?:in|here|to (?:the|our|this) home))?$/.test(t)) return 'invite';
  if (/\b(add|put) (someone|somebody|a person|a new person|(a )?new (family )?member|more (people|family)|my (\w+ ){0,2}(mother|father|mom|dad|mum|mummy|papa|brother|sister|cousin|aunt|aunty|uncle|son|daughter|wife|husband|grandma|grandpa|grandmother|grandfather|nani|nana|dadi|dada|bua|chacha|chachi|mama|mami))\b( to (the|our|my) (family|home))?|\badd (\w+ ){1,3}to (the|our|my) (family|home)\b/.test(t) && !/\bremind|\bcalendar|\bcart\b/.test(t)) return 'addperson';
  if (changeIn(t)) return 'change';
  const place = placeIn(t);
  if (place) return place.room ? 'walk' : place.screen;
  if (/\b(show|open|see|play)\b.*\b(memory (of|from|with|about)|(train|sea|beach|rain|diwali|hills?) (memory|trip|day))\b/.test(t)) return 'year';
  if (/^(home|go home|back|go back|close|all rooms)$/.test(t)) return 'home';
  if (/^(open |show )?(my |the )?settings$/.test(t)) return 'settings';
  if (/^tell (them|someone) something$/.test(t)) return 'tell';
  // Asking for the paper by name needs nobody to work it out.
  if (/^((read|open|show)( me)? )?((the|my|our) )?(family )?(news ?paper|paper|akhbaa?r)( please)?$/.test(t)) return 'newspaper';
  if (/\b(share|send|add|put up)\b.*\b(pictures?|photos?|pics?)\b/.test(t)) return 'picture';
  // One that was already played is a story to tell.
  if (/\bpranks?\b/.test(t) && !/\b(played|pulled|did|was|were|got)\b.*\bpranks?\b|\bpranked\b/.test(t)) return 'prank';
  if (/^what (do|did) you miss\??$/.test(t)) return 'miss';
  // Kept on the device: these words are never sent off to be understood.
  const own = findTell(t);
  if (own && isPrivate(own)) return 'private';
  if (/^(open |show )?(the )?(family )?(chat|messages|updates)$/.test(t)) return 'chat';
  if (/^(what (was|is) left for me|what did they leave( for)? me|(show |open |read )?(the |my )?(notes|notes left for (me|you)|left for (me|you)))$/.test(t)) return 'notes';
  return everyday(t);
}

// Without the server, the plain word matcher stands in.
function local(words, members, viewer) {
  const r = route(words, members, viewer);
  if (r.miss) return 'unclear';
  if (r.card === 'gift') return r.mode === 'support' ? 'support' : 'gift';
  if (r.card === 'chat') return SHARE.test(words) ? 'share' : 'chat';
  if (r.card === null) return 'home';
  return BY_CARD[r.card] ?? 'unclear';
}

// A suggestion is just more words: tapping it says them.
const tryIt = near => ({ label: `Try “${near.words}”`, words: near.words });
const SAYABLE = { label: 'What can I say?', plan: { say: 'Here is what you can say.', open: 'sayable' } };
const asking = (words, pick) => ({ say: 'Who should hear this?', open: 'say', params: { words, pick } });

// What an action means for this house, today.
function plan(action, { words, members, viewer, cooks = {}, advisers = {}, onAir = false, room = 'living', family, found = [], memories = [], pick = {} }) {
  // Sarvam 105B may already know who and where, from "my grandmother" or from another language.
  const named = (pick.person !== viewer && pick.person) || (peopleIn(words, members, viewer).find(id => id !== viewer) ?? null);
  const name = id => members.find(m => m.id === id)?.name;
  const t = words.toLowerCase();
  const anyone = list => [...(list ?? []), ...members.map(m => m.id)].find(id => id !== viewer);
  const line = (label, id) => ({ label, plan: { say: `Here’s ${name(id)}.`, open: 'person', params: { person: id } } });
  const news = { say: 'I can tell you tonight’s news.', offer: { label: 'Put on the TV', plan: { say: 'Putting on the TV.', open: 'tv' } } };
  // One line or picture, for one person, never the TV.
  const privately = (id, say) => ({ say: named ? `${say} Only ${name(named)} will see it.` : `${say} Choose who. Only they will see it.`, open: 'compose', params: { type: 'tell', id, person: named } });
  const lamp = { say: 'Your lamp is lit. Anyone using this home here will find it.', do: 'diya' };
  const chai = { say: 'Sit with them over chai.', do: 'go', room: 'chai' };

  switch (action) {
    case 'walk': {
      const to = placeIn(words, room)?.room ?? pick.room ?? roomNamed(words);
      return to ? { say: 'This way.', do: 'go', room: to } : { say: 'Which room? Kitchen, memories, evening chai, bedroom, Bruno’s courtyard or the living room.', open: 'rooms' };
    }
    case 'change': {
      const change = changeIn(words) ?? pick.change;
      return change ? { say: '', do: 'change', change } : { say: 'What shall I change? Say “village house”, “bigger words”, “sound off” or “speak in Hindi”.', open: 'easy' };
    }
    case 'tv': return { say: 'Putting on the TV.', open: 'tv' };
    // Only the Raichands have one. Anyone else gets their own news.
    case 'bigshow': return family === 'raichand' ? { say: 'Here’s the big show.', open: 'tv', params: { big: true } } : { say: 'Putting on the TV.', open: 'tv' };
    case 'calls': return family === 'raichand' ? { say: 'Somebody is ringing.', open: 'poo' } : { say: 'Here’s everyone.', open: 'everyone' };
    case 'help': {
      // The examples name this family's own people.
      const others = members.filter(m => m.id !== viewer).map(m => m.name);
      const [ring, tease] = family === 'raichand' ? ['Dadi', 'Rohan'] : [others[0], others[1] ?? others[0]];
      return { open: 'sayable', say: `Try “go to the kitchen”, “what’s the news”, ${ring ? `“call ${ring}”, ` : ''}“make it a village house”, “keep listening”, ${tease ? `“play a prank on ${tease}”` : '“read me the paper”'}, “what’s in the almirah” or “give me a hint”. Any Indian language works.` };
    }
    case 'invite': return { say: 'Here’s how to bring your family in.', open: 'invite' };
    case 'hint': {
      const all = secretsFor(family, viewer), left = all.filter(e => !found.includes(e.id));
      if (!all.length) return { say: 'This home has no secrets yet. You can still play a prank.', open: 'prank' };
      if (!left.length) return { say: `You found all ${all.length} secrets. Now play a prank of your own.`, open: 'prank' };
      const word = left.find(e => e.say)?.say[0];
      return { say: `${all.length - left.length} of ${all.length} secrets found. ${word ? `Try saying “${word}”.` : 'Tap the odd things in the rooms.'}`, open: 'prank' };
    }
    case 'news': return { say: 'Putting on the TV.', open: 'tv', params: named ? { about: named } : {} };
    case 'radio': return { say: 'Turning on the radio.', open: 'radio' };
    case 'addperson': return { say: 'Here’s where you add someone. Their name, and what they are to you.', open: 'easy', params: { add: true } };
    case 'slideshow': return { say: 'Here is the album. Sit back.', open: 'slideshow' };
    case 'guess': return { say: 'Listen carefully. Who said it?', open: 'guess' };
    case 'sunday': return { say: 'The family show is every Sunday at seven in the evening.', open: 'sunday' };
    case 'almirah': return { say: 'Opening the almirah. Mind the mothballs.', open: 'almirah' };
    case 'easyradio': return { say: 'Here’s your simple radio.', open: 'easyradio' };
    case 'quiet': return { say: 'The news in big words, with no sound.', open: 'see' };
    case 'private':
    case 'tell': {
      const id = findTell(words);
      // "Tell mum I reached safely" already has its words: only who hears them is left to choose.
      const message = !id && /^(?:please )?(?:tell|message|let) (?:my )?\S+ (?:know )?(?:that )?((?:i|we)\b.+)$/i.exec(words.trim())?.[1];
      if (message) return asking(message);
      if (!id) return { say: 'What would you like to tell them?', open: 'tell' };
      return { say: compose('tell', id).private ? 'This goes to one person only, never the TV.' : 'Here it is. Change it if you like.', open: 'compose', params: { type: 'tell', id, person: named } };
    }
    case 'miss': {
      const id = findMiss(words);
      if (id) return { say: 'Let’s do something about that.', open: 'compose', params: { type: 'miss', id, person: named } };
      // Missing a person is a message to them.
      return named ? { say: `Tell ${name(named)}.`, open: 'compose', params: { type: 'tell', id: 'miss-you', person: named } } : { say: 'What do you miss?', open: 'miss' };
    }
    case 'picture': return { say: 'Choose a picture. Then one line about it.', open: 'picture', params: { to: named ?? 'all', about: /\b(moti|bruno|dog)\b/.test(t) ? 'moti' : undefined } };
    case 'pictures': {
      // "That day on the train" is a page of the album, not the latest pictures.
      const id = memoryIn(words, memories);
      return id ? plan('year', { words, members, viewer, memories }) : { say: 'Here are the family’s pictures.', open: 'pictures' };
    }
    case 'prank': {
      // Named or not, it is still only set up by their own yes.
      const prank = prankFor(words);
      return { say: prank && named ? `Ready for ${name(named)}. Say “do it”, or tap Set it up.` : named ? `Poor ${name(named)}. Which one?` : 'Who’s it for?', open: 'prank', params: { to: named, prank } };
    }
    case 'pranks': return { say: pranksSaid(), open: 'prank' };
    case 'video': {
      // Asked for somebody this home doesn't have: say so, rather than quietly pick another.
      const missing = !named && videoFor(words);
      return { say: named ? `Say it to the camera. ${name(named)} sees it just as you said it.` : missing ? `There’s no ${missing} in this home yet. Pick who sees it.` : 'Say it to the camera. They see it just as you said it.', open: 'video', params: { to: named, missing: missing || undefined } };
    }
    case 'spaces': return { say: 'Here are your memory rooms. Name one, then bring a memory in.', open: 'spaces' };
    case 'helpcorner': {
      const hard = hardThing(words);
      return hard ? { say: 'Tap Ask the family, and they can pitch in.', open: 'help', params: { hard } } : { say: 'Here is the help corner. Say what is hard, and the family can pitch in.', open: 'help' };
    }
    case 'settings': return { say: 'Here are your settings.', open: 'easy' };
    case 'chat': return { say: 'Here are the family updates.', open: 'chat' };
    case 'anywhere': return { say: 'Here is how your assistant can send news.', open: 'anywhere' };
    case 'notes': return { say: 'Here is what was left for you.', open: 'notes' };
    // Nothing is told from here. The next screen asks who should hear it.
    case 'share': return asking(words.replace(SHARE, '').trim() || undefined);
    case 'react': {
      if (!onAir) return { say: 'Nothing is playing just now. Put on the TV and answer then.', offer: news.offer };
      return { say: 'Sending that to the TV.', do: 'react', kind: pick.reaction ?? Object.keys(REACTIONS).find(k => REACTIONS[k].test(t)) ?? 'love' };
    }
    case 'remind': return { say: 'This app can’t remind you. Here is what works.', open: 'remind', params: { person: named } };
    case 'call': return named ? { say: `Here’s ${name(named)}.`, open: 'person', params: { person: named } } : { say: 'Who would you like? Here’s everyone.', open: 'everyone' };
    case 'who': return named ? { say: `Here’s ${name(named)}.`, open: 'person', params: { person: named } } : { say: 'Here’s everyone.', open: 'everyone' };
    case 'gift': return privately('treat', 'A present can’t travel from here, but your words can.');
    case 'support': return privately('with-you', 'Send them a few words.');
    case 'cooking': {
      const dish = DISHES.find(d => new RegExp(`\\b${d}\\b`).test(t)) ?? null;
      const key = dish === 'tadka' ? 'dal' : dish;
      const known = cooks[key]?.find(id => id !== viewer);
      const cook = named ?? known ?? anyone(cooks.any);
      return { say: known && !named ? `${name(cook)} knows ${key} well.` : `Let’s cook. You could also ask ${name(cook)}.`, open: 'cook', params: { topic: key }, offer: line(`See when to call ${name(cook)}`, cook) };
    }
    case 'advice': {
      const topic = /\b(money|salary|sav\w+)\b/.test(t) ? 'Money' : /\b(exam|stud\w+|college)\b/.test(t) ? 'Studies' : 'Career';
      const who = named ?? advisers[topic]?.find(id => id !== viewer) ?? anyone(advisers.any);
      return { say: `${name(who)} would be a good one to ask.`, offer: line(`See when to call ${name(who)}`, who) };
    }
    case 'newspaper': return NEWSPAPER;
    case 'year': {
      const id = memoryIn(words, memories), theirs = named ? withPerson(memories, named) : [];
      if (id) return { say: `Here’s ${memories.find(m => m.id === id).title}, ${memories.find(m => m.id === id).year}.`, open: 'memory', params: { id } };
      if (theirs.length) return { say: `Here’s a day with ${name(named)}.`, open: 'memory', params: { id: theirs.at(-1).id, with: named } };
      return { say: 'Tap a year to look back.', do: 'go', room: 'archive' };
    }
    case 'activity':
      if (/\b(diya|lamp)\b/.test(t)) return lamp;
      if (/\b(prank|trick)\b/.test(t)) return plan('prank', { words, members, viewer });
      return /\bcook/.test(t) ? plan('cooking', { words, members, viewer, cooks, advisers }) : chai;
    case 'decorate': return lamp;
    case 'comfort': return { say: 'Of course.', do: 'comfort' };
    case 'hush': return { say: 'I’ll stay quiet.', do: 'hush' };
    case 'home': return { say: 'Going home.', do: 'home' };
    // Never a dead end: the nearest thing that works, and the whole list of what can be said.
    case 'cannot': {
      const near = suggestFor(words, members, viewer);
      return { say: near ? near.say : actions.cannot.text, offer: near ? tryIt(near) : news.offer, also: SAYABLE, miss: true };
    }
    default: {
      // Enough words to be news, but not surely: one tap tells it, so it is never typed again.
      const near = !touches(words) && suggestFor(words, members, viewer);
      if (near) return { say: near.say, offer: tryIt(near), also: SAYABLE, miss: true };
      if (!touches(words)) return { say: actions.unclear.text, offer: action === 'unclear' && words.trim().split(/\s+/).length > 2 ? { label: 'Tell the family', plan: asking(words.trim()) } : news.offer, also: SAYABLE, miss: true };
      return { say: 'Thank you for telling me. You could tell one person.', offer: { label: 'Tell one person', plan: asking(words, 'one') } };
    }
  }
}

// `answer` is { action, sure } from the server, with `person`, `room`, `reaction` and a second step `then` when
// Sarvam 105B answered, or null when it could not be asked.
export function decide({ words, answer = null, ...home }) {
  const short = shortcut(words);
  if (short) return plan(short, { words, ...home });
  const alone = !answer || !(answer.action in actions.actions);
  // With nobody to ask, what sounds like news is news: never a room, a recipe or the way out.
  if (alone && !home.onAir && soundsTold(words) && !touches(words) && !/\bi miss\b/i.test(words)) return asking(words.trim());
  if (alone) return plan(/\bi miss\b/i.test(words) ? 'miss' : local(words, home.members, home.viewer), { words, ...home });
  const { action, sure, person, room: to, reaction, change } = answer;
  const know = { words, ...home, pick: { person: home.members.some(m => m.id === person) ? person : null, room: to, reaction, change } };
  if (sure >= SURE.act) {
    const first = plan(action, know), next = answer.then;
    // "Go to the kitchen and call Dadi": the second thing follows the first.
    return next && next.action in actions.actions && !first.miss && !first.offer
      ? { ...first, then: plan(next.action, { ...know, pick: { ...know.pick, person: next.person } }) } : first;
  }
  if (sure < SURE.ask) return plan('unclear', know);
  if (action === 'cannot' || action === 'unclear') return plan(action, know);
  const then = plan(action, know);
  // Something not built already answers with a choice of its own.
  return then.offer ? then : { say: `Did you mean ${ASK[action]}?`, offer: { label: 'Yes', plan: then } };
}
