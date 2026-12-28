// Who should hear what you said: the suggestion, the ready lines, and which private road it takes. Pure.
// Suggesting one person too often is the safe mistake, so the word lists lean that way.
import { peopleIn, needsYes } from './feed.js';
import { topicsOf, goodWork } from './topics.js';
import { needsReading } from './tongues.js';
import { mayAir, concerned } from './bulletin.js';

// English health, money and marriage words live in feed.js and topics.js. These add quarrels, and the same four
// things in Hindi, Tamil and Telugu, in English letters and in their own.
const TOUCHY = {
  health: /\b(ill|illness|tablets?|clinic|operation|diabetes|blood pressure|bimar|beemar|tabiyat|bukhar|dawai|dawa|aspatal|jwaram|asupatri|mandulu|kaichal|marundhu|aspathiri|udambu)\b|बीमार|तबीयत|तबियत|बुखार|अस्पताल|दवा|डॉक्टर|ऑपरेशन|कैंसर|गर्भ|मौत|गुज़र ग|गुजर ग|உடம்பு|காய்ச்சல்|மருத்துவமனை|ஆஸ்பத்திரி|மருந்து|டாக்டர்|ஆபரேஷன்|புற்றுநோய்|கர்ப்ப|இறந்த|ఒంట్లో|జ్వరం|ఆసుపత్రి|హాస్పిటల్|మందులు|డాక్టర్|ఆపరేషన్|క్యాన్సర్|గర్భ|చనిపో/iu,
  money: /\b(paisa|paise|karz|karza|udhaar|udhar|naukri|tankhwah|kadan|panam|sambalam|dabbu|dabbulu|appulu|jeetam|udyogam|owes?|borrow\w*)\b|पैस|कर्ज|कर्ज़|उधार|नौकरी|तनख्वाह|सैलरी|लोन|பணம்|பணத்|கடன்|சம்பளம்|வேலை போ|డబ్బు|అప్పుల|జీతం|ఉద్యోగం/iu,
  marriage: /\b(shadi|rishta|proposal|talaq|boyfriend|girlfriend|kalyanam|nichayathartham|pelli|nischitartham)\b|शादी|सगाई|रिश्ता|तलाक|கல்யாண|திருமண|நிச்சயதார்த்த|விவாகரத்து|పెళ్లి|పెళ్ళి|నిశ్చితార్థ|విడాకులు/iu,
  'a quarrel': /\b(fight\w*|fought|quarrel\w*|argu(e|ed|ing|ment|ments)|shout(ed|ing)? at|not talking|angry|broke up|jhagd\w*|jhagra|ladai|sandai|godava|gadava)\b|झगड़|लड़ाई|बहस|சண்டை|தகராறு|గొడవ|తగాదా/iu,
};

// An Aadhaar, card, account or phone number, or a code or password somebody wrote out.
export const secretNumber = (words = '') => /(?<!\d)(?:\d[\s-]?){9,18}\d(?!\d)|\b[A-Z]{5}\d{4}[A-Z]\b|\b(otp|pin|password|passcode|cvv)\b\D{0,40}\d{3,}|\bpassword (is|:)/iu.test(words.normalize('NFKC'));

// What the words touch that may be private: 'health', 'money', 'marriage', 'a quarrel', 'a private number', or null.
export function touches(words = '') {
  if (secretNumber(words)) return 'a private number';
  const topics = topicsOf(words), found = name => TOUCHY[name].test(words);
  if (topics.includes('health') || found('health')) return 'health';
  if ((topics.includes('money') || found('money')) && !goodWork(words)) return 'money';
  if (needsYes(words) || found('marriage')) return 'marriage';
  return found('a quarrel') ? 'a quarrel' : null;
}

// What to pre-set: { to: 'one' | 'all' | null, why }. `reader` is the answer of api/write.js, or null when there is none.
// null means we can't tell, so nothing is pre-set and the person chooses.
export function suggest({ words = '', reader = null }) {
  const why = touches(words) ?? (reader?.sensitive ? 'something private' : null);
  if (why) return { to: 'one', why };
  if (!words.trim() || reader?.refused || (!reader && needsReading(words))) return { to: null, why: null };
  return { to: 'all', why: null };
}

