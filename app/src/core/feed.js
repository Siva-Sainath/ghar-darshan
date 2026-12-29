// The rule of the product: nobody sees news about themselves. Every screen gets stories from feedFor().
export function feedFor(viewerId, stories) {
  return stories.filter(s => s.by !== viewerId && !s.people.includes(viewerId));
}

// Family words that always mean somebody. If we cannot tell who, the story waits.
const KIN_WORDS = ['ma', 'amma', 'appa', 'achan', 'ammamma', 'dada', 'maa', 'mom', 'mum', 'mummy', 'dad', 'papa', 'dadi', 'nani', 'nana', 'beta', 'beti', 'son', 'daughter', 'bahu', 'bhai', 'bhaiya', 'bhabhi', 'didi', 'di', 'jiju', 'chacha', 'chachu', 'chachi', 'mama', 'mami', 'bua', 'masi', 'pota', 'poti', 'husband', 'wife', 'mother', 'father', 'brother', 'sister', 'tau', 'tai', 'kaka', 'kaki', 'mausi', 'mausa', 'fufa', 'saas', 'sasur', 'devar', 'jeth', 'nanad', 'achamma', 'nanamma', 'nanna', 'thathayya', 'tatayya', 'thatha', 'paati', 'ajji', 'ajja', 'aai', 'aaji', 'ajoba', 'dida', 'thakuma', 'mavayya', 'mamayya', 'attayya', 'athai', 'pinni', 'peddamma', 'babai', 'pedananna', 'chithi', 'periyamma'];

export const wordsOf = text => text.toLowerCase().replace(/['’]s\b/g, '').split(/[^\p{L}\p{M}]+/u).filter(Boolean);

// Everyone named in a message, by name or by family word, so their own screen never shows it.
// Each person carries the words they use for the others: who "Maa" is depends on who is speaking.
const kinOf = (people, speakerId) => people.find(p => p.id === speakerId)?.kin ?? {};

export function peopleIn(text, people, speakerId) {
  const words = new Set(wordsOf(text));
  const named = people.filter(p => p.find.some(f => words.has(f))).map(p => p.id);
  const related = Object.entries(kinOf(people, speakerId)).filter(([word]) => words.has(word)).flatMap(([, ids]) => ids);
  return [...new Set([...named, ...related])];
}

// Family words whose meaning is unknown or could be more than one person. Any of these holds the story
// until the sender says who is meant.
export function unsureWords(text, people, speakerId) {
  const words = wordsOf(text);
  const named = new Set(people.filter(p => p.find.some(f => words.includes(f))).map(p => p.id));
  return [...new Set(words)].filter(word => {
    if (!KIN_WORDS.includes(word) || people.some(p => p.find.includes(word))) return false;
    const ids = kinOf(people, speakerId)[word] ?? [];
    return ids.length === 0 || (ids.length > 1 && !ids.some(id => named.has(id)));
  });
}

// Greetings, questions and one-word replies stay chat. A greeting with real words after it is news:
// "Hi everyone, Dadi's surgery went well today".
const HELLO = /^(?:(?:hi+|hey|hello|namaste|good (?:morning|night|evening)|ok(?:ay)?|so|haan|thanks?|thank you|lol|haha|everyone|everybody|all|guys|ji|so much)\b[\s,.!:;-]*)+/i;
export function isNews(text) {
  const t = text.trim(), rest = t.replace(HELLO, '');
  return !/[?？]\s*$/.test(t) && rest.split(/\s+/).filter(Boolean).length >= (rest === t ? 3 : 5);
}

// Big or painful news waits for a yes.
export function needsYes(text) {
  return /💍|\b(engaged?|engagement|married|marriage|wedding|pregnan\w*|baby|expecting|rishta|shaadi|sagai|hospital|surgery|accident|cancer|divorce|died|death|passed away|fired|laid off)\b/i.test(text);
}
