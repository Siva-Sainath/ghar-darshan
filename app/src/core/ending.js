// How the big show ends, and the peek it offers from another seat. Pure.
import { showWords } from './showwords.js';

// The hidden part of the script, whose seat shows it, and the two it is between.
export const PEEK = { as: 'dadi', part: 'secret', call: 'yash', other: 'rahul' };

// What you call them at home, where the word is one everybody says; otherwise their name.
export function kinWord(viewer, who, relation, name) {
  const words = relation(viewer, who)?.words ?? [];
  const word = ['papa', 'dada'].find(w => words.includes(w));
  return word ? word[0].toUpperCase() + word.slice(1) : name(who);
}

// `viewer` is whoever is really watching, also while they peek from another seat. At most two buttons are `big`.
export function endingFor({ viewer, relation, name, heldBack, peeked, draft, words = showWords() }) {
  const person = viewer === PEEK.call ? PEEK.other : PEEK.call;
  const call = { id: 'call', person, label: words.call(kinWord(viewer, person, relation, name)), big: true };
  if (peeked) {
    const line = viewer === PEEK.call ? words.yours(name(PEEK.other))
      : words.untold(name(PEEK.call), name(PEEK.other));
    return { line, buttons: [call, { id: 'back', label: words.being(name(viewer)) }] };
  }
  return {
    buttons: [
      call,
      ...(heldBack ? [{ id: 'peek', label: words.saw(name(PEEK.as)), big: true }] : []),
      { id: 'tell', label: draft ? words.finish : words.tell, big: !heldBack },
      { id: 'again', label: words.again },
      { id: 'paper', label: words.paper },
    ],
  };
}
