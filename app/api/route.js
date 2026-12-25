// Words to one action, with Sarvam Prism. `sure` decides: do it, ask first, or explain what the home can do.
import { guard } from './_guard.js';
import { sarvam, json } from './_sarvam.js';
import data from '../src/data/actions.json' with { type: 'json' };

const criteria = Object.fromEntries(Object.entries(data.actions).map(([k, v]) => [k, v.means]));

export async function POST(request) {
  const stop = guard(request, 'route', 120);
  if (stop) return stop;
  const { text } = await request.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim() || text.length > 300) return json({ error: 'say something short' }, 400);
  const body = { model: 'sarvam-prism', state: text, questions: { a: { type: 'choice', instructions: 'A family member is speaking to a shared family home app. Which one action do they want?', criteria } } };
  const { data: out, error } = await sarvam('/v2/systemone', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (error) return error;
  const { choice, probabilities } = out.answers.a;
  return json({ action: choice, sure: probabilities[choice] });
}
