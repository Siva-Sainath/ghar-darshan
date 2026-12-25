// Speech in any of 23 languages to words, with Saaras. The body is the recording itself, up to 30 seconds.
import { sarvam, json } from './_sarvam.js';

export async function POST(request) {
  const type = (request.headers.get('content-type') ?? 'audio/webm').split(';')[0];
  const audio = await request.arrayBuffer();
  if (!audio.byteLength || audio.byteLength > 2_000_000) return json({ error: 'recording is empty or too long' }, 400);
  // Saaras works out the language itself. For anything but English we also ask what it means in English, because
  // the home's own buttons are in English. The words that were said are always kept.
  const listen = mode => {
    const form = new FormData();
    form.set('file', new Blob([audio], { type }), `said.${type.split('/')[1] ?? 'webm'}`);
    form.set('model', 'saaras:v4');
    form.set('language_code', 'unknown');
    form.set('mode', mode);
    return sarvam('/speech-to-text', { method: 'POST', body: form });
  };
  const { data, error } = await listen('transcribe');
  if (error) return error;
  const tongue = (data.language_code ?? 'en').split('-')[0], text = data.transcript ?? '';
  if (tongue === 'en' || !text.trim()) return json({ text, tongue: 'en', english: text });
  const english = await listen('translate');
  return json({ text, tongue, english: english.data?.transcript ?? '' });
}
