// Words to what the home should do. A model on Sarvam's Token Factory is the brain: it reads the whole sentence,
// knows who is in the family and answers in the speaker's language. DeepSeek V4.1 Flash decides first, because it
// got the most commands right (docs/MODEL_CHOICE.md); Sarvam 105B takes over if it can't, and Sarvam Prism after that.
import { guard } from './_guard.js';
import { sarvam, chat, json, MODELS } from './_sarvam.js';
import { ACTIONS, peopleFrom, brief, shape, believe } from '../src/core/commands.js';
import { TONGUES } from '../src/core/tongues.js';
import data from '../src/data/actions.json' with { type: 'json' };

export const BRAINS = ['deepseekv4.1-flash-1017-interactive', 'sarvam-105b-conversations'];
const criteria = Object.fromEntries(ACTIONS.map(k => [k, data.actions[k].means]));
const within = (ms, work) => Promise.race([work, new Promise(done => setTimeout(() => done(null), ms))]);

export async function POST(request) {
  const stop = guard(request, 'route', 120);
  if (stop) return stop;
  const { text, said, tongue, speaker, people: list } = await request.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim() || text.length > 300) return json({ error: 'say something short' }, 400);
  const people = peopleFrom(list);
  let why;
  if (people.length) {
    // What they said in their own language goes along, so the reply can come back in it.
    const own = typeof said === 'string' && said.length <= 400 && said !== text ? `${said}\nIn English: ${text}` : text;
    const system = brief({ people, speaker: typeof speaker === 'string' ? speaker.slice(0, 40) : '', language: (Object.hasOwn(TONGUES, tongue) ? TONGUES[tongue] : TONGUES.en).name });
    // Each gets one go, the first a short one so the second still has time.
    const began = Date.now();
    for (const [i, model] of BRAINS.entries()) {
      const left = 6000 - (Date.now() - began);
      if (left < 1500) break;
      const info = {};
      const out = await within(i ? left : 3500, chat(system, own, shape(people), 300, { model, info }));
      const answer = believe(out, people, text);
      if (answer) return json({ ...answer, by: MODELS[model].name, ...info });
      why = `${MODELS[model].name} ${out ? `not believed: ${String(out.do).slice(0, 30)}` : 'gave no answer'}`;
    }
  }
  const body = { model: 'sarvam-prism', state: text, questions: { a: { type: 'choice', instructions: 'A family member is speaking to a shared family home app. Which one action do they want?', criteria } } };
  const { data: out, error } = await sarvam('/v2/systemone', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (error) return error;
  const { choice, probabilities } = out.answers.a;
  return json({ action: choice, sure: probabilities[choice], by: 'Sarvam Prism', why });
}
