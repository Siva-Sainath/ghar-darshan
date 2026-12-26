// The languages Tara can tell the news in, each with a Bulbul voice made for it. Saaras hears many more than these.
export const TONGUES = {
  en: { name: 'English', own: 'English', code: 'en-IN', voice: 'ishita_en_stories' },
  hi: { name: 'Hindi', own: 'हिन्दी', code: 'hi-IN', voice: 'kavya_hi_conversational', script: 'Devanagari' },
  te: { name: 'Telugu', own: 'తెలుగు', code: 'te-IN', voice: 'kavitha_te_conversation', script: 'Telugu' },
  ta: { name: 'Tamil', own: 'தமிழ்', code: 'ta-IN', voice: 'meenakshi_ta_narration', script: 'Tamil' },
  ml: { name: 'Malayalam', own: 'മലയാളം', code: 'ml-IN', voice: 'anagha_ml_companion', script: 'Malayalam' },
  kn: { name: 'Kannada', own: 'ಕನ್ನಡ', code: 'kn-IN', voice: 'chaitra_kn_conversation', script: 'Kannada' },
  mr: { name: 'Marathi', own: 'मराठी', code: 'mr-IN', voice: 'ishita_mr_conversational', script: 'Devanagari' },
  gu: { name: 'Gujarati', own: 'ગુજરાતી', code: 'gu-IN', voice: 'pooja_gu_conversational', script: 'Gujarati' },
  pa: { name: 'Punjabi', own: 'ਪੰਜਾਬੀ', code: 'pa-IN', voice: 'harpreet_pa_narration', script: 'Gurmukhi' },
  bn: { name: 'Bengali', own: 'বাংলা', code: 'bn-IN', voice: 'roopa_bn_conversational', script: 'Bengali' },
  od: { name: 'Odia', own: 'ଓଡ଼ିଆ', code: 'od-IN', voice: 'rashmita_or_companion', script: 'Oriya' },
};
export const tongueOf = code => (code ?? 'en').split('-')[0];

// Digits of any Indian script as ordinary ones: "१२" and "౧౨" are both 12.
const ZEROS = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];
export const plainDigits = text => text.replace(/\p{Nd}/gu, d => {
  const c = d.codePointAt(0), zero = ZEROS.find(z => c >= z && c < z + 10);
  return zero ? String(c - zero) : d;
});
export const digitsIn = text => [...new Set((plainDigits(text).match(/\d+/g) ?? []).map(n => String(Number(n))))].sort();

// Letters that are not Latin: our own word checks cannot read these, so such a message waits until it is understood.
export const needsReading = text => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text);

// Is it written in this language's letters? English words may be mixed in, another language's may not, and no word may
// trail off into English letters: Sarvam once wrote the Malayalam for avakaya as "അവക്കാaya", which no voice can say.
export function wellWritten(text, tongue) {
  const { script } = TONGUES[tongue];
  if (!script) return !needsReading(text);
  const own = new RegExp(`\\p{Script_Extensions=${script}}`, 'u');
  if (new RegExp(`\\p{Script=${script}}[a-z]`, 'u').test(text)) return false;
  const letters = [...text].filter(c => /[\p{L}\p{M}]/u.test(c) && !/[\p{Script=Latin}\p{Script=Inherited}\p{Script=Common}]/u.test(c));
  return letters.length > 0 && letters.every(c => own.test(c));
}

// Is it really English, or another language spelled in English letters? English can't go far without its small words.
const SMALL = new Set('a an the i we you he she it they my our your his her their me us him them is are was were am be been do did does have has had will can to of in on at for from with and but so not this that there when what how who today tonight yesterday tomorrow made make got get came went home new good very all some just now here'.split(' '));
export function plainEnglish(text) {
  const words = text.toLowerCase().match(/[a-z’']+/g) ?? [];
  return words.length > 0 && !needsReading(text) && words.filter(w => SMALL.has(w)).length / words.length >= .1;
}

// Which language something is written in, from its letters. Hindi and Marathi share theirs, so there it is a good guess.
export function tongueIn(text) {
  const found = Object.entries(TONGUES).filter(([, t]) => t.script).map(([id, t]) => [id, (text.match(new RegExp(`\\p{Script=${t.script}}`, 'gu')) ?? []).length]).sort((a, b) => b[1] - a[1])[0];
  return found[1] > 3 ? found[0] : 'en';
}
