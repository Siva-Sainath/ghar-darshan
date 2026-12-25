// A photo of a letter or a recipe to its words, with Document AI. Then what it says in plain English, with Sarvam 105B.
import { sarvam, chat, json } from './_sarvam.js';
import { TONGUES, tongueOf } from '../src/core/tongues.js';

const DONE = ['completed', 'partially_completed'], OVER = [...DONE, 'failed', 'rejected'];
const PICTURE = /image|photo|chart|diagram|advert|page-number|folio/;
const MEANS = `You are given an old family letter, note or recipe, as read from a photo. Some words may be misread.
english: its translation into plain English that someone who knows no Indian language can follow. Translate the meaning; never write the original's sounds in English letters. Write it in the same order and in the writer's own voice. Keep names, numbers and the names of dishes. If a word makes no sense, leave it out. Add nothing.`;

// { photo: a data address of a JPEG or PNG, tongue: 'en' when it is written in English } gives { text, tongue, english }.
export async function POST(request) {
  const { photo, tongue } = await request.json().catch(() => ({}));
  const [, type, data] = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(typeof photo === 'string' ? photo : '') ?? [];
  if (!data || data.length > 4_000_000) return json({ error: 'one photo of the page, please' }, 400);
  const form = new FormData();
  form.set('file', new Blob([Buffer.from(data, 'base64')], { type }), `page.${type.split('/')[1]}`);
  form.set('content_type', 'mixed');
  form.set('output_format', 'json');
  if (TONGUES[tongue]) form.set('language', TONGUES[tongue].code);
  const { data: job, error } = await sarvam('/doc-ai/v1/job/parse', { method: 'POST', body: form });
  if (error) return error;
  let status = job.status;
  for (const until = Date.now() + 40_000; !OVER.includes(status) && Date.now() < until;) {
    await new Promise(go => setTimeout(go, 1500));
    status = (await sarvam(`/doc-ai/v1/job/${job.job_id}/status`, {})).data?.status ?? status;
  }
  if (!DONE.includes(status)) return json({ error: 'the page could not be read' }, 502);
  const { data: out, error: lost } = await sarvam(`/doc-ai/v1/job/${job.job_id}/results`, {});
  if (lost) return lost;
  const pages = out.documents?.flatMap(d => d.pages ?? []) ?? [];
  const text = pages.flatMap(p => [...(p.blocks ?? [])].sort((a, b) => a.reading_order - b.reading_order))
    .filter(b => !PICTURE.test(b.layout_tag ?? '')).map(b => b.text?.replace(/<[^>]+>/g, ' ').replace(/[*#_]+/g, '').replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, 1500);
  if (!text) return json({ text: '' });
  const is = scriptOf(text) ?? tongueOf(tongue);
  const english = is === 'en' ? text : (await chat(MEANS, text, { english: { type: 'string' } }, 900))?.english?.trim() ?? '';
  return json({ text, tongue: is, english });
}

// Which language to read it out in, from its letters. Hindi and Marathi share theirs, so it is only a good guess.
function scriptOf(text) {
  const found = Object.entries(TONGUES).filter(([, t]) => t.script).map(([id, t]) => [id, (text.match(new RegExp(`\\p{Script=${t.script}}`, 'gu')) ?? []).length]).sort((a, b) => b[1] - a[1])[0];
  return found?.[1] > 3 ? found[0] : 'en';
}
