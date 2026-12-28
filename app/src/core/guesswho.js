// "Guess who said it": one line in a family member's own voice, and their faces to pick from. Hearing a voice you
// know is the point, so the words stay hidden until you have guessed. Pure.
import recorded from '../data/callaudio.json' with { type: 'json' };

// Lines the pretend family recorded, in Sarvam voices, for when nobody real has spoken yet.
const SAMPLES = Object.entries(recorded).map(([text, audio]) => ({ id: `s-${audio}`, by: audio.split('-')[1], text, audio }));

// Every voice this person may hear: today's answers, stories kept in the almirah, and answers sent to them.
// Nothing about them, nothing of their own, and nothing private to somebody else.
export function voicesHeard({ viewer, people, daily = [], notes = [], replies = [], sample = false }) {
  const family = new Set(people.map(p => p.id)), ok = v => family.has(v.by) && v.by !== viewer;
  const real = [
    ...daily.filter(a => a.clip && !a.waiting && !a.about?.includes(viewer)).map(a => ({ id: `d-${a.day}-${a.from}`, by: a.from, text: a.text ?? '', clip: a.clip, seconds: a.seconds })),
    ...notes.filter(n => n.clip && !n.ask && (n.to === 'all' || n.to === viewer)).map(n => ({ id: `n-${n.id}`, by: n.from, text: n.text ?? '', clip: n.clip, seconds: n.seconds })),
    ...replies.filter(r => r.clip && r.to === viewer).map(r => ({ id: `r-${r.id}`, by: r.from, text: r.text ?? '', clip: r.clip, seconds: r.seconds })),
  ].filter(ok);
  return real.length || !sample ? real : SAMPLES.filter(ok);
}

// One round: the voice, the one who said it, and up to four faces, theirs among them. The same `turn` gives the same
// round, so it never changes under someone's finger.
export function guessRound(voices, people, viewer, turn = 0) {
  if (!voices.length) return null;
  const voice = voices[turn % voices.length];
  const others = people.map(p => p.id).filter(id => id !== viewer && id !== voice.by);
  if (!others.length) return null;
  const pick = others.filter((_, i) => (i + turn) % others.length < 3).slice(0, 3);
  const faces = [...pick];
  faces.splice((turn * 7 + voice.by.length) % (faces.length + 1), 0, voice.by);
  return { voice, answer: voice.by, faces };
}
