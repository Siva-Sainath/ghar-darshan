// THE RULE: nobody sees news about themselves.
// Every surface (show, headlines, ticker, news flow) must take its stories from feedFor().
function feedFor(viewerId, stories) {
  return stories.filter(s => s.by !== viewerId && !s.people.includes(viewerId));
}

// Family members named in a piece of text, so a report that mentions Nani is hidden from Nani too.
function peopleIn(text, family) {
  const words = text.toLowerCase().split(/[^\p{L}\p{M}]+/u);
  return family.filter(p => p.find.some(f => words.includes(f))).map(p => p.id);
}

// Stand-in for the Sarvam writer: picks a mood from keywords and quotes the sender.
// Later: Saaras hears it, Prism picks the world, Sarvam 105B writes it, Bulbul speaks it.
const WORLDS_BY_WORD = [
  ['tender', /\b(hospital|died|death|passed away|funeral|sick|ill|surgery|accident|cancer|divorce|lost my|fired|laid off)\b|अस्पताल|बीमार|निधन|दुर्घटना/i],
  ['kitchen', /\b(cook\w*|made|eat|ate|chai|tea|coffee|dosa|idli|roti|biryani|dal|lunch|dinner|breakfast|bak\w+|food|recipe|curry)\b|चाय|खाना|रोटी|डोसा/i],
  ['stadium', /\b(won|win|match|cricket|football|run|ran|gym|game|marathon|swam|badminton|chess)\b|जीत|मैच|क्रिकेट/i],
  ['party', /\b(birthday|wedding|engaged|married|exam|passed|promotion|graduat\w+|job|danc\w+|festival|party)\b|जन्मदिन|शादी|पास/i],
  ['travel', /\b(train|bus|flight|flew|traffic|drove|drive|trip|metro|auto|airport|walk\w*)\b|ट्रेन|बस|सफ़र/i],
  ['snow', /\b(snow\w*|cold|winter)\b|बर्फ/i],
  ['garden', /\b(plant\w*|garden|grew|flower\w*)\b|पौधा|बगीचा/i],
];
const worldFor = text => (WORLDS_BY_WORD.find(([, re]) => re.test(text)) || ['studio'])[0];

