// Can Sarvam pick the right action from how people really talk? Prism against 105B on the same sentences.
// Run from app/: node --env-file=.env.local scripts/route-test.mjs
import { readFileSync } from 'node:fs';
const { actions } = JSON.parse(readFileSync('src/data/actions.json'));
const criteria = Object.fromEntries(Object.entries(actions).map(([k, v]) => [k, v.means]));
const HELD_OUT = `news|catch me up
news|did Rohan reach okay
radio|I will only listen while I walk
newspaper|show me the old news from March
year|what all did we do this year
share|I passed my driving test
share|we reached Jaipur
react|clap for him
gift|keep a kulfi for Poo
support|Dadi is unwell, send her my love
cooking|my kheer is not getting thick
advice|help me decide about this job offer
call|I want to speak with my brother
who|is Dad still up
comfort|you are speaking too fast
cannot|book me a cab
cannot|who won the match yesterday
home|enough, go back`.split('\n').map(l => l.split('|'));
const CASES = `news|what did I miss
news|arre batao na ghar pe kya chal raha hai
news|is everyone okay back home
news|put it on beta
radio|just tell me, my eyes are tired
radio|switch on the radio
quiet|Dad is sleeping, show it without sound
newspaper|what happened last Tuesday
newspaper|I want to read the paper
year|show me all our trips
year|I miss last Diwali, show me that time
share|tell everyone I got the job
share|burnt the dal today yaar
share|I reached office safely
react|haha scold him properly
react|so proud of her
gift|send Dadi some mithai from me
gift|hide a surprise for Krish
support|tell Rohan I am with him
support|wish Anjali well for tomorrow
cooking|how does Maa make that rajma
cooking|I am about to put the tadka
advice|I have an interview and I am nervous
advice|should I take this loan
call|can I ring Dadi now
call|I want to hear Maa's voice
call|is it too late to phone papa
who|who is awake at this hour
who|where is Anjali
activity|let us light a diya for Dada
activity|anyone up for carrom
decorate|put a rangoli near the door
comfort|slow down I cannot follow
comfort|the letters are too small for me
home|bas, close it
home|go back
cannot|order me a pizza
cannot|send five thousand rupees to Rohan
cannot|play an old Kishore Kumar song
cannot|what is the weather in London
cannot|what medicine should Dadi take for her knee
cannot|read my WhatsApp messages
cannot|book a train ticket to Agra
unclear|hmm
unclear|that thing, you know
share|Maa I made your dal
who|is anyone there
news|anything new about Poo`.split('\n').map(l => l.split('|'));
const post = async (path, body) => {
  const t = Date.now();
  const res = await fetch(`https://api.sarvam.ai${path}`, { method: 'POST', signal: AbortSignal.timeout(30_000), headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  return { out: await res.json(), ms: Date.now() - t };
};
const ASK = 'A family member is speaking to a shared family home app. Which one action do they want?';
const MODELS = {
  prism: async said => { const { out, ms } = await post('/v2/systemone', { model: 'sarvam-prism', state: said, questions: { a: { type: 'choice', instructions: ASK, criteria } } });
    const a = out.answers.a; return { pick: a.choice, sure: a.probabilities[a.choice], ms, tokens: out.usage?.prompt_tokens ?? out.usage?.input_tokens }; },
  '105b-conversations': async said => { const { out, ms } = await post('/v2/chat/completions', { model: 'sarvam-105b-conversations', temperature: 0, max_tokens: 12,
      messages: [{ role: 'system', content: `${ASK} Reply with only the action name.\n${Object.entries(criteria).map(([k, v]) => `${k}: ${v}`).join('\n')}` }, { role: 'user', content: said }] });
    return { pick: out.choices[0].message.content.toLowerCase().match(/[a-z]+/)?.[0], sure: 1, ms }; },
};
for (const [name, run, set, label] of [['prism', MODELS.prism, CASES, 'first 48'], ['prism', MODELS.prism, HELD_OUT, 'new sentences']]) {
  const rows = [], failed = [], queue = [...set];
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) { const [want, said] = queue.shift(); await run(said).then(r => rows.push({ want, said, ...r })).catch(e => failed.push(e.message)); } }));
  const right = rows.filter(r => r.pick === r.want), ms = rows.map(r => r.ms).sort((a, b) => a - b);
  console.log(`\n== ${name}, ${label}: ${right.length}/${rows.length} right, median ${ms[ms.length >> 1]} ms, slowest ${ms.at(-1)} ms, ${failed.length} failed ${failed[0] ?? ''}`);
  for (const r of rows.filter(r => r.pick !== r.want)) console.log(`   "${r.said}" wanted ${r.want}, got ${r.pick} (${r.sure.toFixed(2)})`);
  if (name === 'prism') for (const cut of [.5, .7, .9]) { const sure = rows.filter(r => r.sure >= cut); console.log(`   sure >= ${cut}: ${sure.length} answered, ${sure.filter(r => r.pick === r.want).length} right`); }
}
