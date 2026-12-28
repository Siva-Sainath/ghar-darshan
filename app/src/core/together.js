// What people tell each other and what they miss, turned into one thing to send or do. Pure.
import together from '../data/together.json' with { type: 'json' };

export const TELL = together.tell, MISS = together.miss, QUESTIONS = together.questions;
export const whyFor = id => together.why[id] ?? null;

// Words to an item. Private ones are matched here, on the device, before anything is sent anywhere.
const TELL_WORDS = {
  'bad-day': /\b((bad|hard|rough|awful|terrible) day|today was (hard|bad|rough|awful))\b/i,
  'miss-you': /\bi('m| am)? ?miss(ing)? you\b/i,
  sorry: /\b(i'?m|i am) (so |very )?sorry\b|\bsay sorry\b|\bapologi[sz]e\b/i,
  'need-advice': /\b(i need|want) (some )?advice\b/i,
  unwell: /\b(not (feeling )?(well|good)|feeling (sick|unwell|ill)|i('m| am) (sick|unwell|ill)|i have (a )?fever)\b/i,
  reached: /\breached (safely|home)\b|\blanded safely\b/i,
  thank: /^\s*(i want to )?(say )?(thank you|thanks)\b/i,
  proud: /\bproud of you\b/i,
};
const MISS_WORDS = {
  'maa-food': /\b(maa|mom|mum|mummy|amma)('?s)? (food|cooking|khana)\b/i,
  chai: /\bchai\b/i, eating: /\beat(ing)?\b|\bmeals?\b|\bdinner\b/i, tv: /\b(tv|television)\b/i, teasing: /\bteas(e|ed|ing)\b/i,
  'old-stories': /\bstor(y|ies)\b/i, photos: /\bphotos?\b|\balbum\b/i, goodnight: /\bgood ?night\b/i, sitting: /\bsit(ting)?\b/i,
  festivals: /\bfestivals?\b|\bdiwali\b|\bholi\b|\bonam\b/i, pet: /\b(dog|moti|sultan|cat|mishti|billi|pet)\b/i, sundays: /\bsundays?\b|\bweekends?\b/i,
  scolding: /\bscold(ing)?\b/i, helping: /\bhelp(ing)?\b/i,
};
const first = (patterns, text) => Object.keys(patterns).find(k => patterns[k].test(text.replace(/’/g, "'"))) ?? null;
export const findTell = text => first(TELL_WORDS, text);
export const findMiss = text => first(MISS_WORDS, text);
export const isPrivate = id => Boolean(TELL.find(t => t.id === id)?.private);

const OLDER = /^(mother|father|grandmother|grandfather)$/;
// Who something can go to. 'parent' means the elders; if a typed-in family has none, anyone.
export function choicesFor(to, people, viewer) {
  const others = people.filter(p => p.id !== viewer);
  const elders = others.filter(p => OLDER.test(p.role));
  return to === 'parent' && elders.length ? elders : others;
}

// Words ready to send, written as the person would say them.
const TELL_LINES = {
  'with-you': 'I’m with you.', treat: 'I wish I could bring you something sweet. This is from me.',
  reached: 'I reached safely.', ate: 'Today I ate ', 'small-win': 'A small win today: ', 'big-win': 'Big news from me: ',
  funny: 'Something silly happened today: ', 'bad-day': 'Today was hard.', 'miss-you': 'I miss you.', thank: 'Thank you for ',
  sorry: 'I’m sorry.', proud: 'I’m proud of you.', 'need-advice': 'I need your advice about ', coming: 'I’m coming home on ',
  busy: 'It’s a busy week, but I’m thinking of you.', unwell: 'I’m not feeling well today.', 'new-friend': 'I made a friend here today.',
  cooked: 'I cooked your recipe today.', pet: 'Look what the dog did: ', remember: 'I just remembered something: ',
  weather: 'It’s raining here today.', festival: 'This is how I kept the festival here: ',
};
const MISS_SEND = {
  chai: { line: 'I’ve poured two cups. Sit with me?', button: 'Pour two cups' },
  eating: { line: 'I’ve set a plate for you. Eat with me tonight?', button: 'Set the plate' },
  'old-stories': { line: QUESTIONS[0], button: 'Ask it', questions: true, to: 'parent' },
  photos: { line: 'Let’s look at the old photos together. Which one comes to mind?', button: 'Ask them' },
  goodnight: { line: 'Good night. Sleep well.', button: 'Leave a good night' },
  sitting: { line: 'I’m sitting on the balcony. No need to talk.', button: 'Sit here' },
  pet: { line: 'I threw the ball for Sultan. Your turn.', button: 'Throw the ball' },
  sundays: { line: 'Shall we keep this time on Sunday?', button: 'Send the time', sundays: true },
  helping: { line: 'Is there one small thing I can do for you from here?', button: 'Ask' },
  scolding: { line: 'I skipped lunch today.', button: 'Tell them', to: 'all' },
  'maa-food': { line: 'I cooked your recipe. It went like this: ', button: 'Send how it went', to: 'parent', recipes: true },
};

// The message a choice makes: { title, line, to: 'all' | 'one' | 'parent', private, room, why, ... }, or for
// things that are done on the TV or with a lamp, { open } or { diya }.
export function compose(kind, id) {
  const item = (kind === 'miss' ? MISS : TELL).find(x => x.id === id);
  if (!item) return null;
  if (kind === 'tell') return { title: item.say, line: TELL_LINES[id] ?? '', button: 'Send', to: item.to, private: Boolean(item.private), room: item.room, why: whyFor(item.why) };
  const base = { title: item.say, about: item.do, room: item.room, why: whyFor(item.why) };
  if (id === 'tv' || id === 'teasing') return { ...base, open: 'tv' };
  if (id === 'festivals') return { ...base, diya: true };
  const { to = 'one', ...send } = MISS_SEND[id];
  return { ...base, to, private: to !== 'all', ...send };
}

// Sunday times that are daytime for both: nine in the morning to nine at night. Offsets are minutes from UTC.
export function sundayTimes(mine, theirs, clockWords) {
  const out = [];
  for (let here = 9 * 60; here <= 21 * 60; here += 60) {
    const there = ((here - mine + theirs) % 1440 + 1440) % 1440;
    if (there >= 9 * 60 && there <= 21 * 60) out.push({ here: clockWords(here), there: clockWords(there) });
  }
  return out;
}
