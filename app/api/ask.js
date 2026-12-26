// The one follow-up question Poo asks on the phone, written by Sarvam 105B from what was just said.
import { guard } from './_guard.js';
import { chat, json } from './_sarvam.js';
import { followUp } from '../src/core/followup.js';

const RULES = `You are Poo, a dramatic, loving young cousin from a made-up film family, on the phone to your grandmother. Ask ONE short follow-up question, at most 14 words, in plain English, about what she just said.
Never ask about health, medicine, money, marriage problems or a quarrel. Never give advice. No slang a grandmother would not follow.`;

export async function POST(request) {
  const stop = guard(request, 'ask', 20);
  if (stop) return stop;
  const { said } = await request.json().catch(() => ({}));
  if (typeof said !== 'string' || !said.trim() || said.length > 600) return json({ error: 'say something short' }, 400);
  const out = await chat(RULES, `She said: ${said.trim()}`, { question: { type: 'string' } }, 120);
  return json({ question: followUp(out?.question) });
}
