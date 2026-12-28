// "Answering on air": an elder hears someone's news on the radio and presses one big button to answer in her own
// voice. The answer is still for that one person. It plays in their next show, as its own part, and only while
// nobody else is watching with them. Pure.
const MOST = 3;

export function onAirPart({ replies, stories, members, audience, heard = [] }) {
  if (audience.length !== 1) return null;
  const me = audience[0], name = id => members.find(m => m.id === id)?.name ?? id;
  const waiting = replies.filter(r => r.onAir && r.to === me && r.from !== me && !heard.includes(r.id) && (r.clip || r.text)).sort((a, b) => a.at - b.at).slice(-MOST);
  if (!waiting.length) return null;
  const from = [...new Set(waiting.map(r => r.from))].map(name);
  const story = stories.find(s => s.id === waiting[0].storyId);
  const who = from.length > 1 ? `${from.slice(0, -1).join(', ')} and ${from.at(-1)}` : from[0];
  return {
    id: `onair:${waiting.map(r => r.id).join('+')}`, by: 'desk', show: 'board', onAir: waiting.map(r => r.id),
    headline: `${who} ${from.length > 1 ? 'answer' : 'answers'} on air`,
    anchor: story ? `${who} heard your news, ${story.headline}, and ${from.length > 1 ? 'have' : 'has'} something to say.` : `${who} heard your news and ${from.length > 1 ? 'have' : 'has'} something to say.`,
    sidekick: '', ask: '', topics: [], people: [],
    voices: waiting.map(r => ({ by: r.from, text: r.text ?? '', clip: r.clip, seconds: r.seconds, about: [] })),
  };
}
