// Stands in for api.sarvam.ai inside the dev server, so the real app/api/*.js run end to end with no key and no spend.
// Every call is checked for the key header and written down. It proves our wiring, never the quality of Sarvam's answers.
import { readFileSync, readdirSync } from 'node:fs';

const audioDir = new URL('../public/audio/', import.meta.url);
const mp3 = readFileSync(new URL(readdirSync(audioDir).find(f => f.startsWith('en-end')), audioDir)).toString('base64');
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

// One plain news line in each script the app can be asked for. No digits, no names, so the app's own checks pass.
const LINES = { Hindi: 'घर पर आम का अचार बना।', Telugu: 'ఇంట్లో మామిడికాయ పచ్చడి పెట్టారు.', Tamil: 'வீட்டில் மாங்காய் ஊறுகாய் செய்தார்கள்.', Malayalam: 'വീട്ടിൽ മാങ്ങ അച്ചാർ ഉണ്ടാക്കി.', Kannada: 'ಮನೆಯಲ್ಲಿ ಮಾವಿನ ಉಪ್ಪಿನಕಾಯಿ ಮಾಡಿದರು.', Marathi: 'घरी आंब्याचे लोणचे केले.', Gujarati: 'ઘરે કેરીનું અથાણું બનાવ્યું.', Punjabi: 'ਘਰ ਅੰਬ ਦਾ ਅਚਾਰ ਪਾਇਆ।', Bengali: 'বাড়িতে আমের আচার হল।', Odia: 'ଘରେ ଆମ୍ବ ଆଚାର ହେଲା।' };
const CODES = { 'hi-IN': 'Hindi', 'te-IN': 'Telugu', 'ta-IN': 'Tamil', 'ml-IN': 'Malayalam', 'kn-IN': 'Kannada', 'mr-IN': 'Marathi', 'gu-IN': 'Gujarati', 'pa-IN': 'Punjabi', 'bn-IN': 'Bengali', 'od-IN': 'Odia' };
export const HEARD = 'I made mango pickle today';
const ACTIONS = [[/quiet/i, 'quiet'], [/cook/i, 'cooking'], [/free|awake/i, 'who'], [/radio/i, 'radio'], [/news|missed/i, 'news'], [/call/i, 'call'], [/made|got|today/i, 'share']];

