// When a command isn't one the home has: the nearest thing that does work, as words that can be tapped or said.
// Pure, and on the device, so it works when Sarvam is resting too.

// Everyday orders in Indian languages, for when nobody can be asked what they mean. Whole utterances only, so news
// that happens to carry one of these words is never taken for an order.
const EVERYDAY = [
  ['news', '(?:aaj ki )?(?:khabar|samachar|news)(?: (?:sunao|dikhao|batao|lagao))?|(?:आज की )?(?:खबर|ख़बर|खबरें|ख़बरें|समाचार)(?: (?:सुनाओ|दिखाओ|बताओ|लगाओ))?|వార్తలు(?: (?:చెప్పు|చూపించు))?|செய்திகள்(?: சொல்லு)?|बातम्या|খবর'],
  ['radio', 'radio (?:chalao|bajao|lagao)|रेडियो(?: (?:चलाओ|बजाओ|लगाओ))?|రేడియో|ரேடியோ'],
  ['pictures', '(?:photo|photos|tasveer) dikhao|(?:फोटो|तस्वीरें) दिखाओ|ఫోటోలు చూపించు|புகைப்படங்கள்'],
  ['home', 'wapas(?: jao)?|peeche(?: jao)?|वापस(?: जाओ)?|पीछे(?: जाओ)?|వెనక్కి|பின்னால்'],
  ['help', 'madad|kya bol sakta (?:hoon|hu)|kya kar sakte ho|मदद|क्या बोलूँ|क्या कर सकते हो|సహాయం|உதவி'],
].map(([action, forms]) => [action, new RegExp(`^(?:${forms})$`)]);
export const everyday = words => {
  const t = String(words).toLowerCase().replace(/[.!?,।]+/g, ' ').replace(/\s+/g, ' ').trim();
  return EVERYDAY.find(([, is]) => is.test(t))?.[0] ?? null;
};

// What the home can't do, what to say about it, and what does work instead. `who` is somebody in this family.
const CANNOT = [
  [/\b(songs?|music|bhajan|gaana|gana|movies?|films?|youtube|spotify)\b/, 'I can’t play songs or films. I do have a family radio.', () => 'radio'],
  [/\b(order|swiggy|zomato|deliver\w*)\b/, 'I can’t order anything. The kitchen is here though.', () => 'go to the kitchen'],
  [/\b(rupees|pay|payment|upi|gpay|paytm|transfer|bank)\b/, 'I can’t move money. You can leave a present at home.', who => `send ${who} a gift`],
  [/\b(book|ticket|cab|taxi|uber|ola|flight|hotel)\b/, 'I can’t book anything. You can tell the family your plan.', () => 'tell them something'],
  [/\b(weather|temperature|score|cricket match|stocks?|capital of|prime minister|what time is it)\b/, 'I only know what is happening in this family.', () => 'what’s the news'],
  [/\b(medicine|tablets?|doctor|fever|diagnos\w*)\b/, 'I can’t give medical advice. If it is urgent, call a doctor. You can call family.', who => `call ${who}`],
  [/\b(whatsapp|e-?mail|sms|instagram|facebook)\b/, 'I can’t read your other apps. Here is what the family shared.', () => 'family updates'],
];

// Things that do work, with the words that hint at each.
const WORKS = [
  ['what’s the news', ['news', 'khabar', 'story', 'happened']],
  ['go to the kitchen', ['kitchen', 'rasoi', 'cook', 'food']],
  ['play a prank', ['prank', 'joke', 'trick', 'tease']],
  ['make it a village house', ['village', 'house', 'style']],
  ['bigger words', ['bigger', 'words', 'letters', 'text', 'font']],
  ['change my clothes to blue', ['clothes', 'dress', 'colour', 'color', 'avatar']],
  ['what’s in the almirah', ['almirah', 'cupboard', 'almari']],
  ['show the family pictures', ['pictures', 'photos', 'photo', 'picture']],
  ['read me the paper', ['paper', 'newspaper', 'akhbar']],
  ['memory rooms', ['memory', 'memories', 'remember']],
  ['video hello', ['video', 'camera']],
  ['radio', ['radio']],
  ['who is free', ['free', 'busy', 'awake']],
  ['give me a hint', ['hint', 'secret', 'clue']],
  ['bedroom', ['bedroom', 'sleep']],
];

// One letter wrong, missing or extra: "kitchan", "prank" heard as "prang".
export function near(a, b) {
  if (a === b) return true;
  if (b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

// { say, words } or null. `cannot` answers are for any length; a guess at a mistyped or misheard order only for a
// short one, since a long sentence is more likely to be news.
export function suggestFor(words, members = [], viewer) {
  const t = String(words).toLowerCase().replace(/’/g, "'");
  const others = members.filter(m => m.id !== viewer);
  const named = others.find(m => new RegExp(`\\b${m.name.toLowerCase()}\\b`).test(t));
  const who = (named ?? others.find(m => m.id === 'dadi') ?? others[0])?.name;
  const no = CANNOT.find(([is]) => is.test(t));
  if (no && who) return { say: no[1], words: no[2](who), cannot: true };
  const said = t.split(/[^\p{L}]+/u).filter(Boolean);
  if (said.length > 4) return null;
  const found = WORKS.find(([, hints]) => said.some(w => hints.some(h => near(w, h))));
  if (found) return { say: `Did you mean “${found[0]}”?`, words: found[0] };
  const someone = named ?? others.find(m => said.some(w => near(w, m.name.toLowerCase())));
  return someone ? { say: `Did you mean “call ${someone.name}”?`, words: `call ${someone.name}` } : null;
}
