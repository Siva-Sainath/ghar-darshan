// Is Sarvam really answering on the live site? Calls each road once from the page itself, with a handful of real
// sentences, and prints who answered. It spends real credits (about two dozen calls), so run it sparingly.
// Run from app/: node scripts/check-live.mjs [site]
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { homeFor } from '../src/voice/ask.js';

const SITE = process.argv[2] ?? 'https://ghar-darshan.vercel.app';
const family = JSON.parse(readFileSync(new URL('../src/data/raichand.json', import.meta.url)));
const home = homeFor(family.people, 'rahul');
const SPOKEN = [['en', 'The dog tore the sofa.'], ['hi', 'कुत्ते ने सोफ़ा फाड़ दिया।'], ['te', 'కుక్క సోఫాను చింపేసింది.'], ['ta', 'நாய் சோபாவைக் கிழித்துவிட்டது.']];
const TYPED = ['I miss home food', 'leave a surprise for Dadi', 'send news from my assistant'];

const browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
const page = await browser.newPage();
await page.goto(SITE);
const call = (path, body, extra = {}) => page.evaluate(async ({ path, body, extra }) => {
  const began = Date.now();
  const audio = extra.audio && Uint8Array.from(atob(extra.audio), c => c.charCodeAt(0));
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': audio ? 'audio/mpeg' : 'application/json', ...extra.headers }, body: audio ?? JSON.stringify(body) });
  const type = res.headers.get('content-type') ?? '';
  if (type.startsWith('audio')) {
    const bytes = new Uint8Array(await res.arrayBuffer());
    let text = ''; for (const b of bytes) text += String.fromCharCode(b);
    return { status: res.status, ms: Date.now() - began, audio: btoa(text) };
  }
  return { status: res.status, ms: Date.now() - began, out: await res.json().catch(() => null) };
}, { path, body, extra });
const show = (what, r, more) => console.log(`${r.status === 200 ? 'ok  ' : 'FAIL'} ${what}: ${r.status}, ${r.ms} ms, ${more(r.out ?? {}) ?? ''}${r.status === 200 ? '' : JSON.stringify(r.out)}`);
const brain = o => `${o.by ?? '?'}${o.api ? ` ${o.api}` : ''} -> ${o.action}${o.reply ? ` “${o.reply}”` : ''}${o.why ? ` (${o.why})` : ''}`;

for (const [tongue, line] of SPOKEN) {
  const spoken = await call('/api/speak', { text: line, role: 'tara', tongue });
  show(`Bulbul ${tongue}`, spoken, () => spoken.audio && `${Math.round(spoken.audio.length * .75 / 1024)} KB`);
  if (!spoken.audio) continue;
  const heard = await call('/api/hear', null, { audio: spoken.audio, headers: { 'x-names': encodeURIComponent(JSON.stringify(family.people.map(p => p.name))) } });
  show(`Hear ${tongue}`, heard, o => `${o.by}: ${o.text}`);
  const text = heard.out?.english || heard.out?.text;
  if (!text) continue;
  show(`Brain ${tongue}`, await call('/api/route', { ...home, text, said: heard.out.text, tongue }), brain);
}
for (const text of TYPED) show(`Brain "${text}"`, await call('/api/route', { ...home, text, said: text, tongue: 'en' }), brain);
show('Reader (news)', await call('/api/write', { text: SPOKEN[1][1], sender: 'Rahul', she: false, names: family.people.map(p => p.name) }), o => `${o.headline} | ${o.anchor} | means: ${o.means}`);
show('Mayura', await call('/api/phrase', { text: 'The dog tore the sofa.', to: 'hi' }), o => o.text);
await browser.close();
