// Each kind of story is its own programme on the family channel: a name, a colour and a motif. Pure.
export const PROGRAMMES = {
  cricket: { name: 'CRICKET DESK', accent: '#1f7a4a', ink: '#eafff0', motif: 'score', badge: 'SIX!' },
  board: { name: 'ARRIVALS BOARD', accent: '#1d4e89', ink: '#eaf4ff', motif: 'flaps', badge: 'ON TIME?' },
  style: { name: 'WARDROBE WATCH', accent: '#8e2a7d', ink: '#ffe9f6', motif: 'bunting', badge: 'SO POO' },
  hello: { name: 'TESTING, TESTING', accent: '#3f4a8c', ink: '#eef0ff', motif: 'score', badge: 'HELLO?' },
  topper: { name: 'TOPPER TIMES', accent: '#a3182f', ink: '#fff6d8', motif: 'bunting', badge: 'RANK 1' },
  missing: { name: 'CASE FILE', accent: '#3a3440', ink: '#ffe9a8', motif: 'tape', badge: 'UNSOLVED' },
  card: { name: 'SHUBH SAMACHAR', accent: '#b8315f', ink: '#fff3dc', motif: 'garland', badge: 'BADHAI' },
  matchbox: { name: 'KITCHEN SPECIAL', accent: '#c4571f', ink: '#fff6e2', motif: 'rays', badge: 'GARAM' },
  truck: { name: 'HORN OK PLEASE', accent: '#0f7d86', ink: '#fff1b8', motif: 'truck', badge: 'BEST DEAL' },
  tender: { name: 'FROM HOME', accent: '#5a4a86', ink: '#f4ecff', motif: null, badge: null },
  pets: { name: 'SULTAN & FRIENDS', accent: '#7a4e2d', ink: '#fff1b8', motif: 'bunting', badge: 'CUTE ALERT' },
  farm: { name: 'KHET KHABAR', accent: '#5f7d1e', ink: '#eafff0', motif: 'rays', badge: 'FRESH' },
  music: { name: 'SUR AUR SHOR', accent: '#7b2d8e', ink: '#f4ecff', motif: 'score', badge: 'ENCORE' },
  tech: { name: 'TECH GURUJI', accent: '#2b6777', ink: '#eaf4ff', motif: 'flaps', badge: 'REBOOT?' },
  house: { name: 'GRIHA PRAVESH', accent: '#3d6b5c', ink: '#fff6d8', motif: 'garland', badge: 'NAYA GHAR' },
  shoutout: { name: 'SHOUT-OUTS', accent: '#d9532c', ink: '#fff6e2', motif: 'garland', badge: 'FOR YOU' },
};
export const programmeFor = show => PROGRAMMES[show] ?? null;

// A thank-you, a birthday wish or a dedication: read out in its own corner of the show. Saying thanks means more to the
// one who hears it than the sender expects (Kumar and Epley, 2018).
const SHOUT = /\b(happy (birthday|anniversary|diwali|holi|new year)|many happy returns|thank(s| you)|shukriya|dhanyavaad|dhanyavad|congrat\w*|badhai|mubarak|dedicat\w*|this (one|song)('s| is) for|shout ?out|proud of|well done|shabash)\b/i;
export const isShoutout = words => typeof words === 'string' && SHOUT.test(words);