function answer(body) {
  const [system, user] = body.messages.map(m => m.content);
  const keys = Object.keys(body.response_format?.json_schema?.schema?.properties ?? {});
  if (!keys.length) return 'Add a little water. Then simmer it for two minutes.';
  const out = {};
  // The brain: the same plain words as the Prism stand-in, plus who and where.
  if (keys.includes('do')) {
    const action = /grandmother|kitchen/i.test(user) && /ring|phone|speak/i.test(user) ? 'call' : ACTIONS.find(([r]) => r.test(user))?.[1] ?? 'unclear';
    return JSON.stringify({ do: action, then: 'none', person: /grandmother/i.test(user) ? 'dadi' : 'none', then_person: 'none', room: 'none', reaction: 'none', change: 'none', reply: 'Here you go.' });
  }
  if (keys.includes('means')) {
    const who = /Speaker: (.+)/.exec(user)?.[1] ?? 'Someone';
    Object.assign(out, { means: `${who} made mango pickle today.`, news: true, unkind: false, famous: 'none', private: false });
  } else if (keys.includes('headline')) {
    const lang = /news item into (\w+)/.exec(system)?.[1];
    const who = /^Person: ([^\n(]+)/.exec(user)?.[1]?.trim();
    const means = /\nMessage: (.+)/.exec(user)?.[1];
    Object.assign(out, lang ? { headline: LINES[lang], anchor: LINES[lang], ask: LINES[lang] }
      : { headline: `${who} made mango pickle`, anchor: means, ask: `Call ${who} and ask about it.` });
  } else if (keys.includes('said')) {
    const lang = /into (\w+), the way/.exec(system)?.[1];
    out.said = LINES[lang] ?? 'I made mango pickle today.';
  } else if (keys.includes('question')) out.question = 'Was it mango or lime?';
  else if (keys.includes('english')) out.english = 'Mango pickle was made at home today.';
  for (const k of keys) if (!(k in out)) out[k] = k === 'wrong' ? false : 'none';
  return JSON.stringify(out);
}

export const PRODUCTS = {
  '/speech-to-text': 'Saaras', '/v2/dictate': 'Dictate', '/voices/clone': 'Voice cloning', '/translate': 'Mayura',
  '/v2/chat/completions': 'Sarvam 105B', '/v1/chat/completions': 'Sarvam 105B', '/text-to-speech': 'Bulbul', '/v2/systemone': 'Sarvam Prism', '/doc-ai/v1/job': 'Document AI', '/dubbing/jobs': 'Content Studio',
};
export const productOf = path => PRODUCTS[Object.keys(PRODUCTS).find(p => path.startsWith(p))] ?? `unknown ${path}`;

// Wraps fetch. `log` collects { product, path, request }. `live: true` passes through to the real Sarvam and only writes down.
export function installSarvam(log, { live = false, fail = () => false } = {}) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(url instanceof Request ? url.url : url);
    if (u.hostname !== 'api.sarvam.ai') return real(url, init);
    // The upload goes to storage, which never sees the key.
    if (u.pathname === '/stand-in-upload') return new Response('', { status: init.headers?.['api-subscription-key'] ? 403 : 201 });
    const path = u.pathname, product = productOf(path);
    const form = init.body instanceof FormData ? init.body : null;
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : null;
    // Token Factory serves more than one model on the same address.
    const made = body?.model?.startsWith('deepseek') ? 'DeepSeek' : product;
    const request = form ? Object.fromEntries([...form].map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 120) : `file ${v.size} bytes`])) : body && JSON.parse(JSON.stringify(body, (k, v) => (typeof v === 'string' && v.length > 2000 ? `${v.slice(0, 2000)}…` : v)));
    const entry = { product: made, path, request, keyed: Boolean(init.headers?.['api-subscription-key']) };
    log.push(entry);
    if (live) { const res = await real(url, init); entry.status = res.status; return res; }
    if (fail(product)) { entry.status = 500; return json({ error: 'planted failure' }, 500); }
    entry.status = 200;
    if (!entry.keyed) { entry.status = 403; return json({ error: 'no key' }, 403); }
    if (path === '/speech-to-text') return json({ transcript: HEARD, language_code: 'en-IN' });
    if (path === '/v2/dictate') return json({ text: HEARD, language_code: 'en-IN' });
    if (path === '/voices/clone') return json({ audio_b64: mp3 });
    if (path === '/text-to-speech') return json({ audios: [mp3] });
    if (path === '/translate') return json({ translated_text: body.output_script === 'roman' ? 'Khaana khaya?' : LINES[CODES[body.target_language_code]] });
    if (path.endsWith('/chat/completions')) return json({ choices: [{ message: { content: answer(body) } }] });
    if (path === '/v2/systemone') {
      const choice = ACTIONS.find(([r]) => r.test(body.state))?.[1] ?? 'unclear';
      return json({ answers: { a: { choice, probabilities: { [choice]: 0.93 } } } });
    }
    if (path === '/doc-ai/v1/job/parse') return json({ job_id: 'fake-1', status: 'completed' });
    if (path.endsWith('/results')) return json({ documents: [{ pages: [{ blocks: [{ reading_order: 1, layout_tag: 'paragraph', text: 'आम का अचार: नमक, मिर्च और धूप।' }] }] }] });
    if (path === '/dubbing/jobs') return json({ status: 'success', data: { job_id: 'dub-fake-1', upload_url: 'https://api.sarvam.ai/stand-in-upload' } });
    if (/^\/dubbing\/jobs\/[^/]+\/start$/.test(path)) return json({ status: 'success', data: { status: 'queued' } });
    if (path.endsWith('/live-status')) return json({ data: log.filter(x => x.path === path).length > 1 ? { status: 'completed', progress: 98 } : { status: 'in_progress', progress: 40, current_step_label: 'Translating' } });
    if (path.endsWith('/export-status')) return json({ data: { exports: [{ export_type: 'video', target_language: 'hi-IN', status: 'completed', download_url: 'https://files.example/hello.mp4' }] } });
    return json({ error: `the stand-in has no ${path}` }, 404);
  };
  return () => { globalThis.fetch = real; };
}
