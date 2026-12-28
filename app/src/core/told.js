// Is this something that happened at home, or something asked of the app? Only used when Sarvam can't be asked: with it,
// Sarvam decides. "The dog tore the sofa" must still reach the family on a day the voice budget has run out. Pure.
import { needsIn } from './needs.js';
import { REACTIONS } from './intent.js';

const ORDER = /^(?:(?:please|hey|ok|okay|tara|so|and|now)[, ]+)*(?:open|show|go|call|ring|phone|play|put|turn|switch|tell|message|read|give|make|sing|stop|start|send|help|take|let|lets|let's|say|listen|find|look|bring|add|set|remind|change|speak|talk|close|come|wake|move|walk|see|hide|prank|cook|light|hang|share|ask|repeat|louder|slower|again|next|yes|no|ok|thanks|thank|hello|hi|namaste|what|what's|who|who's|where|where's|when|why|how|how's|which|whose|is|are|was|were|am|do|does|did|can|could|will|would|should|has|have|may|any|anything|anyone|i want|i wanna|i'd like|i would|i need|i can't|i cannot|i don't|we want|we need)\b/i;
// How a feeling or a bare arrival starts. Those have answers of their own.
const FEELING = /^(?:i am|i'm|im|i feel|we are|we're) (?:so |very |really |feeling |a bit |a little )*(?:home|back|here|bored|sad|lonely|tired|alone|low|upset|ready|done|lost|confused)\b/i;
// About the screen itself: "the words are too small".
const SCREEN = /\b(?:it|it's|this|words?|letters?|text|writing|screen|buttons?|voice|sound|volume)\b.*\b(?:too|not) (?:\w+)$/i;
const HAPPENED = /\b(?:\w{2,}ed|is|are|was|were|has|had|have|am|got|made|broke|tore|ate|came|went|won|lost|found|fell|left|bought|brought|gave|took|told|said|says|sang|slept|saw|stole|rang|ran|drew|wrote|read|cut|hit|hurt|put|spilt|spilled|burnt|learnt|forgot|began|built|caught|chose|drank|drove|flew|froze|grew|heard|held|hid|kept|knew|let|lit|met|paid|rode|sat|sent|shook|shut|sold|spoke|spent|stood|stuck|swam|taught|thought|threw|understood|woke|wore|did|didn't|beat|bit|blew|dug|fed|sewed|gaya|gayi|gaye|gayee|diya|kiya|kiye|liya|banaya|banayi|aaya|aayi|aaye|khaya|khayi|toda|todi|tooti|toota|hua|hui|hue|tha|thi|thhe|hai|hain|raha|rahi|rahe)\b/i;
const HINDI_HAPPENED = /(?:दिया|दी|दिए|गया|गई|गयी|गए|आया|आई|आयी|आए|किया|लिया|ली|बनाया|बनाई|खाया|खाई|तोड़ा|तोड़ी|टूटा|टूटी|हुआ|हुई|हुए|जीता|जीते|गिरा|गिरी|मिला|मिली|था|थी|थे|है|हैं|रहा|रही|रहे|चुका|चुकी)[।.!]*$/;
const HINDI_ASKS = /क्या|कहाँ|कहां|कौन|कब|कैसे|कैसा|कैसी|क्यों|कितन|चाहिए|चाहता|चाहती/;
const HINGLISH_ASKS = /\b(?:kya|kahan|kahaan|kaun|kab|kaise|kaisa|kaisi|kyun|kyon|chahiye|chahta|chahti)\b/i;

export function soundsTold(said) {
  const t = String(said ?? '').trim().replace(/’/g, "'"), count = t.split(/\s+/).filter(Boolean).length;
  if (count < 3 || /\?\s*$/.test(t)) return false;
  if (HINDI_HAPPENED.test(t)) return !HINDI_ASKS.test(t);
  if (ORDER.test(t) || FEELING.test(t) || SCREEN.test(t) || HINGLISH_ASKS.test(t) || needsIn(t.toLowerCase()).length) return false;
  if (count <= 4 && Object.values(REACTIONS).some(r => r.test(t))) return false;
  return HAPPENED.test(t);
}
