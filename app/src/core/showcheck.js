// The big show's words in another language: which lines there are, what must survive the translation, and how the
// missing ones are asked for. Used by the tests and the scripts, not by the app. Pure.
import { plainDigits, wellWritten } from './tongues.js';

// Every line of the show in order: part id, place in the part, and the English. `spoken` lines need a recording.
export function linesOf(script) {
  const parts = script.parts.flatMap(p => [p, p.instead]).filter(Boolean);
  return [...parts.flatMap(p => p.beats.map((b, i) => ({ id: p.id, i, by: b.by, english: b.text, spoken: p.kind !== 'cold' }))),
    { id: 'end', i: 0, by: script.end.by, english: script.end.text, spoken: true }];
}

// Numbers that must still be there: as digits, or as one of these words or the start of one. "one" is left out, since
// it is seldom a count.
const NUMBER_WORDS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'];
const AT = [2, 3, 4, 6, 7, 9, 10, 11, 14];
const forms = list => Object.fromEntries(list.split(' ').map((f, i) => [AT[i], f.split('|')]));
export const NUMBERS = {
  hi: forms('दो तीन चार छह|छः|छठ सात नौ दस ग्यारह चौदह'),
  mr: forms('दोन तीन चार सहा सात नऊ|नव दहा अकरा चौदा'),
  bn: forms('দুই|দুটো|দুটি|দু তিন চার ছয়|ছ|ষষ্ঠ সাত নয়|নটা|ন’টা|নবম দশ এগার চোদ্দ|চৌদ্দ'),
  ta: forms('இரண்ட|ரெண்ட மூன்ற|மூணு|மூன்றா நான்க|நாலு|நாலா ஆறு|ஆறா ஏழ ஒன்பத பத்த பதினொ|பதினோ பதினான்க|பதினாலு|பதினாலா'),
  te: forms('రెండు|రెండ మూడ నాలుగ ఆరు|ఆరవ ఏడ తొమ్మిద పద|పది పదకొండ పద్నాలుగ|పధ్నాలుగ'),
  kn: forms('ಎರಡ ಮೂರ ನಾಲ್ಕ ಆರ ಏಳ ಒಂಬತ್ತ ಹತ್ತ ಹನ್ನೊಂದ ಹದಿನಾಲ್ಕ'),
  ml: forms('രണ്ട മൂന്ന നാല ആറ ഏഴ ഒമ്പത|ഒൻപത പത്ത പതിനൊന്ന പതിനാല'),
  gu: forms('બે ત્રણ ચાર છ સાત નવ દસ અગિયાર ચૌદ'),
  pa: forms('ਦੋ ਤਿੰਨ ਚਾਰ ਛੇ ਸੱਤ ਨੌ ਦਸ ਗਿਆਰ ਚੌਦ'),
  od: forms('ଦୁଇ|ଦି ତିନି ଚାରି ଛଅ|ଷଷ୍ଠ ସାତ ନଅ|ନବମ ଦଶ ଏଗାର ଚଉଦ'),
};

// The people, and the words for those at home, as each language writes them.
const WHO = [/\bKrish\b/, /\bPoo\b/, /\bAnjali\b/, /\bYash\b/, /\bRohan\b/, /\bNandini\b/, /\bTara\b/, /\bDadi\b/, /\bDad[au]\b/, /\bPapa\b/];
const names = list => list.split(' ').map(f => f.split('|'));
export const NAMES = {
  hi: names('कृष पू अंजलि|अंजली यश रोहन नंदिनी तारा दादी दादा|दादू पापा'),
  mr: names('क्रिश|कृष पू अंजली|अंजलि यश रोहन नंदिनी तारा दादी|आजी दादा|दादू|आजोबा पापा|बाबा|पप्पा'),
  bn: names('কৃশ|ক্রিশ|কৃষ পু অঞ্জলি যশ রোহন নন্দিনী তারা দাদি|দাদী|ঠাকুমা দাদু|দাদা|ঠাকুরদা বাবা|পাপা'),
  ta: names('கிரிஷ்|க்ரிஷ்|கிருஷ் பூ அஞ்சலி யஷ்|யாஷ் ரோஹன்|ரோகன் நந்தினி தாரா பாட்டி|தாதி தாத்தா|தாது அப்பா|பாப்பா'),
  te: names('క్రిష్|కృష్ పూ అంజలి యష్|యశ్ రోహన్ నందిని తార నానమ్మ|దాదీ|బామ్మ|నాయనమ్మ తాత|దాదా|దాదూ నాన్న|పాపా'),
  kn: names('ಕ್ರಿಶ್|ಕೃಷ್ ಪೂ ಅಂಜಲಿ ಯಶ್ ರೋಹನ್ ನಂದಿನಿ ತಾರಾ|ತಾರ ಅಜ್ಜಿ|ದಾದಿ ಅಜ್ಜ|ತಾತ|ದಾದಾ|ದಾದು ಅಪ್ಪ|ಪಾಪಾ'),
  ml: names('ക്രിഷ്|കൃഷ് പൂ അഞ്ജലി യഷ്|യാഷ് രോഹൻ|രോഹന നന്ദിനി താര മുത്തശ്ശി|അമ്മൂമ്മ|ദാദി മുത്തശ്ശ|അപ്പൂപ്പ|ദാദ അച്ഛ|പപ്പ|പാപ്പ'),
  gu: names('ક્રિશ|કૃષ પૂ અંજલિ|અંજલી યશ રોહન નંદિની તારા દાદી દાદા|દાદુ પપ્પા|પાપા'),
  pa: names('ਕ੍ਰਿਸ਼ ਪੂ ਅੰਜਲੀ ਯਸ਼ ਰੋਹਨ ਨੰਦਿਨੀ ਤਾਰਾ ਦਾਦੀ ਦਾਦਾ|ਦਾਦੂ ਪਾਪਾ|ਡੈਡੀ'),
  od: names('କ୍ରିଶ|କୃଷ ପୂ ଅଞ୍ଜଳି|ଅଞ୍ଜଲି ଯଶ|ୟଶ ରୋହନ ନନ୍ଦିନୀ ତାରା ଜେଜେମା|ଦାଦି ଜେଜେ|ଦାଦା|ଦାଦୁ ବାପା|ପାପା'),
};
const starts = (text, word) => new RegExp(`(?<![\\p{L}\\p{M}])${word}`, 'u').test(text.normalize());

