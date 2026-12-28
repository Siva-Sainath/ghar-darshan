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

// Words that ask for the help corner, said or typed.
export const asksForHelpCorner = t => /\b(help corner|problem (board|corner)|i need (some )?help with|i have a problem|i'?m stuck (with|on)|can (someone|anyone) help( me)?|need a hand)\b/i.test(t);
