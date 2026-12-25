// "Only say what was in the message." A script fails when it brings in a number or a name the source does not have.
import { wordsOf } from './feed.js';

const NUMBER_WORDS = { zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', twenty: '20', thirty: '30', forty: '40', fifty: '50', hundred: '100', thousand: '1000' };
// Ordinary words that may carry a capital without being a name.
const PLAIN = new Set('a an and the this that these those he she they it we you i his her their our your in on at to of for from with is are was were has have had will would says said tara ghar darshan breaking news update message family home call ask tonight today yes no not just now'.split(' '));

export function numbersIn(text) {
  const t = text.toLowerCase();
  const digits = (t.match(/\d+/g) ?? []).map(n => String(Number(n)));
  const words = wordsOf(t).map(w => NUMBER_WORDS[w]).filter(Boolean);
  return [...digits, ...words];
}

// Names and places: capitalised words that do not open a sentence.
export function namesIn(text) {
  return text.split(/(?<=[.!?:“"])\s+/).flatMap(sentence => sentence.split(/\s+/).slice(1))
    .map(w => w.replace(/['’]s$/i, '').replace(/[^\p{L}]/gu, ''))
    .filter(w => /^\p{Lu}\p{Ll}+$/u.test(w) && !PLAIN.has(w.toLowerCase()));
}

// Returns the words the script added. An empty list means it passes.
export function added(script, source, allowedNames = []) {
  const have = new Set(wordsOf(source));
  const numbers = new Set(numbersIn(source));
  const allowed = new Set(allowedNames.map(n => n.toLowerCase()));
  // "one" is also a pronoun ("one at a time"), so a lone "one" is not treated as a count.
  const newNumbers = numbersIn(script).filter(n => n !== '1' && !numbers.has(n));
  const newNames = namesIn(script).map(n => n.toLowerCase()).filter(n => !have.has(n) && !allowed.has(n));
  return [...new Set([...newNumbers, ...newNames])];
}
