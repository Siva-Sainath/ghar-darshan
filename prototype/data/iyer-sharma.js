// The demo family, their group chat, tonight's stories and the old tapes. Everyone and everything here is invented.
// people = everyone a story is about or names. The feed rule in feed.js depends on it.
// lines[0] is read by Tara. lines[1] is read by the show's own host (see hosts.js).
(() => {
const FAMILY = [
  { id: 'kamala', name: 'Kamala Nani', hi: 'कमला नानी', city: 'Chennai', cityHi: 'चेन्नई', tz: 'Asia/Kolkata', find: ['kamala', 'nani', 'कमला', 'नानी'] },
  { id: 'vikram', name: 'Vikram', hi: 'विक्रम', city: 'Toronto', cityHi: 'टोरंटो', tz: 'America/Toronto', find: ['vikram', 'विक्रम'] },
  { id: 'arjun', name: 'Arjun', hi: 'अर्जुन', city: 'London', cityHi: 'लंदन', tz: 'Europe/London', find: ['arjun', 'अर्जुन'] },
  { id: 'jignesh', name: 'Jignesh uncle', hi: 'जिग्नेश अंकल', city: 'Nairobi', cityHi: 'नैरोबी', tz: 'Africa/Nairobi', find: ['jignesh', 'जिग्नेश'] },
  { id: 'harpreet', name: 'Harpreet', hi: 'हरप्रीत', city: 'Vancouver', cityHi: 'वैंकूवर', tz: 'America/Vancouver', find: ['harpreet', 'हरप्रीत'] },
  { id: 'rohan', name: 'Rohan', hi: 'रोहन', city: 'Berlin', cityHi: 'बर्लिन', tz: 'Europe/Berlin', find: ['rohan', 'रोहन'] },
  { id: 'lakshmi', name: 'Lakshmi', hi: 'लक्ष्मी', city: 'San Francisco', cityHi: 'सैन फ्रांसिस्को', tz: 'America/Los_Angeles', find: ['lakshmi', 'लक्ष्मी'] },
  { id: 'ashwini', name: 'Ashwini', hi: 'अश्विनी', city: 'Bengaluru', cityHi: 'बेंगलुरु', tz: 'Asia/Kolkata', find: ['ashwini', 'अश्विनी'] },
  { id: 'ananya', name: 'Ananya', hi: 'अनन्या', city: 'Singapore', cityHi: 'सिंगापुर', tz: 'Asia/Singapore', find: ['ananya', 'अनन्या'] },
  { id: 'joseph', name: 'Joseph', hi: 'जोसेफ', city: 'Dubai', cityHi: 'दुबई', tz: 'Asia/Dubai', find: ['joseph', 'जोसेफ'] },
  { id: 'sasmita', name: 'Sasmita', hi: 'सस्मिता', city: 'Melbourne', cityHi: 'मेलबर्न', tz: 'Australia/Melbourne', find: ['sasmita', 'सस्मिता'] },
];

const STORIES = [
  { id: 'carrom', by: 'kamala', people: ['kamala'], world: 'stadium', art: 'carrom', mood: 'proud', show: 'cricket', host: 'bunty',
    en: { head: 'Kamala Nani, 71, beats the whole building at carrom', lines: ['Chennai. Three flats challenged Kamala Nani at carrom today. Over now to Bunty Bhai at the ground.', 'And Nani clears the board! What a finish! Third umpire not needed, and neither is flat 4C!'], ask: 'Ask her who cried first.',
      set: { a: 'Nani', b: 'Building', score: '3 – 0', rows: [['Flat 2A', 'all out'], ['Flat 3B', 'all out'], ['Flat 4C', 'all out']], tag: 'Player of the match: Nani, 71' } },
    hi: { head: 'कमला नानी ने कैरम में पूरी बिल्डिंग को हराया', lines: ['चेन्नई। आज तीन फ़्लैट कमला नानी से कैरम में भिड़े। चलते हैं मैदान पर, बंटी भाई के पास।', 'और नानी ने बोर्ड साफ़ कर दिया! क्या फ़िनिश है! थर्ड अंपायर की ज़रूरत नहीं, और फ़्लैट 4C की भी नहीं!'], ask: 'पूछिए, सबसे पहले कौन रोया?',
      set: { a: 'नानी', b: 'बिल्डिंग', score: '3 – 0', rows: [['फ़्लैट 2A', 'ऑल आउट'], ['फ़्लैट 3B', 'ऑल आउट'], ['फ़्लैट 4C', 'ऑल आउट']], tag: 'प्लेयर ऑफ़ द मैच: नानी, 71' } } },
  { id: 'snow', by: 'vikram', people: ['vikram'], world: 'snow', art: 'car', mood: 'suspicious', show: 'serial', host: 'drama',
    en: { head: 'Vikram clears snow for an hour, from the wrong car', lines: ['Toronto. Vikram spent an hour digging a car out of the snow. Then a neighbour arrived, with the keys.', 'One hour. One shovel. One terrible truth. The car was never his.'], ask: 'Ask him if the neighbour said thank you.', set: { title: 'Kiski Gaadi?', sub: 'An hour of love. Somebody else’s car.' } },
    hi: { head: 'विक्रम ने घंटे भर बर्फ हटाई, गाड़ी पड़ोसी की निकली', lines: ['टोरंटो। विक्रम ने एक घंटे तक गाड़ी से बर्फ हटाई। फिर पड़ोसी आया, चाबी लेकर।', 'एक घंटा। एक फावड़ा। और एक कड़वा सच। वो गाड़ी कभी उसकी थी ही नहीं।'], ask: 'पूछिए, पड़ोसी ने शुक्रिया कहा या नहीं?', set: { title: 'किसकी गाड़ी?', sub: 'मेहनत अपनी, गाड़ी पराई' } } },
  { id: 'roti', by: 'arjun', people: ['arjun'], world: 'kitchen', art: 'roti', mood: 'suspicious', show: 'poster', host: 'filmi',
    en: { head: 'Arjun’s first roti comes out shaped like Australia', lines: ['London. Arjun has made the first roti of his life. It took three tutorials. We have the trailer.', 'This winter. One boy. One tawa. One continent. Pehli Roti.'], ask: 'Ask him which country is next.', set: { title: 'Pehli Roti', sub: 'Nobody ordered this shape', credits: 'Starring Arjun · Introducing Australia · Based on three tutorials' } },
    hi: { head: 'अर्जुन की पहली रोटी बनी ऑस्ट्रेलिया के नक्शे जैसी', lines: ['लंदन। अर्जुन ने ज़िंदगी की पहली रोटी बनाई है। तीन ट्यूटोरियल लगे। पेश है ट्रेलर।', 'इस सर्दी। एक लड़का। एक तवा। एक महाद्वीप। पहली रोटी।'], ask: 'पूछिए, अगली रोटी कौन सा देश होगी?', set: { title: 'पहली रोटी', sub: 'यह शेप किसी ने नहीं माँगी थी', credits: 'मुख्य भूमिका में अर्जुन · साथ में ऑस्ट्रेलिया · तीन ट्यूटोरियल पर आधारित' } } },
  { id: 'giraffe', by: 'jignesh', people: ['jignesh'], world: 'travel', art: 'giraffe', mood: 'shocked', show: 'board', host: 'station',
    en: { head: 'Jignesh uncle late to work, blames giraffe', lines: ['Nairobi. Jignesh uncle was late to work today, and this time there is photo proof.', 'Yatrigan kripya dhyan dein. Jignesh uncle is running forty-five minutes late, due to a giraffe on the road. The giraffe regrets nothing.'], ask: 'Ask him if his boss believed it.', set: { title: 'Arrivals', rows: [['Passenger', 'Jignesh uncle'], ['Going to', 'Office'], ['Late by', '45 minutes'], ['Reason', 'Giraffe']] } },
    hi: { head: 'जिग्नेश अंकल दफ़्तर लेट पहुँचे, वजह निकला जिराफ़', lines: ['नैरोबी। जिग्नेश अंकल आज फिर दफ़्तर देर से पहुँचे, और इस बार फ़ोटो भी है।', 'यात्रीगण कृपया ध्यान दें। जिग्नेश अंकल पैंतालीस मिनट की देरी से चल रहे हैं। कारण, सड़क पर जिराफ़। जिराफ़ को कोई खेद नहीं है।'], ask: 'पूछिए, बॉस ने यक़ीन किया या नहीं?', set: { title: 'आगमन', rows: [['यात्री', 'जिग्नेश अंकल'], ['गंतव्य', 'दफ़्तर'], ['देरी', '45 मिनट'], ['कारण', 'जिराफ़']] } } },
  { id: 'bhangra', by: 'harpreet', people: ['harpreet'], world: 'party', art: 'dhol', mood: 'proud', show: 'poster', host: 'filmi',
    en: { head: 'Harpreet turns a Zumba class into bhangra night', lines: ['Vancouver. Harpreet’s Zumba class did not do Zumba today. Nobody left.', 'They came for Zumba. They got Harpreet. Full volume. House full.'], ask: 'Ask her for the first step.', set: { title: 'Zumba se Bhangra', sub: 'They came to sweat. They stayed to dance.', credits: 'Starring Harpreet · With the entire Zumba class' } },
    hi: { head: 'हरप्रीत ने ज़ुम्बा क्लास को बनाया भांगड़ा नाइट', lines: ['वैंकूवर। हरप्रीत की ज़ुम्बा क्लास में आज ज़ुम्बा हुआ ही नहीं। फिर भी कोई घर नहीं गया।', 'आए थे ज़ुम्बा के लिए। मिल गई हरप्रीत। फुल वॉल्यूम। हाउसफुल।'], ask: 'पूछिए, पहला स्टेप कौन सा है?', set: { title: 'ज़ुम्बा से भांगड़ा', sub: 'पसीना बहाने आए थे, नाचकर गए', credits: 'मुख्य भूमिका में हरप्रीत · साथ में पूरी ज़ुम्बा क्लास' } } },
  { id: 'missing', by: 'desk', people: ['rohan'], world: 'mystery', art: 'missing', mood: 'shocked', show: 'missing', host: 'drama',
    en: { head: 'Rohan silent for four days, family on alert', lines: ['Berlin. Rohan has not written in the group for four days. Not even a thumbs up.', 'Four days. No photo. No voice note. Somewhere in Berlin there is a phone, and nobody is typing.'], ask: 'Ask him what he ate today.', set: { title: 'Laapata', sub: 'Rohan, Berlin', rows: ['Silent for: 4 days', 'Known to reply: “haan haan”', 'Reward: ghar ka khana'] } },
    hi: { head: 'रोहन चार दिन से ख़ामोश, परिवार अलर्ट पर', lines: ['बर्लिन। रोहन ने चार दिन से ग्रुप में कुछ नहीं लिखा। एक अंगूठा तक नहीं।', 'चार दिन। न फ़ोटो, न वॉइस नोट। बर्लिन में कहीं एक फ़ोन है, और कोई टाइप नहीं कर रहा।'], ask: 'पूछिए, आज खाने में क्या था?', set: { title: 'लापता', sub: 'रोहन, बर्लिन', rows: ['ख़ामोशी: 4 दिन', 'आदतन जवाब: “हाँ हाँ”', 'इनाम: घर का खाना'] } } },
  { id: 'pickle', by: 'lakshmi', people: ['lakshmi'], world: 'kitchen', art: 'pickle', mood: 'shocked', show: 'matchbox', host: 'pappu',
    en: { head: 'Lakshmi’s pickle sets off the office smoke alarm', lines: ['San Francisco. Lakshmi opened a jar of home pickle at lunch. The smoke alarm had opinions.', 'Lakshmi chhaap achaar! One spoon at lunch, alarm for free! Open only near family!'], ask: 'Ask her for the recipe.', set: { title: 'Lakshmi Chhaap', sub: 'Extra teekha', corner: 'Alarm tested' } },
    hi: { head: 'लक्ष्मी के अचार से बजा दफ़्तर का स्मोक अलार्म', lines: ['सैन फ्रांसिस्को। लक्ष्मी ने लंच में घर के अचार का डिब्बा खोला। स्मोक अलार्म से रहा नहीं गया।', 'लक्ष्मी छाप अचार! लंच में एक चम्मच, साथ में अलार्म मुफ़्त! सिर्फ़ परिवार के पास खोलें!'], ask: 'पूछिए, अचार की रेसिपी क्या है?', set: { title: 'लक्ष्मी छाप', sub: 'एक्स्ट्रा तीखा', corner: 'अलार्म पास' } } },
  // These four arrive live, while you watch.
  { id: 'silkboard', live: true, by: 'ashwini', people: ['ashwini'], world: 'travel', art: 'signal', mood: 'shocked', show: 'truck', host: 'pappu',
    en: { head: 'Ashwini crosses Silk Board in nine minutes', lines: ['Bengaluru. Ashwini has crossed Silk Board junction in nine minutes. We checked the clock twice.', 'Nine minutes, boss! Silk Board! People have finished whole degrees at that signal!'], ask: 'Ask her what time she left home.', set: { title: '9 Minute', sub: 'Silk Board', tag: 'Jalo mat, signal pe milo' } },
    hi: { head: 'अश्विनी ने नौ मिनट में पार किया सिल्क बोर्ड', lines: ['बेंगलुरु। अश्विनी ने सिल्क बोर्ड जंक्शन नौ मिनट में पार कर लिया। हमने घड़ी दो बार देखी।', 'नौ मिनट, बॉस! सिल्क बोर्ड! लोग उस सिग्नल पर पूरी डिग्री कर लेते हैं!'], ask: 'पूछिए, घर से कितने बजे निकली थीं?', set: { title: '9 मिनट', sub: 'सिल्क बोर्ड', tag: 'जलो मत, सिग्नल पे मिलो' } } },
  { id: 'hilsa', live: true, by: 'ananya', people: ['ananya'], world: 'kitchen', art: 'fish', mood: 'proud', show: 'cricket', host: 'bunty',
    en: { head: 'Ananya finds good hilsa, phones four people', lines: ['Singapore. Ananya has found proper hilsa, and has been on the phone ever since.', 'Four calls in one over! Ananya is not slowing down! The fish is still in the bag!'], ask: 'Ask her how she will cook it.', set: { a: 'Calls', b: 'Fish', score: '4 – 1', rows: [['Call 1', 'connected'], ['Call 2', 'connected'], ['Calls 3, 4', 'connected']], tag: 'Player of the match: the hilsa' } },
    hi: { head: 'अनन्या को मिली बढ़िया हिलसा, चार लोगों को लगाया फ़ोन', lines: ['सिंगापुर। अनन्या को बढ़िया हिलसा मिल गई है, और तब से वो फ़ोन पर हैं।', 'एक ओवर में चार कॉल! अनन्या रुकने का नाम नहीं ले रहीं! मछली अभी थैले में ही है!'], ask: 'पूछिए, हिलसा कैसे बनाएँगी?', set: { a: 'कॉल', b: 'मछली', score: '4 – 1', rows: [['कॉल 1', 'लग गया'], ['कॉल 2', 'लग गया'], ['कॉल 3, 4', 'लग गए']], tag: 'प्लेयर ऑफ़ द मैच: हिलसा' } } },
  { id: 'tomato', live: true, by: 'joseph', people: ['joseph'], world: 'garden', art: 'tomato', mood: 'tender', show: 'card', host: 'station',
    en: { head: 'Joseph grows one tomato and gives it a name', lines: ['Dubai. The harvest is in on Joseph’s balcony. Total yield, one tomato. It has a name.', 'With the blessings of one balcony, Joseph invites you to meet the tomato. Kindly do not bring a knife.'], ask: 'Ask him the tomato’s name.', set: { title: 'Naamkaran', sub: 'You are warmly invited to meet the tomato', rows: ['Host: Joseph', 'Venue: the balcony, Dubai', 'Name: revealed only by phone'] } },
    hi: { head: 'जोसेफ ने उगाया एक टमाटर, नाम भी रख दिया', lines: ['दुबई। जोसेफ की बालकनी में फ़सल कट चुकी है। कुल पैदावार, एक टमाटर। उसका नाम भी है।', 'एक बालकनी के आशीर्वाद से, जोसेफ आपको टमाटर से मिलने का निमंत्रण देते हैं। कृपया चाकू न लाएँ।'], ask: 'पूछिए, टमाटर का नाम क्या है?', set: { title: 'नामकरण', sub: 'टमाटर से मिलने आप सादर आमंत्रित हैं', rows: ['निवेदक: जोसेफ', 'स्थान: बालकनी, दुबई', 'नाम: सिर्फ़ फ़ोन पर बताया जाएगा'] } } },
  { id: 'pakhala', live: true, by: 'sasmita', people: ['sasmita'], world: 'kitchen', art: 'bowl', mood: 'proud', show: 'matchbox', host: 'pappu',
    en: { head: 'Sasmita serves pakhala to the whole office', lines: ['Melbourne. Sasmita brought pakhala for her whole office. Then there was a two o’clock meeting.', 'Neend chhaap pakhala! One bowl, and the meeting is over before it begins!'], ask: 'Ask her who slept first.', set: { title: 'Neend Chhaap', sub: 'Asli pakhala', corner: 'Meeting proof' } },
    hi: { head: 'सस्मिता ने पूरे दफ़्तर को खिलाया पखाल', lines: ['मेलबर्न। सस्मिता पूरे दफ़्तर के लिए पखाल ले गईं। फिर दो बजे मीटिंग थी।', 'नींद छाप पखाल! एक कटोरी, और मीटिंग शुरू होने से पहले ख़त्म!'], ask: 'पूछिए, सबसे पहले कौन सोया?', set: { title: 'नींद छाप', sub: 'असली पखाल', corner: 'मीटिंग प्रूफ़' } } },
];

// Old clips. They follow the same rule: you never find a tape about yourself on your shelf.
const TAPES = [
  { id: 't-scooter', year: '1998', by: 'desk', people: ['kamala'], art: 'scooter', en: { head: 'Kamala Nani brings a cooler home by scooter', lines: ['Summer of 1998. The shop said home delivery. Kamala Nani said, I am home delivery.'], ask: 'Ask her if the cooler still works.' }, hi: { head: 'कमला नानी स्कूटर पर कूलर घर लाईं', lines: ['1998 की गर्मियाँ। दुकानदार ने कहा, होम डिलीवरी। कमला नानी बोलीं, होम डिलीवरी मैं ही हूँ।'], ask: 'पूछिए, कूलर अब भी चलता है?' } },
  { id: 't-boat', year: '2003', by: 'desk', people: ['ananya'], art: 'boat', en: { head: 'Ananya’s paper boat crosses the entire lane', lines: ['Monsoon, 2003. Ananya’s paper boat crossed the whole lane without sinking. It was made from maths homework.'], ask: 'Ask her what the teacher said.' }, hi: { head: 'अनन्या की काग़ज़ की नाव ने पूरी गली पार की', lines: ['2003 का मानसून। अनन्या की काग़ज़ की नाव ने पूरी गली पार कर ली। नाव गणित के होमवर्क की थी।'], ask: 'पूछिए, टीचर ने क्या कहा था?' } },
  { id: 't-tree', year: '2012', by: 'desk', people: ['arjun'], art: 'tree', en: { head: 'Arjun plays a tree on Annual Day, forgets his line', lines: ['School Annual Day, 2012. Arjun played a tree. The tree had one line. The tree forgot it.'], ask: 'Ask him what the line was.' }, hi: { head: 'एनुअल डे पर अर्जुन बने पेड़, डायलॉग भूल गए', lines: ['स्कूल का एनुअल डे, 2012। अर्जुन पेड़ बने थे। पेड़ का एक डायलॉग था। पेड़ भूल गया।'], ask: 'पूछिए, डायलॉग क्या था?' } },
  { id: 't-rocket', year: '2019', by: 'desk', people: ['jignesh'], art: 'rocket', en: { head: 'Jignesh uncle’s Diwali rocket comes back home', lines: ['Diwali, 2019. Jignesh uncle’s rocket went up, looked around, and landed on his own terrace.'], ask: 'Ask him if he still buys that brand.' }, hi: { head: 'जिग्नेश अंकल का रॉकेट घर लौट आया', lines: ['दिवाली, 2019। जिग्नेश अंकल का रॉकेट ऊपर गया, इधर-उधर देखा, और उन्हीं की छत पर उतर गया।'], ask: 'पूछिए, अब भी वही ब्रांड लेते हैं?' } },
  { id: 't-fridge', year: 'Last week', yearHi: 'पिछला हफ़्ता', by: 'desk', people: ['harpreet'], art: 'fridge', en: { head: 'Harpreet’s lost keys found in the butter', lines: ['Last week. After a two-day search, Harpreet’s keys were found in the fridge, resting on the butter.'], ask: 'Ask her where the butter was.' }, hi: { head: 'हरप्रीत की खोई चाबियाँ मक्खन पर मिलीं', lines: ['पिछला हफ़्ता। दो दिन की तलाश के बाद हरप्रीत की चाबियाँ फ़्रिज में मिलीं, मक्खन पर आराम करते हुए।'], ask: 'पूछिए, मक्खन कहाँ था?' } },
].map(t => ({ ...t, tape: true, world: 'tape', mood: 'tender', show: 'tape', host: 'tara' }));

// The family group. story = Tara turned it into news. No story = ordinary chatter that she leaves alone.
const CHAT = [
  { by: 'kamala', at: '6:02 am', art: 'morning', text: '' },
  { by: 'kamala', at: '5:40 pm', voice: 7, story: 'carrom', text: 'Carrom today. 2A, 3B, 4C, all out. ஒரு game கூட தோக்கல!' },
  { by: 'vikram', at: '6:05 pm', art: 'car', story: 'snow', text: 'Ek ghanta laga. Poori gaadi saaf. Phir neighbour aaya, with HIS keys 😐' },
  { by: 'harpreet', at: '6:07 pm', text: 'Usse chai toh pilwa dete 😂' },
  { by: 'arjun', at: '6:31 pm', art: 'roti', story: 'roti', text: 'First roti ever. 3 tutorials.' },
  { by: 'jignesh', at: '7:10 pm', art: 'giraffe', story: 'giraffe', text: '45 min late. Boss ko bola giraffe tha. Photo is proof.' },
  { by: 'harpreet', at: '7:48 pm', voice: 5, story: 'bhangra', text: 'Zumba class mein bhangra karwa diya! Koi ghar nahi gaya!' },
  { by: 'lakshmi', at: '8:15 pm', art: 'pickle', story: 'pickle', text: 'Opened home pickle at lunch. Smoke alarm went off. Not joking.' },
  { by: 'arjun', at: '8:16 pm', text: 'akka that is a weapon' },
];
const INCOMING = [
  { by: 'ashwini', story: 'silkboard', text: 'Silk Board in NINE minutes. Someone check if I am alive.' },
  { by: 'kamala', text: 'Did everyone eat?' },
  { by: 'joseph', art: 'tomato', story: 'tomato', text: 'Harvest day. Total: 1 tomato. I have given it a name.' },
  { by: 'ananya', story: 'hilsa', text: 'Got PROPER hilsa!! Still in the bag, already called four people.' },
  { by: 'sasmita', art: 'bowl', story: 'pakhala', text: 'Took pakhala for the whole office. We had a 2 pm meeting. Had.' },
];

const LETTERS = [
  { id: 'l-iyer', by: 'kamala', to: 'all', en: 'My dears, this is Nani. One good morning flower a day is enough. Send your voice instead.', hi: 'मेरे बच्चो, मैं नानी। दिन में एक गुड मॉर्निंग फूल काफ़ी है। उसकी जगह अपनी आवाज़ भेजो।' },
];
registerFamily({ id: 'iyer', name: 'Iyer-Sharma family', hi: 'अय्यर-शर्मा परिवार', place: '11 cities, 11 languages', placeHi: '11 शहर, 11 भाषाएँ', FAMILY, STORIES, TAPES, CHAT, INCOMING, LETTERS });
})();
