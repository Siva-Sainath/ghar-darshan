// Words to a voice, with Bulbul. Used only for lines that were not recorded ahead of time.
import { guard } from './_guard.js';
import { sarvam, json } from './_sarvam.js';
import { TONGUES } from '../src/core/tongues.js';
import cast from '../src/voice/cast.json' with { type: 'json' };
import { styleFor } from '../src/voice/style.js';

// Only the object's own keys count, so a role such as "constructor" never picks something odd.
const own = (obj, key) => (typeof key === 'string' && obj && Object.hasOwn(obj, key) ? obj[key] : undefined);

// The Bulbul voice for a role in a language. English keeps the named cast. Other languages have one voice per kind of
// person (cast.tongues), taken from Sarvam's published list; everyone else has Tara's.
export function voiceFor(role, tongue, data = cast) {
  const other = own(TONGUES, tongue) && tongue !== 'en' ? TONGUES[tongue] : null;
  if (!other) {
    const named = own(data.family, role) ?? own(data, role);
    return typeof named === 'string' && role !== 'model' ? named : data.tara;
  }
  const lang = own(data.tongues, tongue) ?? {};
  // A person may have a voice of their own in a language; otherwise their kind of person does.
  return own(lang, role) ?? own(lang, own(data.slots, role)) ?? own(lang, 'tara') ?? other.voice;
}

export async function POST(request) {
  const stop = guard(request, 'speak', 120);
  if (stop) return stop;
  const { text, role, tongue } = await request.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim() || text.length > 500) return json({ error: 'say something short' }, 400);
  const other = own(TONGUES, tongue) && tongue !== 'en' ? TONGUES[tongue] : null;
  const speaker = voiceFor(role, tongue);
  const say = voice => sarvam('/text-to-speech', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: text.trim(), speaker: voice, model: cast.model, language_code: other?.code ?? 'en-IN', output_audio_codec: 'mp3', speech_sample_rate: 24000, enable_preprocessing: true, ...styleFor(role) }) }, text.length * .002 + .01);
  let { data, error } = await say(speaker);
  // A voice Sarvam does not know (any more) must not leave the person silent: Tara reads it instead.
  const tara = voiceFor('tara', tongue);
  if (error && speaker !== tara && (await error.clone().json()).error === 'sarvam 400') ({ data, error } = await say(tara));
  if (error) return error;
  return new Response(Buffer.from(data.audios[0], 'base64'), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=86400' } });
}
