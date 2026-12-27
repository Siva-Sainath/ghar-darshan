// What a message is about. Preferences and boundaries are written in these words.
export const TOPICS = {
  arrivals: 'Coming and going', food: 'Food and kitchen', wins: 'Wins and firsts', school: 'School', funny: 'Funny moments',
  memories: 'Old memories', celebrations: 'Celebrations', health: 'Health', money: 'Money and work',
};
const WORDS = {
  arrivals: /\b(landed|reach(ed|ing)?|coming|home on|flight|train|bus|auto|cab|airport|station|booked|leaving|arriv\w*)\b/i,
  food: /\b(kheer|roti|dal|chawal|samosa|chai|lunch|dinner|breakfast|cook\w*|made|biryani|paratha|sweets?|dhaniya|mithai|cake)\b/i,
  wins: /\b(first|did it|won|passed|finish\w*|10k|medal|selected|got the|free|promot\w*|rank)\b/i,
  school: /\b(school|teacher|homework|exam|class|college|marks)\b/i,
  funny: /😂|😭|🤣|\b(lol|haha|which dog|forgot|missed|by mistake)\b/i,
  memories: /\b(old|purani|letters?|photo album|remember|years ago|childhood|chitthi\w*)\b/i,
  celebrations: /💍|🎉|\b(engaged?|wedding|shaadi|sagai|baby|birthday|anniversary|married|diwali|holi|festival)\b/i,
  health: /\b(hospital|doctor|surgery|fever|unwell|sick|accident|cancer|diagnos\w*|pregnan\w*|died|death|passed away|medicine)\b/i,
  money: /\b(salary|loans?|fired|laid off|job|bonus|rent|EMIs?|debts?|money|rupees|raise|pay cut)\b|₹ ?\d|\brs\.? ?\d|\d ?(lakh|crore)s?\b/i,
};
export const topicsOf = text => Object.keys(WORDS).filter(t => WORDS[t].test(text));

// A new job, a first salary, a raise, a bonus or a promotion is happy news, not a money matter. A loan, a sacking,
// a cut, the rent, a "not" or an amount in the same line keeps it private.
const GOOD_WORK = /\b((got|getting|offered me|gave me|selected for|start\w*)( \w+){0,2} (job|raise|bonus|promotion|hike)|new job|first (salary|pay ?che(que|ck))|bonus (came|is in)|promot(ed|ion)|salary (went up|has gone up|increased)|naukri (lag|mil) ga[yi]\w*|pehli (salary|tankhwah))\b|नौकरी (लग|मिल) गई|पहली (सैलरी|तनख्वाह)/i;
const HARD_WORK = /\b(loans?|debts?|EMIs?|fired|laid off|lost|lose|losing|rent|cut|owe[sd]?|borrow\w*|lend\w*|need\w*|not|no|never|reject\w*|less|lower|late|delay\w*|problem|trouble|worried|cancel\w*|quit\w*|resign\w*|rupees|lakhs?|crores?|karz\w*|udhaa?r|nahi|nahin)\b|n['’]t\b|₹|\brs\.? ?\d|\d{3}|\d ?k\b|कर्ज|उधार|लोन|नहीं/i;
export const goodWork = text => GOOD_WORK.test(text) && !HARD_WORK.test(text);
