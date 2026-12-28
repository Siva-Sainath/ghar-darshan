// What is in the family almirah, and who to ask about each thing. Pure.
import data from '../data/almirah.json' with { type: 'json' };

// The eldest by role, for a family of your own: the one who would have the key.
export function keeperOf(people = []) {
  return (people.find(p => /grand(mother|father|ma|pa)|dadi|nani|dada|nana|ammamma|paati|thatha/i.test(`${p.role ?? ''} ${p.id}`)) ?? people[0])?.id ?? null;
}

// The shelves for this family. Each thing says who to ask, never yourself: if it would be you, the keeper is asked.
export function almirahFor(family, viewer) {
  const own = data[family?.key ?? family?.id], book = own ?? data.any, people = family?.people ?? [];
  const keeper = book.owner && people.some(p => p.id === book.owner) ? book.owner : keeperOf(people);
  const keeps = thing => (own && people.some(p => p.id === thing.ask) ? thing.ask : keeper);
  const askOf = thing => {
    const want = keeps(thing);
    if (want && want !== viewer) return want;
    return people.find(p => p.id !== viewer && p.id === keeper)?.id ?? people.find(p => p.id !== viewer)?.id ?? null;
  };
  return { title: book.title, line: book.line, shelves: book.shelves.map(row => row.map(thing => ({ ...thing, keeper: keeps(thing), ask: thing.question ? askOf(thing) : null }))) };
}

// "What's in the almirah", "open the cupboard": the words that open it.
export const ALMIRAH_WORDS = "(dadi'?s? |the |family )?(godrej |steel )?(almirah|almari|alamari|almira|almaari|cupboard|wardrobe|showcase)";
