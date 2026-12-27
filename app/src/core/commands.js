// The brain's side of a command, as plain rules: what Sarvam 105B is told, the shape it answers in, and what of
// its answer is believed. Pure. It only ever picks from the home's own actions; it can't send anything or make one up.
import data from '../data/actions.json' with { type: 'json' };
import { CHANGES, MEANINGS } from './changes.js';

export const ACTIONS = Object.keys(data.actions);
export const ROOMS = ['living', 'kitchen', 'archive', 'chai', 'pets', 'bedroom'];
export const REACTIONS = ['love', 'laugh', 'proud', 'tease', 'scold', 'fuss', 'clap', 'whistle', 'hug'];

const short = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
// Who is at home, as the page sends it: names, roles and what the speaker calls each of them.
export const peopleFrom = list => (Array.isArray(list) ? list.slice(0, 20) : []).map(p => ({
  id: short(p?.id, 40), name: short(p?.name, 40), role: short(p?.role, 40), calls: (Array.isArray(p?.calls) ? p.calls : []).slice(0, 6).map(c => short(c, 20)).filter(Boolean),
})).filter(p => /^[\w-]+$/.test(p.id) && p.name);

export function brief({ people, speaker, language = 'English' }) {
  const who = people.map(p => `${p.id}: ${p.name}${p.role ? `, ${p.role}` : ''}${p.calls.length ? `, the speaker calls them ${p.calls.join(' or ')}` : ''}`).join('\n');
  const means = Object.entries(data.actions).map(([k, v]) => `${k}: ${v.means}`).join('\n');
  return `You run a voice-first family home app. ${speaker ? `${speaker} is speaking.` : 'A family member is speaking.'} Turn what they said into what the home should do.
Family:
${who}
Actions:
${means}
do: the one action they want. unclear if you cannot tell, cannot if the home can't do it.
then: none, unless they asked for two different things joined by words like "and then".
person: the id of the family member they mean, by name or by what they call them; none if nobody. then_person: the same for the second action.
room: the room for walk, otherwise none. reaction: the reaction for react, otherwise none.
change: which change, when do is change, otherwise none. ${Object.entries(MEANINGS).map(([k, v]) => `${k} = ${v}`).join('; ')}.
reply: one short warm sentence, at most 15 words, saying what you are doing. Write it in ${language}, in its own script, whatever the names in this list look like. Never invent family news, never give medical or money advice, never claim anything was sent. When do is cannot, only say this home can’t do that, and offer nothing else.`;
}

export function shape(people) {
  const ids = [...people.map(p => p.id), 'none'], one = list => ({ type: 'string', enum: list });
  return { do: one(ACTIONS), then: one([...ACTIONS, 'none']), person: one(ids), then_person: one(ids), room: one([...ROOMS, 'none']), reaction: one([...REACTIONS, 'none']), change: one([...CHANGES, 'none']), reply: { type: 'string' } };
}

// A second action is only taken when the words really ask for two things.
// "and" alone is not enough: "pictures of mum and dad" is one request. It has to lead into something to do.
const TWO = /\b(and then|then|after that|and also)\b|(\band|,)\s+(call|ring|phone|show|open|go|take|play|put|tell|send|read|turn|find|see|watch|make|start)\b/i;

// Only what is on the home's own lists gets through.
export function believe(out, people, said = '') {
  if (!out || !ACTIONS.includes(out.do)) return null;
  const person = id => (people.some(p => p.id === id) ? id : null);
  const step = (action, id) => ({ action, person: person(id) });
  // Hands-free and another family are only ever changes, whatever else 105B called them.
  const change = CHANGES.includes(out.change) ? out.change : null;
  return {
    ...step(/^(listen|family):/.test(change) ? 'change' : out.do, out.person), sure: 1,
    room: ROOMS.includes(out.room) ? out.room : null,
    reaction: REACTIONS.includes(out.reaction) ? out.reaction : null,
    change,
    then: TWO.test(said) && ACTIONS.includes(out.then) && !['unclear', 'cannot', out.do].includes(out.then) ? step(out.then, out.then_person) : null,
    reply: short(out.reply, 160),
  };
}
