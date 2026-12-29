// What can be said to the simple radio instead of pressing a key. Only whole, short commands count: anything longer
// is something to tell the family, and is never swallowed.
const tidy = words => String(words).toLowerCase().replace(/[.!?,।"“”'’]+/g, ' ').replace(/\b(please|tara|now|zara|ji)\b/g, ' ').replace(/\s+/g, ' ').trim();
const whole = list => new RegExp(`^(?:${list})$`);

const KEYS = [
  ['next', 'next|next one|next news|next story|agla|aage|अगला|अगली खबर|आगे|తరువాత|அடுத்தது'],
  ['again', 'again|say (?:it |that )?again|repeat|repeat that|phir se|dobara|फिर से|दोबारा|మళ్ళీ|மறுபடியும்'],
  ['stop', 'stop|stop it|quiet|bas|ruko|band karo|रुको|बस|बंद करो|ఆపు|நிறுத்து'],
  ['news', '(?:play |read |tell me )?(?:the )?news|play|what is the news|samachar|khabar|समाचार|खबर सुनाओ|వార్తలు|செய்திகள்'],
  ['you', '(?:play |read )?(?:my )?messages|for me|any messages(?: for me)?|mere sandesh|मेरे संदेश'],
  ['help', 'help|help me|what can i say|what do i say|madad|मदद|సహాయం|உதவி'],
  ['close', 'close|close the radio|go back|band|back to the house'],
].map(([key, list]) => [key, whole(list)]);

export const radioKey = words => KEYS.find(([, is]) => is.test(tidy(words)))?.[0] ?? null;

// Answering "Who should hear it?": { mode, person }, or 'send', 'cancel', or null when it wasn't understood.
export function radioAnswer(words, members = [], viewer) {
  const t = tidy(words);
  if (/^(send|send it|yes send|yes send it|bhejo|bhej do|भेजो|भेज दो)$/.test(t)) return 'send';
  if (/^(no|cancel|don t send(?: it)?|do not send(?: it)?|mat bhejo|मत भेजो)$/.test(t)) return 'cancel';
  if (/^(?:to |send (?:it )?to )?(everyone|everybody|all|the whole family|sab|sabko|sab ko|सब|सबको|सब को)$/.test(t)) return { mode: 'all' };
  if (/^(only me|just me|keep it|keep it with me|nobody|sirf mujhe|सिर्फ मुझे|रख लो)$/.test(t)) return { mode: 'keep' };
  if (/^(one person|just one|someone|ek ko|किसी एक को)$/.test(t)) return { mode: 'one' };
  const said = t.replace(/^(?:only |just |send (?:it )?to |tell |to )+/, '').replace(/ (?:only|ko)$/, '');
  const who = members.find(m => m.id !== viewer && m.name.toLowerCase() === said);
  return who ? { mode: 'one', person: who.id } : null;
}

// The simple radio belongs to the grandparents. Whose it is on this phone: the viewer's own if they are one, or
// else the family's first grandparent's. null when the home has none.
export function radioOwner(members, viewer, custom) {
  const elder = p => (custom ? p.gen === 0 : /^grand(mother|father)$/.test(p.role));
  return members.find(p => p.id === viewer && elder(p)) ?? members.find(elder) ?? null;
}

// "Call Rohan", "phone lagao Dadi": the person to ring, or null. Only when that is the whole of what was said.
export function radioCall(words, members = [], viewer) {
  const m = /^(?:call|phone|ring) (\S+)$|^(\S+) ko (?:phone|call)(?: (?:lagao|karo))?$/.exec(tidy(words));
  const name = m?.[1] ?? m?.[2];
  return name ? members.find(p => p.id !== viewer && p.name.toLowerCase() === name) ?? null : null;
}
