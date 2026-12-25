// Words to a voice, with Bulbul. Used only for lines that were not recorded ahead of time.
import { guard } from './_guard.js';
import { sarvam, json } from './_sarvam.js';
import { TONGUES } from '../src/core/tongues.js';
import cast from '../src/voice/cast.json' with { type: 'json' };

export async function POST(request) {
  const stop = guard(request, 'speak', 120);
  if (stop) return stop;
  const { text, role, tongue } = await request.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim() || text.length > 500) return json({ error: 'say something short' }, 400);
  const other = tongue && tongue !== 'en' ? TONGUES[tongue] : null;
  const speaker = other ? other.voice : cast.family[role] ?? (typeof cast[role] === 'string' && role !== 'model' ? cast[role] : cast.tara);
  const { data, error } = await sarvam('/text-to-speech', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: text.trim(), speaker, model: cast.model, language_code: other?.code ?? 'en-IN', output_audio_codec: 'mp3', speech_sample_rate: 24000 }) }, text.length * .002 + .01);
  if (error) return error;
  return new Response(Buffer.from(data.audios[0], 'base64'), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=86400' } });
}
