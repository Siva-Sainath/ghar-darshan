// What someone said, in another language, still in their own voice. Sarvam 105B puts the words across, then Sarvam's
// voice cloning says them, using only the recording of this one message. No voice is saved to use again, and it is
// made only for a message whose sender ticked the box.
import { guard } from './_guard.js';
import { sarvam, chat, json } from './_sarvam.js';
import { startDub, dubState } from './_dub.js';
import { TONGUES, digitsIn, wellWritten, plainEnglish } from '../src/core/tongues.js';

const PICKLE = /ఆవకాయ|అవకాయ|పచ్చడి|अचार|ஊறுகா|അച്ചാർ|ಉಪ್ಪಿನಕಾಯಿ|ਅਚਾਰ|અથાણ|আচার|ଆଚାର|avakaya|achaar|pickle/i;
const CHECK = `A is what someone said to their family. B is a translation of it that will be spoken in their own voice.
extra: anything B says that A does not say. Write none if there is none.
missing: anything that happened in A and is not in B. Write none if there is none.
wrong: true if extra or missing is not none, if a different person does something, or if a food, animal, plant or number became a different one. Pet names, politeness and word order may differ.`;

const RULES = (name, said) => `Put what this person said to their family into ${name}, the way ${name} speakers talk at home. They are speaking, so keep "I" and "we" as they said it.
Say exactly the same things, with the same names and numbers. Add nothing and leave nothing out. Translate the meaning; never spell the original's sounds in another script. Write numbers as digits.
${PICKLE.test(said) ? 'The pickle they speak of was made at home, not planted or merely set down. Name it once, by one name. ' : ''}Keep the names of dishes, and pick one word for each thing: never two joined by a slash or by "or".
When they call to someone (Ammamma, Nani, Dadi, Achan, Bebe and the like), keep that very word, written by its sound. It never becomes another relative, such as mother, and never becomes an exclamation such as "Oh my".
Calling a younger person nanna, kanna, amma, beta or raja is a pet name. Put it as a pet name too, such as "dear", never as father or mother.`;

// { clip: a WAV data address, text: the words in it, to, she, agreed: true } gives { text, audio }.
// A whole video in somebody else's language is Content Studio's work: see _dub.js. It shares this file because the free
// plan allows twelve functions, and they are all used.
const isDub = request => /[?&]as=dub\b/.test(request.url ?? '');
export const GET = request => (isDub(request) ? dubState(request) : json({ error: 'not here' }, 404));
export async function POST(request) {
  if (isDub(request)) return startDub(request);
  const stop = guard(request, 'own', 6);
  if (stop) return stop;
  const { clip, text, to, she, agreed } = await request.json().catch(() => ({}));
  if (agreed !== true) return json({ error: 'only with a yes from the person speaking' }, 403);
  const sound = /^data:audio\/wav;base64,([A-Za-z0-9+/=]+)$/.exec(typeof clip === 'string' ? clip : '')?.[1];
  if (!sound || sound.length > 900_000 || typeof text !== 'string' || !text.trim() || text.length > 600 || !TONGUES[to]) return json({ error: 'a short recording and its words, please' }, 400);
  let said = null, why = 'no words';
  // The whole request has 45 seconds, and the voice still has to be made, so no new attempt starts late.
  const began = Date.now();
  for (let go = 0; go < 3 && !said && Date.now() - began < 14_000; go++) {
    const out = (await chat(RULES(TONGUES[to].name, text), `${typeof she === 'boolean' ? `The speaker is a ${she ? 'woman' : 'man'}.\n` : ''}They said: ${text.trim()}`, { said: { type: 'string' } }, 600))?.said?.trim().replace(/^(.{12,}?)\s+\1$/s, '$1');
    // The same numbers, in the right letters, or not at all.
    if (!out) continue;
    if (!(out.length <= 900 && !out.includes('/') && (to === 'en' ? plainEnglish(out) : wellWritten(out, to)) && digitsIn(text).every(n => digitsIn(out).includes(n)))) { why = 'letters or numbers'; continue; }
    // Someone who has not seen the first answer compares the two. Nothing is put in anyone's mouth.
    const check = await chat(CHECK, `A: ${text.trim()}\nB: ${out}`, { extra: { type: 'string' }, missing: { type: 'string' }, wrong: { type: 'boolean' } }, 200);
    if (check?.wrong === false) said = out;
    else why = check ? 'changed the meaning' : 'could not be checked';
  }
  if (!said) return json({ error: 'could not say it truthfully', why }, 502);
  const form = new FormData();
  form.set('ref_audio', new Blob([Buffer.from(sound, 'base64')], { type: 'audio/wav' }), 'said.wav');
  form.set('text', said);
  form.set('language_code', TONGUES[to].code);
  form.set('output_audio_codec', 'mp3');
  // A phone in a kitchen is noisy.
  form.set('remove_background_noise', 'true');
  const { data, error } = await sarvam('/voices/clone', { method: 'POST', body: form }, said.length * .002 + .01);
  if (error) return error;
  return json({ text: said, audio: data.audio_b64 ?? data.audio });
}
