// The same way in as the assistants have, as a plain API for shortcuts and scripts: POST sends, GET reads.
// The key goes in the Authorization header only. public/openapi.json describes it.
import { json } from './_sarvam.js';
import { callerOf, bodyOf } from './_door.js';
import { receive, familyNews } from './_inbox.js';
import { VIAS } from '../src/core/homelog.js';

export const SENDS = ['text', 'to', 'id', 'via'];

export const newsApi = ({ env = process.env, send, ...tools } = {}) => async function (request) {
  try {
    const { redis, who, stop } = await callerOf(request, { env, send });
    if (stop) return stop;
    if (request.method === 'GET') return json({ news: await familyNews(redis, who, tools.now?.()) });
    if (request.method !== 'POST') return json({ error: 'use GET or POST' }, 405);
    const body = await bodyOf(request);
    if (body === undefined) return json({ error: 'too big' }, 413);
    if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).every(k => SENDS.includes(k))) return json({ error: `send JSON with only: ${SENDS.join(', ')}` }, 400);
    const { text, to, id, via = 'shortcut' } = body;
    if (!VIAS.includes(via)) return json({ error: `via is one of: ${VIAS.join(', ')}` }, 400);
    const { code = 200, ...answer } = await receive({ redis, who, text, to, id, via }, tools);
    return json(answer, code);
  } catch { return json({ error: 'resting' }, 503); }
};
export const GET = newsApi(), POST = GET;
