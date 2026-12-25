// Words to a voice, with Bulbul. Used only for lines that were not recorded ahead of time.
import { sarvam, json } from './_sarvam.js';
import cast from '../src/voice/cast.json' with { type: 'json' };

export async function POST(request) {
  const { text, role } = await request.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim() || text.length > 300) return json({ error: 'say something short' }, 400);
  const speaker = cast.family[role] ?? (typeof cast[role] === 'string' && role !== 'model' ? cast[role] : cast.tara);
  const { data, error } = await sarvam('/text-to-speech', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: text.trim(), speaker, model: cast.model, language_code: 'en-IN', output_audio_codec: 'mp3', speech_sample_rate: 24000 }) });
  if (error) return error;
  return new Response(Buffer.from(data.audios[0], 'base64'), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=86400' } });
}