// Who else the words name, so they are never picked for you.
export const named = (words, reader, members, from) => peopleIn(`${words} ${reader?.means ?? ''}`, members, from).filter(id => id !== from);

// The road a line takes. 'keep' never leaves this phone. One person gets a private note, or a private picture:
// neither is ever read into news. Only 'all' can reach the TV.
export function outgoing({ mode, person, words = '', photo, clip, seconds, own, asked, wrote }) {
  const line = words.trim();
  if (mode === 'keep') return { path: 'keep', thing: { words: line, photo, clip, seconds } };
  if (mode === 'one') {
    if (!person || person === 'all') return null;
    return photo ? { path: 'picture', thing: { to: person, photo, words: line, clip, seconds, asked } }
      : { path: 'note', thing: { to: person, text: line, clip, seconds, private: true } };
  }
  return mode === 'all' ? { path: 'picture', thing: { to: 'all', photo, words: line, clip, seconds, own, asked, wrote } } : null;
}

const listed = n => (n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`);

// What became of a line sent to everyone, once it has been read: { story } when it can be shown, { ask, why } when
// only the sender's own yes is wanted, and { why } when it stays off TV.
export function became({ result, story, viewer, members, consent }) {
  if (result.kind === 'unread') return { why: 'Tara hasn’t been able to read this yet. It stays off TV until she does.' };
  if (result.kind === 'refused') return { why: result.why };
  if (result.why === 'no-words') return { why: 'Tara couldn’t write down your words. So this stays off TV.' };
  if (result.kind === 'unsure' && story) return { why: `Tara isn’t sure who “${story.unsure.join('” and “')}” is. So this stays off TV.` };
  const here = { why: 'This stays in the family. It isn’t on TV.' };
  if (!story) return here;
  const yes = consent.yes[story.id] ?? [], them = story.sensitive ? concerned(story) : [];
  if (them.some(p => !yes.includes(p))) {
    if (them.includes(viewer) && !yes.includes(viewer)) return { ask: story, why: 'This is your big news. It goes on TV only if you say yes.' };
    const names = listed(them.map(id => members.find(m => m.id === id)?.name ?? id));
    return { why: `This is big news about ${names}. ${names} ${them.length > 1 ? 'decide' : 'decides'} if it goes on TV.` };
  }
  return members.some(m => m.id !== viewer && mayAir(story, [m.id], members, consent)) ? { story } : here;
}

// The languages besides English to tell it in: the ones this family picked, three at most, or Hindi for the elders.
// Each one is asked for and paid for, so nobody's language is made up.
export function tonguesFor(prefs = {}) {
  const picked = [...new Set(Object.values(prefs).map(p => p?.tongue))].filter(t => t && t !== 'en').slice(0, 3);
  return picked.length ? picked : ['hi'];
}

// Ready lines to tap, for anyone without a microphone.
const READY = {
  raichand: {
    dadi: ['I hit the TV remote twice and now it works.', 'I made laddoos and counted them. I know who took one.'],
    yash: ['I fixed the geyser myself. Nobody touch it.', 'I switched off nine lights. Who is leaving them on?'],
    nandini: ['I drove to the market and back today. Nobody honked at me.', 'One of my steel dabbas has not come back. I am counting.'],
    rahul: ['I made dal today, burnt the tadka, and ate it anyway.', 'I wore two sweaters to the station and still felt cold.'],
    anjali: ['I ran four kilometres before work today.', 'I found the TV remote inside the fridge.'],
    rohan: ['I missed my bus for a samosa. It was worth it.', 'I washed my clothes and now everything is pink.'],
    poo: ['I made dal in the hostel kitchen. It tasted almost like home.', 'I wore three sweaters to class today.'],
    krish: ['I ate one vegetable today and I want a medal.', 'I found the sweet hiding place. I am not telling.'],
  },
};
const ANY = ['I made too much food again. Please come and help.', 'I found my glasses. They were on my head.'];
export const readyLines = (family, person) => READY[family]?.[person] ?? ANY;
