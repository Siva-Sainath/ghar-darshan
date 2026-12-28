// Speech in any of 23 languages to words, with Saaras; or, for the family's news, with Dictate. The body is the recording itself, up to 30 seconds.
import { guard } from './_guard.js';
import { sarvam, json } from './_sarvam.js';

export async function POST(request) {
  const stop = guard(request, 'hear', 60);
  if (stop) return stop;
  const type = (request.headers.get('content-type') ?? 'audio/webm').split(';')[0].trim().toLowerCase();
  // Saaras goes by the file's ending: an iPhone's mp4 sound is an .m4a.
  const ending = { 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/wave': 'wav', 'audio/x-wav': 'wav' }[type] ?? type.split('/')[1] ?? 'webm';
  const audio = await request.arrayBuffer();
  if (!audio.byteLength || audio.byteLength > 2_000_000) return json({ error: 'recording is empty or too long' }, 400);
  // Something to tell the family: Dictate writes what the person meant, without the ums, and spells the family's names.
  const names = namesIn(request.headers.get('x-names'));
  if (names) {
    const form = new FormData();
    form.set('file', new Blob([audio], { type }), `said.${ending}`);
    if (names.length) form.set('vocabulary', JSON.stringify(names.map(word => ({ word }))));
    const { data } = await sarvam('/v2/dictate', { method: 'POST', body: form }, .3);
    if (data?.text?.trim()) return json({ text: data.text.trim(), tongue: (data.language_code ?? 'en').split('-')[0].replace(/^or$/, 'od'), by: 'Dictate' });
    // If that fails, Saaras still writes down every word.
  }
  // Saaras works out the language itself. For anything but English we also ask what it means in English, because
  // the home's own buttons are in English. The words that were said are always kept.
  const listen = mode => {
    const form = new FormData();
    form.set('file', new Blob([audio], { type }), `said.${ending}`);
    form.set('model', 'saaras:v4');
    form.set('language_code', 'unknown');
    form.set('mode', mode);
    // The family's names, so Saaras listens out for them too.
    if (names?.length) form.set('keyterms', JSON.stringify(names.slice(0, 50)));
    return sarvam('/speech-to-text', { method: 'POST', body: form }, .3);
  };
  const { data, error } = await listen('transcribe');
  if (error) return error;
  const tongue = (data.language_code ?? 'en').split('-')[0], text = data.transcript ?? '';
  if (tongue === 'en' || !text.trim()) return json({ text, tongue: 'en', english: text, by: 'Saaras' });
  const english = await listen('translate');
  return json({ text, tongue, english: english.data?.transcript ?? '', by: 'Saaras' });
}

// The family's names, sent along so they are spelled right. null when this is not for the family.
function namesIn(header) {
  if (header === null) return null;
  try { const list = JSON.parse(decodeURIComponent(header)); return Array.isArray(list) ? list.filter(n => typeof n === 'string' && n.trim() && n.length <= 40).slice(0, 40) : []; } catch { return []; }
}
