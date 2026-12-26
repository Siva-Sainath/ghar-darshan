// The one follow-up question a caller asks on the phone, written by Sarvam 105B in their own manner.
import { guard } from './_guard.js';
import { chat, json } from './_sarvam.js';
import { followUp } from '../src/core/followup.js';
import { callOf } from '../src/core/calls.js';
import personas from '../src/data/personas.json' with { type: 'json' };

const RULES = (who, to) => `You are ${who.name}, from a made-up, loving film family, on the phone to ${to}. ${personas[who.from].is} How you talk: ${personas[who.from].talks}
Ask ONE short follow-up question, at most 14 words, in plain English, about what they just said.
Never ask about health, medicine, money, marriage problems or a quarrel. Never give advice. Never say where any missing sweet went. No slang a grandmother would not follow.`;
const NAMES = { rahul: 'your son Rahul', dadi: 'your grandmother (Dadi)' };
const WHO = { yash: 'Yash', krish: 'Krish', poo: 'Poo', rohan: 'Rohan' };

export async function POST(request) {
  const stop = guard(request, 'ask', 20);
  if (stop) return stop;
  const { said, from = 'poo' } = await request.json().catch(() => ({}));
  if (typeof said !== 'string' || !said.trim() || said.length > 600) return json({ error: 'say something short' }, 400);
  const call = callOf(from) ?? callOf('poo');
  const to = call.from === 'krish' ? 'your Papa, Rahul' : NAMES[call.to];
  const out = await chat(RULES({ from: call.from, name: WHO[call.from] }, to), `They said: ${said.trim()}`, { question: { type: 'string' } }, 120);
  return json({ question: followUp(out?.question) });
}
