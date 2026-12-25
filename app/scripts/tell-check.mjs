// Asks the real Sarvam to tell a set of messages in several languages, and prints what came back. Run: node --env-file=.env.local scripts/tell-check.mjs
import { POST } from '../api/write.js';
import { chat } from '../api/_sarvam.js';
import { callsFor } from '../src/core/homewords.js';
import { same } from '../src/core/telling.js';
const SAID = [
  ['Nani', true, 'ఈరోజు ఆవకాయ పెట్టాను. 12 సీసాలు నిండాయి. రవి వస్తే 2 సీసాలు తీసుకెళ్ళమని చెప్పండి.'],
  ['Dadi', true, 'आज छत पर पापड़ सुखाए थे। बंदर आकर सारे ले गया। अब कल फिर से बनाऊंगी।'],
  ['Achan', false, 'ഇന്ന് വള്ളത്തിൽ ബാങ്കിൽ പോയി. ബാങ്ക് അടച്ചിരുന്നു.'],
  ['Bebe', true, 'ਅੱਜ ਮੱਝ ਨੇ ਕੱਟੀ ਦਿੱਤੀ। ਮੈਂ ਉਹਦਾ ਨਾਂ ਟੋਰਾਂਟੋ ਰੱਖਿਆ।'],
  ['Amma', true, 'aaj maine pehli baar online recharge kiya, 299 ka, bina kisi ki madad ke'],
  ['Mavayya', false, 'నిన్న డాక్టర్ దగ్గరికి వెళ్ళాను. షుగర్ కొంచెం ఎక్కువ ఉందన్నారు.'],
  ['Didi', true, 'खाना खा लिया क्या?'],
  ['Chacha', false, 'वो पड़ोसी तो एक नंबर का कमीना है'],
];
const tongues = (process.argv[2] ?? 'hi,te,ta,ml,pa').split(',');
const post = body => POST(new Request('http://x/', { method: 'POST', body: JSON.stringify(body) })).then(r => r.json());

// Mistakes Sarvam really made while this was being built. The check has to catch them.
const calf = { headline: 'Bebe names a new calf Toronto', anchor: 'The buffalo had a calf today. Bebe named the calf Toronto.' };
const papad = { headline: 'A monkey takes Dadi’s papad', anchor: 'Dadi dried papad on the roof today. A monkey took it all. She’s making it again tomorrow.' };
const WRONG = [
  [calf, { headline: 'बेबे ने भैंस का बच्चा पैदा किया।', anchor: 'बेबे ने आज भैंस का बच्चा पैदा किया। बेबे ने उसका नाम टोरंटो रखा।' }],
  [papad, { headline: 'தாத்தா பாப்பட் உலர்த்தினார்', anchor: 'தாத்தா இன்று கூரையில் பாப்பட் உலர்த்தினார். குரங்குகள் வந்து எல்லாம் எடுத்துக்கொண்டன. அவர் நாளை மீண்டும் செய்வார்.' }],
  [papad, { headline: 'दादी ने बंदर के पापड़ ले लिए', anchor: 'आज छत पर बंदर ने पापड़ सुखाए। दादी आकर सारे ले गईं। दादी कल फिर बनाएंगी।' }],
  [calf, { headline: 'బేబే దూడను అమ్మేసింది', anchor: 'ఈరోజు గేదెకు దూడ పుట్టింది. బేబే ఆ దూడను టొరంటోలో అమ్మేసింది.' }],
];
let good = 0, all = 0;
for (const [sender, she, text] of SAID) {
  const t = Date.now(), first = await post({ sender, she, text }), took = Date.now() - t;
  const { headline, anchor, ask } = first;
  const lines = [`\n${sender}: ${text}\n  means: ${first.means ?? '-'}  ${first.refused ? `REFUSED ${first.refused}` : first.news ? '' : 'NOT NEWS'}${first.sensitive ? ' PRIVATE' : ''} (${took} ms)`];
  if (first.news) lines.push(`  en: ${first.unsure ? 'NOT SURE' : `${headline} | ${anchor} | ${ask}`}`);
  if (anchor) for (const [to, o] of await Promise.all(tongues.map(async to => [to, await post({ sender, she, text, item: { headline, anchor, ask }, to, calls: callsFor({ tree: {}, viewer: 'x', people: [{ id: 's', name: sender }], text: anchor, to }) })]))) {
    all++; if (o.anchor) good++;
    lines.push(`  ${to}: ${o.anchor ? `${o.headline} | ${o.anchor} | ${o.ask}` : 'NOT SURE, so it stays in English'}`);
  }
  console.log(lines.join('\n'));
}
console.log(`\n${good} of ${all} told and checked.`);
const caught = await Promise.all(WRONG.flatMap(w => [w, w, w]).map(([a, b]) => same(chat, a, b)));
console.log(`${caught.filter(ok => !ok).length} of ${caught.length} planted mistakes caught.`);