// What is wrong with one translated line.
export function faults(english, text, tongue) {
  const out = [];
  if (!text?.trim()) return ['missing line'];
  if (!wellWritten(text, tongue)) out.push('wrong script');
  const digits = (plainDigits(text).match(/\d+/g) ?? []).map(Number);
  const wanted = [...(english.match(/\d+/g) ?? []).map(Number), ...NUMBER_WORDS.flatMap((w, i) => (new RegExp(`\\b${w}\\b`, 'i').test(english) ? [i + 2] : []))];
  for (const n of wanted) if (!digits.includes(n) && !(NUMBERS[tongue]?.[n] ?? []).some(f => starts(text, f.normalize()))) out.push(`missing number ${n}`);
  WHO.forEach((who, i) => { if (who.test(english) && !(NAMES[tongue]?.[i] ?? []).some(f => starts(text, f.normalize()))) out.push(`missing name ${english.match(who)[0]}`); });
  return out;
}

// Everything that keeps a language from being ready. `recorded` says whether a recording's file is there.
export function problems(script, words, tongue, recorded) {
  const lines = linesOf(script), out = [];
  for (const { id, i, english, spoken } of lines) {
    const line = words[id]?.[i];
    out.push(...faults(english, line?.text, tongue).map(f => `${id} ${i + 1}: ${f}`));
    if (recorded && spoken && !(line?.audio && recorded(line.audio))) out.push(`${id} ${i + 1}: missing recording`);
  }
  for (const [id, list] of Object.entries(words)) if (list.length !== lines.filter(l => l.id === id).length) out.push(`${id}: lines that the English does not have`);
  return out;
}

// What translating may add beyond the English before somebody should look at it.
export const tooLong = (english, text) => text.length > english.length * 1.8;

// ---- asking for what is missing ----
export const MOST = 200;
export const emptyWords = script => linesOf(script).reduce((w, { id, i }) => { (w[id] ??= [])[i] = {}; return w; }, {});
export const missing = (script, words) => linesOf(script).filter(({ id, i }) => !words[id][i].text);
// Neighbouring lines, one to a row, as many as fit in one request. `she` is the speaker's sex, which a request has
// only one of, and a line that would not come back in its own row goes alone.
export function batches(lines, words, she) {
  const out = [];
  for (const line of lines) {
    const last = out.at(-1), alone = words[line.id][line.i].alone;
    if (last && !alone && !last.alone && last.she === she(line.by) && `${last.text}\n${line.english}`.length <= MOST) { last.lines.push(line); last.text += `\n${line.english}`; }
    else out.push({ lines: [line], text: line.english, she: she(line.by), alone });
  }
  return out;
}
// Fills the missing lines through `ask({ text, she })`, which answers { text } or { status }. Saved after every
// answer, so it can be run again; stopped at the first refusal, which it answers with.
export async function fill(script, words, she, ask, save) {
  const todo = batches(missing(script, words), words, she);
  while (todo.length) {
    const batch = todo.shift(), got = await ask({ text: batch.text, she: batch.she });
    if (!got.text) return got.status ?? 'no words';
    const rows = got.text.split('\n').map(r => r.trim()).filter(Boolean);
    if (batch.lines.length === 1) words[batch.lines[0].id][batch.lines[0].i] = { text: rows.join(' ') };
    else if (rows.length === batch.lines.length) batch.lines.forEach((l, i) => { words[l.id][l.i] = { text: rows[i] }; });
    else {
      for (const l of batch.lines) words[l.id][l.i] = { alone: true };
      todo.unshift(...batches(batch.lines, words, she));
    }
    save(words);
  }
  return null;
}
// What one request can cost in rupees, at the prices in api/phrase.js (the words, and again in English letters) and
// api/speak.js.
export const phraseCost = text => 2 * (text.length * .002 + .01);
export const speakCost = text => text.length * .002 + .01;
