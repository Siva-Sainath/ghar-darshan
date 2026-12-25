// The rule of the product: nobody sees news about themselves. Every screen gets stories from feedFor().
export function feedFor(viewerId, stories) {
  return stories.filter(s => s.by !== viewerId && !s.people.includes(viewerId));
}

// Words a family uses instead of names. Who "Maa" is depends on who is speaking.
const RAICHAND_KIN = {
  rahul: { maa: ['nandini'], mom: ['nandini'], mum: ['nandini'], dad: ['yash'], papa: ['yash'], dadi: ['dadi'], bhai: ['rohan'], wife: ['anjali'] },
  rohan: { maa: ['nandini'], mom: ['nandini'], mum: ['nandini'], dad: ['yash'], papa: ['yash'], dadi: ['dadi'], bhai: ['rahul'], bhaiya: ['rahul'], bhabhi: ['anjali'] },
  anjali: { maa: ['nandini'], mummy: ['nandini'], papa: ['yash'], dadi: ['dadi'], husband: ['rahul'], son: ['krish'] },
  nandini: { maa: ['dadi'], husband: ['yash'], beta: ['rahul', 'rohan'], son: ['rahul', 'rohan'], bahu: ['anjali'] },
  yash: { maa: ['dadi'], mom: ['dadi'], wife: ['nandini'], beta: ['rahul', 'rohan'], son: ['rahul', 'rohan'], bahu: ['anjali'] },
};

// Everyone named in a message, by name or by family word, so their own screen never shows it.
export function peopleIn(text, people, speakerId, kin = RAICHAND_KIN) {
  const words = new Set(text.toLowerCase().split(/[^\p{L}\p{M}]+/u));
  const named = people.filter(p => p.find.some(f => words.has(f))).map(p => p.id);
  const related = Object.entries(kin[speakerId] ?? {}).filter(([word]) => words.has(word)).flatMap(([, ids]) => ids);
  return [...new Set([...named, ...related])];
}

// Greetings, questions and one-word replies stay chat.
export function isNews(text) {
  const t = text.trim();
  return !/[?？]\s*$/.test(t) && !/^(hi+|hey|hello|namaste|good (morning|night|evening)|ok(ay)?|haan|thanks?|thank you|lol|haha)\b/i.test(t) && t.split(/\s+/).length >= 3;
}

// Big or painful news waits for a yes.
export function needsYes(text) {
  return /\b(engaged?|engagement|married|marriage|wedding|pregnan\w*|baby|expecting|rishta|shaadi|sagai|hospital|surgery|accident|cancer|divorce|died|death|passed away|fired|laid off)\b/i.test(text);
}