function thirdPerson(name, text) {
  const t = text.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '');
  const did = t.match(/^(made|missed|finished|won|got|cooked|found|ran|baked|bought|started|passed|learned|learnt|lost|grew|reached|landed)\b(.*)$/i);
  if (did) return `${name} ${did[1].toLowerCase()}${did[2].replace(/\bmyself\b/gi, 'themselves').replace(/\bmy\b/gi, 'their').replace(/\bme\b/gi, 'them')}`;
  const m = t.match(/^(?:today\s*,?\s+)?i(?:['’](m|ve|ll)|\s+(am|have|was|do))?\s+(.+)$/i);
  if (!m) return null;
  const aux = { m: 'is ', am: 'is ', ve: 'has ', have: 'has ', was: 'was ', ll: 'will ', do: 'does ' }[(m[1] || m[2] || '').toLowerCase()] || '';
  const rest = m[3].replace(/\bI['’]m\b|\bI am\b/g, 'they are').replace(/\bI['’]ve\b/g, 'they have').replace(/\bI was\b/g, 'they were').replace(/\bI\b/g, 'they')
    .replace(/\bmyself\b/gi, 'themselves').replace(/\bmy\b/gi, 'their').replace(/\bmine\b/gi, 'theirs').replace(/\bme\b/gi, 'them');
  return `${name} ${aux}${rest}`;
}

// Ordinary chat stays chat. Greetings, questions and one-word replies are not news.
function isNews(text) {
  const t = text.trim();
  return !/[?？]\s*$/.test(t) && !/^(hi+|hey|hello|namaste|good (morning|night|evening)|ok(ay)?|haan|thanks?|thank you|lol|haha|नमस्ते|हाँ)\b/i.test(t) && t.split(/\s+/).length >= 3;
}

const SHOW_FOR = { kitchen: 'poster', stadium: 'cricket', party: 'poster', travel: 'board', snow: 'serial', garden: 'card', studio: 'serial', tender: null };

function draftStory({ id, viewerId, name, text, family, photo }) {
  const world = worldFor(text), clean = text.trim().replace(/\s+/g, ' '), soft = world === 'tender', show = SHOW_FOR[world];
  // The banner holds about one line; the caption and newspaper still carry every word.
  const cut = t => t.length > 58 ? `${t.slice(0, 58).replace(/\s+\S*$/, '')}…` : t;
  const third = thirdPerson(name, clean), head = third ? cut(third) : `${name}: “${cut(clean)}”`, quote = `“${clean}”`;
  const sets = {
    poster: [{ title: name, sub: quote, credits: `Starring ${name} · Now showing in the family group` }, { title: name, sub: quote, credits: `मुख्य भूमिका में ${name} · अब परिवार ग्रुप में` }],
    cricket: [{ a: name, b: 'Everyone else', score: '1 – 0', rows: [['In their words', quote]], tag: `Player of the match: ${name}` }, { a: name, b: 'बाकी सब', score: '1 – 0', rows: [['उन्हीं के शब्द', quote]], tag: `प्लेयर ऑफ़ द मैच: ${name}` }],
    board: [{ title: 'Arrivals', rows: [['Passenger', name], ['Status', quote], ['Platform', 'Family group']] }, { title: 'आगमन', rows: [['यात्री', name], ['स्थिति', quote], ['प्लेटफ़ॉर्म', 'परिवार ग्रुप']] }],
    serial: [{ title: name, sub: quote }, { title: name, sub: quote }],
    card: [{ title: name, sub: quote, rows: ['The whole family is invited to ask about it'] }, { title: name, sub: quote, rows: ['पूरा परिवार पूछने के लिए आमंत्रित है'] }],
  }[show] || [];
  const say = {
    poster: [`This year. One family. One hero. ${name}.`, `इस साल। एक परिवार। एक हीरो। ${name}।`], cricket: [`And ${name} does it! The family is on its feet!`, `और ${name} ने कर दिखाया! पूरा परिवार खड़ा हो गया है!`],
    board: [`Yatrigan kripya dhyan dein. News of ${name} is arriving in the family group.`, `यात्रीगण कृपया ध्यान दें। ${name} की खबर परिवार ग्रुप में आ रही है।`], serial: [`Nobody saw it coming. Nobody was ready. But ${name} had already said it.`, `किसी ने सोचा नहीं था। कोई तैयार नहीं था। लेकिन ${name} की बात अब सबके सामने थी।`],
    card: [`The family is warmly invited to ask ${name} all about it.`, `${name} से पूरी बात पूछने के लिए परिवार सादर आमंत्रित है।`],
  }[show];
  return {
    id, by: viewerId, name, text: clean, photo, world, art: 'quote', mood: soft ? 'tender' : 'shocked', show, fresh: true, people: [...new Set([viewerId, ...peopleIn(clean, family)])],
    en: { head, lines: soft ? [`A quiet word from ${name}. In their own words: ${quote}`] : [`Hold on. Something is just coming in from ${name}. They say: ${quote}`, say[0]], ask: soft ? 'Ask how they are doing.' : 'Ask them for the whole story.', set: sets[0] },
    hi: { head: `${name}: “${cut(clean)}”`, lines: soft ? [`${name} की ओर से एक बात। उन्हीं के शब्दों में: ${quote}`] : [`रुकिए। अभी-अभी ${name} की ओर से कुछ आया है। उनके शब्दों में: ${quote}`, say[1]], ask: soft ? 'पूछिए, वे कैसे हैं।' : 'पूछिए, पूरी कहानी क्या है?', set: sets[1] },
  };
}
if (typeof module !== 'undefined') module.exports = { feedFor, peopleIn, worldFor, thirdPerson, draftStory, isNews };
