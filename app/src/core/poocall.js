// Someone rings (Poo to begin with; calls.js has the others). What happens next is decided here, with no sound and no network, so every turn can be tested.
export const LINES = {
  hello: 'Dadi! It’s Poo, ringing from London. Not the real Poo, only your family’s AI helper doing her drama. So, what happened at home today?',
  again: 'Hello? Dadi? I can’t hear you, and I look too good to shout. What happened at home today?',
  more: 'Oh my God. And then what happened?',
  who: 'Fabulous. Now tell me, who should hear this?',
  nothing: 'Nothing today? Fine. I’ll ring again, and you had better have gossip.',
  bye: 'Done. You were fabulous. Now ring Yash, he only pretends to be busy.',
};

const NO = /^\W*(no|nope|nothing( today| much)?|not now|nahi+n?|nai|kuch (bhi )?nahi+n?|leave it|later|bye)\W*$/i;
export const isNo = text => NO.test(text ?? '');

export const RINGING = { at: 'ringing', words: [], line: '' };
// Another caller's lines, kept with the call so each turn answers in their way.
export const ringing = lines => ({ ...RINGING, lines });
const say = (s, key) => (s.lines ?? LINES)[key];

const asking = (s, line, at = 'asking') => ({ ...s, at, line });
const done = (s, line, to = null) => ({ ...s, at: 'done', line, to });
const choosing = s => asking(s, say(s, 'who'), 'choosing');

// Events: answer {live}, said (her line finished), heard {text, meaning}, silent, followup {question}, turn {text}, over, choose {to}, hangup, fallback.
export function step(s, e) {
  if (e.type === 'ring') return ringing(e.lines);
  if (e.type === 'hangup') return { ...RINGING, lines: s.lines, at: 'stopped' };
  // The live line failed to open: the same call, a step at a time.
  if (e.type === 'fallback') return asking(ringing(s.lines), say(s, 'hello'));
  switch (s.at) {
    case 'ringing': return e.type !== 'answer' ? s : e.live ? { ...s, at: 'live' } : asking(s, say(s, 'hello'));
    case 'asking': return e.type === 'said' ? { ...s, at: 'listening' } : s;
    case 'listening':
      if (e.type === 'heard' && e.text?.trim()) {
        if (isNo(e.meaning ?? e.text)) return done(s, say(s, 'nothing'));
        return { ...s, at: 'thinking', words: [e.text.trim()] };
      }
      if (e.type === 'silent' || e.type === 'heard') return s.again ? done(s, say(s, 'nothing')) : asking({ ...s, again: true }, say(s, 'again'));
      return s;
    case 'thinking': return e.type === 'followup' ? asking(s, e.question?.trim() || say(s, 'more'), 'asking2') : s;
    case 'asking2': return e.type === 'said' ? { ...s, at: 'listening2' } : s;
    case 'listening2':
      if (e.type === 'heard' && e.text?.trim() && !isNo(e.meaning ?? e.text)) return choosing({ ...s, words: [...s.words, e.text.trim()] });
      return e.type === 'heard' || e.type === 'silent' ? choosing(s) : s;
    case 'live':
      if (e.type === 'turn' && e.text?.trim() && !isNo(e.text)) return { ...s, words: [...s.words, e.text.trim()] };
      if (e.type === 'over') return s.words.length ? choosing(s) : done(s, say(s, 'nothing'));
      return s;
    case 'choosing': return e.type === 'choose' ? done(s, say(s, 'bye'), e.to) : s;
    default: return s;
  }
}

// What goes to the newsroom: what was said, as one message.
export const told = s => s.words.map(w => (/[.!?।]$/.test(w) ? w : `${w}.`)).join(' ').slice(0, 600);
