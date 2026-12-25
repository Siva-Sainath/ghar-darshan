// A person says what is hard for them, in their own words. The house changes to suit. No diagnosis, no form.
const PATTERNS = {
  blind: /\b(blind|can ?not see|can'?t see( anything| at all)?$|no (eye ?)?sight)\b/i,
  sight: /\b((eyes?|eyesight|vision) (is |are )?(weak|bad|poor|not good|going)|(can ?not|can'?t|hard to|difficult to|trouble) (see|read)|small (letters|words|print)|bigger|spectacles|cataract|blurr?y)\b/i,
  hearing: /\b((can ?not|can'?t|hard to|difficult to|trouble|don'?t) (hear|listen)|hard of hearing|deaf|hearing (is )?(weak|bad|poor|aid)|ears? (is |are )?(weak|bad|not good))/i,
  speed: /\b(too (fast|quick)|slow(er|ly)?|speak slow|so fast)\b/i,
  memory: /\b(forget\w*|memory (is )?(weak|bad|poor|going)|confus\w*|who is who|can'?t remember|too many things)\b/i,
  hands: /\b((hands?|fingers?) (shake|shaking|tremble|hurt|pain)\w*|shaky|arthritis|can'?t (tap|type|press|touch))\b/i,
  motion: /\b(dizzy|dizziness|giddy|headache|moving (things|pictures)|too much moving)\b/i,
};
const SETTINGS = {
  blind: { listen: true, voiceOnly: true },
  sight: { words: 'xl', strong: true, listen: true },
  hearing: { see: true, words: 'large', captions: true, listen: false },
  speed: { slow: true, waits: true },
  memory: { waits: true, oneThing: true, whoIsWho: true },
  hands: { voiceOnly: true, waits: true },
  motion: { still: true },
};
const ALL_FINE = /^\W*((i'?m|i am|all) )?(fine|good|okay|ok|alright|nothing|no|nahi|skip|sab theek)\b[\w ,']{0,20}$/i;

export const needsIn = text => Object.keys(PATTERNS).filter(n => PATTERNS[n].test(text.trim().replace(/’/g, "'")));

// What was understood, what changes, and which warm line answers. `before` keeps what they told us earlier.
export function listenTo(text, before = {}) {
  const needs = needsIn(text);
  if (!needs.length) return { needs, settings: before, reply: ALL_FINE.test(text.trim().replace(/’/g, "'")) ? 'fine' : 'unclear' };
  const found = needs.includes('blind') ? needs.filter(n => n !== 'sight') : needs;
  const settings = Object.assign({}, before, ...found.map(n => SETTINGS[n]));
  if (found.includes('blind')) settings.see = false;
  return { needs: found, settings, reply: found[0] };
}
