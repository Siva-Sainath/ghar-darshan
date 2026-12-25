// A question while cooking, answered by Sarvam 105B in two short sentences.
import { guard } from './_guard.js';
import { sarvam, json } from './_sarvam.js';
import { unsafe, twoSentences, CANT } from '../src/core/cooking.js';

const RULES = 'You help someone cooking a family recipe at home. Answer in at most two short sentences of plain, everyday English. Use the recipe given. If you are not sure, begin with "I am guessing:". Never judge allergy, illness or whether food is safe to eat; say to ask someone they trust.';

export async function POST(request) {
  const stop = guard(request, 'cook', 40);
  if (stop) return stop;
  const { question, title, lines } = await request.json().catch(() => ({}));
  const ok = typeof question === 'string' && question.trim() && question.length <= 200 && typeof title === 'string' && title.length <= 80
    && Array.isArray(lines) && lines.length <= 12 && lines.every(l => typeof l === 'string' && l.length <= 200);
  if (!ok) return json({ error: 'ask something short' }, 400);
  if (unsafe(question)) return json({ answer: CANT });
  const body = { model: 'sarvam-105b-conversations', temperature: 0.2, max_tokens: 160,
    messages: [{ role: 'system', content: RULES }, { role: 'user', content: `Recipe: ${title}\n${lines.join('\n')}\n\nQuestion: ${question.trim()}` }] };
  const { data, error } = await sarvam('/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (error) return error;
  const answer = twoSentences(data.choices?.[0]?.message?.content ?? '');
  return answer ? json({ answer }) : json({ error: 'no answer' }, 502);
}
