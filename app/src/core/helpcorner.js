// The help corner: someone says what is hard, and the family pitches in. Kept as notes, so it travels like a note.
// A problem is a note in room 'help' with no `about`. An offer is a note in room 'help' about the problem. Sorted is
// a note in room 'help-done' about it, from whoever asked. Pure.
export const isProblem = n => n?.room === 'help' && !n.about && Boolean(n.text?.trim() || n.clip);
const seenBy = (n, viewer) => n.from === viewer || n.to === 'all' || n.to === viewer;

// The problems this person can see, newest first, each with its offers (oldest first) and whether it is sorted.
export function problemsOf(notes, viewer) {
  return notes.filter(n => isProblem(n) && seenBy(n, viewer)).map(p => ({
    ...p,
    offers: notes.filter(n => n.room === 'help' && n.about === p.id && seenBy(n, viewer)).sort((a, b) => a.at - b.at),
    sorted: notes.some(n => n.room === 'help-done' && n.about === p.id && n.from === p.from),
  })).sort((a, b) => Number(a.sorted) - Number(b.sorted) || b.at - a.at);
}

// Problems from somebody else that nobody has offered to help with yet.
export const waitingForHelp = (notes, viewer) => problemsOf(notes, viewer).filter(p => !p.sorted && p.from !== viewer && !p.offers.some(o => o.from === viewer));

// Words that ask for the help corner, said or typed. Only the asker's own ask, from its start: "the lift man said can
// anyone help" and "Papa needs help with the TV" are news to tell, and news must never be swallowed by a screen.
const PLACE = /^(?:(?:please|open|show me|show|go to|take me to) )*(?:the |our )?(?:help corner|problem (?:board|corner))$/i;
const ASK = /^(?:(?:please|hey|tara)[, ]+)*(?:i need (?:a hand|(?:some )?help)(?: with\b(?! (?:the |a |my )?(?:cook|recipe)).*)?|i have a problem(?: with\b.*)?|i'?m stuck (?:with|on)\b.*|(?:can|could) (?:someone|anyone) (?:please )?help(?: me)?(?: (?:with|to)\b.*)?)$/i;
const clean = t => t.trim().replace(/’/g, "'").replace(/[.!?]+$/, '');
export const asksForHelpCorner = t => PLACE.test(clean(t)) || ASK.test(clean(t));
// What they already said is hard, so nobody says it twice: "I need help with my laptop". Null when they only asked to come.
export const hardThing = t => (ASK.test(clean(t)) && /\b(?:with|on|to|in) \S/i.test(clean(t)) ? t.trim() : null);
