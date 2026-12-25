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
  money: /\b(salary|loan|fired|laid off|job|bonus|rent|EMI|debt|money|rupees|raise)\b/i,
};
export const topicsOf = text => Object.keys(WORDS).filter(t => WORDS[t].test(text));
