// The rule of the product: nobody sees news about themselves. Every screen gets stories from feedFor().
export function feedFor(viewerId, stories) {
  return stories.filter(s => s.by !== viewerId && !s.people.includes(viewerId));
}

// Words a family uses instead of names. Who "Maa" is depends on who is speaking.
export const RAICHAND_KIN = {
  rahul: { maa: ['nandini'], mom: ['nandini'], mum: ['nandini'], mummy: ['nandini'], dad: ['yash'], papa: ['yash'], dadi: ['dadi'], bhai: ['rohan'], wife: ['anjali'], son: ['krish'] },
  rohan: { maa: ['nandini'], mom: ['nandini'], mum: ['nandini'], dad: ['yash'], papa: ['yash'], dadi: ['dadi'], bhai: ['rahul'], bhaiya: ['rahul'], bhabhi: ['anjali'] },
  anjali: { maa: ['nandini'], mummy: ['nandini'], papa: ['yash'], dadi: ['dadi'], husband: ['rahul'], son: ['krish'] },
  nandini: { maa: ['dadi'], husband: ['yash'], beta: ['rahul', 'rohan'], son: ['rahul', 'rohan'], bahu: ['anjali'] },
  yash: { maa: ['dadi'], mom: ['dadi'], wife: ['nandini'], beta: ['rahul', 'rohan'], son: ['rahul', 'rohan'], bahu: ['anjali'] },
  dadi: { beta: ['yash'], son: ['yash'], bahu: ['nandini'], pota: ['rahul', 'rohan', 'krish'] },
  poo: { didi: ['anjali'], di: ['anjali'], jiju: ['rahul'] },
  krish: { mummy: ['anjali'], mom: ['anjali'], papa: ['rahul'], dadi: ['nandini'] },
};

// Family words that always mean somebody. If we cannot tell who, the story waits.
const KIN_WORDS = ['maa', 'mom', 'mum', 'mummy', 'dad', 'papa', 'dadi', 'nani', 'nana', 'beta', 'beti', 'son', 'daughter', 'bahu', 'bhai', 'bhaiya', 'bhabhi', 'didi', 'di', 'jiju', 'chacha', 'chachu', 'chachi', 'mama', 'mami', 'bua', 'masi', 'pota', 'poti', 'husband', 'wife'];

export const wordsOf = text => text.toLowerCase().replace(/['’]s\b/g, '').split(/[^\p{L}\p{M}]+/u).filter(Boolean);

// Everyone named in a message, by name or by family word, so their own screen never shows it.
export function peopleIn(text, people, speakerId, kin = RAICHAND_KIN) {
  const words = new Set(wordsOf(text));
  const named = people.filter(p => p.find.some(f => words.has(f))).map(p => p.id);
  const related = Object.entries(kin[speakerId] ?? {}).filter(([word]) => words.has(word)).flatMap(([, ids]) => ids);
  return [...new Set([...named, ...related])];
}

// Family words whose meaning is unknown or could be more than one person. Any of these holds the story
// until the sender says who is meant.
export function unsureWords(text, people, speakerId, kin = RAICHAND_KIN) {
  const words = wordsOf(text);
  const named = new Set(people.filter(p => p.find.some(f => words.includes(f))).map(p => p.id));
  return [...new Set(words)].filter(word => {
    if (!KIN_WORDS.includes(word) || people.some(p => p.find.includes(word))) return false;
    const ids = kin[speakerId]?.[word] ?? [];
    return ids.length === 0 || (ids.length > 1 && !ids.some(id => named.has(id)));
  });
}

// Greetings, questions and one-word replies stay chat.
export function isNews(text) {
  const t = text.trim();
  return !/[?？]\s*$/.test(t) && !/^(hi+|hey|hello|namaste|good (morning|night|evening)|ok(ay)?|haan|thanks?|thank you|lol|haha)\b/i.test(t) && t.split(/\s+/).length >= 3;
}

// Big or painful news waits for a yes.
export function needsYes(text) {
  return /💍|\b(engaged?|engagement|married|marriage|wedding|pregnan\w*|baby|expecting|rishta|shaadi|sagai|hospital|surgery|accident|cancer|divorce|died|death|passed away|fired|laid off)\b/i.test(text);
}
