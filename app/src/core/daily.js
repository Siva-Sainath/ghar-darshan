// The question of the day. A home has one day, by India's clock, wherever its phones are.
import questions from '../data/daily.json' with { type: 'json' };

const INDIA = 5.5 * 3600_000;
export const dayIn = (now = Date.now()) => new Date(now + INDIA).toISOString().slice(0, 10);
export const dayBefore = day => new Date(Date.parse(`${day}T00:00:00Z`) - 86400_000).toISOString().slice(0, 10);
export const questionFor = day => questions[Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400_000) % questions.length];

// "The family answers": tonight's news gets one more part once you have answered and either three people or everyone
// who has come in has. Nobody hears an answer about themselves, so whoever is in the room decides what plays.
export function familyPart({ answers, day, me, joined = [], audience }) {
  const today = answers.filter(a => a.day === day), has = id => today.some(a => a.from === id);
  if (!has(me) || !(today.length >= 3 || (joined.length >= 2 && joined.every(has)))) return null;
  const voices = today.filter(a => !audience.some(id => a.about?.includes(id))).sort((a, b) => a.at - b.at);
  if (!voices.length) return null;
  const question = questionFor(day);
  return {
    id: `family:${day}`, by: 'desk', show: 'board', headline: 'The family answers', anchor: `We asked: ${question}`,
    sidekick: '', ask: '', topics: [], people: [], voices: voices.map(a => ({ by: a.from, text: a.text, clip: a.clip, seconds: a.seconds, about: a.about ?? [] })),
  };
}
