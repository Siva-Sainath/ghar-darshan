// How the big show ends, and the peek it offers from another seat. Pure.

// The hidden part of the script, whose seat shows it, and the two it is between.
export const PEEK = { as: 'dadi', part: 'secret', call: 'yash', other: 'rahul' };

// What you call them at home, where the word is one everybody says; otherwise their name.
export function kinWord(viewer, who, relation, name) {
  const words = relation(viewer, who)?.words ?? [];
  const word = ['papa', 'dada'].find(w => words.includes(w));
  return word ? word[0].toUpperCase() + word.slice(1) : name(who);
}

// `viewer` is whoever is really watching, also while they peek from another seat. At most two buttons are `big`.
export function endingFor({ viewer, relation, name, heldBack, peeked, draft }) {
  const person = viewer === PEEK.call ? PEEK.other : PEEK.call;
  const call = { id: 'call', person, label: `Call ${kinWord(viewer, person, relation, name)}`, big: true };
  if (peeked) {
    const line = viewer === PEEK.call ? `You haven’t told ${name(PEEK.other)} yet. Dadi knows anyway.`
      : `${name(PEEK.call)} hasn’t told ${name(PEEK.other)} yet. Now you know why he asks about the weather.`;
    return { line, buttons: [call, { id: 'back', label: `Back to being ${name(viewer)}` }] };
  }
  return {
    buttons: [
      call,
      ...(heldBack ? [{ id: 'peek', label: `See what ${name(PEEK.as)} saw`, big: true }] : []),
      { id: 'tell', label: draft ? 'Finish telling your news' : 'Tell your own news', big: !heldBack },
      { id: 'again', label: 'Watch again' },
      { id: 'paper', label: 'Read the paper' },
    ],
  };
}
