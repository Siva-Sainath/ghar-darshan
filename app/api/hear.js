// Speech to words, with Saaras. The body is the recording itself, up to 30 seconds.
import { sarvam, json } from './_sarvam.js';

export async function POST(request) {
  const type = (request.headers.get('content-type') ?? 'audio/webm').split(';')[0];
  const audio = await request.arrayBuffer();
  if (!audio.byteLength || audio.byteLength > 2_000_000) return json({ error: 'recording is empty or too long' }, 400);
  const form = new FormData();
  form.set('file', new Blob([audio], { type }), `said.${type.split('/')[1] ?? 'webm'}`);
  form.set('model', 'saaras:v4');
  form.set('language_code', 'en-IN');
  const { data, error } = await sarvam('/speech-to-text', { method: 'POST', body: form });
  return error ?? json({ text: data.transcript });
}
