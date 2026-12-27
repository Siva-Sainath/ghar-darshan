// A line in someone else's language, with Mayura. For saying one thing to your grandmother in her own language before
// you ring her, and for the railway announcement prank, which wants the stiffest Hindi there is.
// Not 'modern-colloquial': tried live, it leaves English words in ("nimma cooking-na miss maadtiddeeni").
import { guard } from './_guard.js';
import { sarvam, json } from './_sarvam.js';
import { TONGUES } from '../src/core/tongues.js';

export async function POST(request) {
  const stop = guard(request, 'phrase', 40);
  if (stop) return stop;
  const { text, to, she, formal } = await request.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim() || text.length > 200 || !TONGUES[to] || to === 'en') return json({ error: 'one short line, please' }, 400);
  const put = script => sarvam('/translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    input: text.trim(), source_language_code: 'en-IN', target_language_code: TONGUES[to].code, model: 'mayura:v1',
    mode: formal ? 'formal' : 'classic-colloquial', ...(typeof she === 'boolean' && { speaker_gender: she ? 'Female' : 'Male' }), ...(script && { output_script: script }) }) }, text.length * .002 + .01);
  // In its own letters for the voice, and in English letters for you.
  const [own, roman] = await Promise.all([put(null), formal ? {} : put('roman')]);
  if (own.error) return own.error;
  return json({ text: own.data.translated_text, roman: roman.data?.translated_text ?? '' });
}
