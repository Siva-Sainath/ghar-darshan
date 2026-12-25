// Lines Tara says between stories, and small house jokes that are never about a relative.
const DESK = {
  open: { en: 'Good evening. This is Ghar Darshan, and I am Tara. Your family has been busy.', hi: 'नमस्कार। आप देख रहे हैं घर दर्शन, और मैं हूँ तारा। आज आपका परिवार काफ़ी व्यस्त रहा।' },
  justin: { en: 'Hold on. Something is just coming in.', hi: 'रुकिए। अभी-अभी एक खबर आ रही है।' },
  end: { en: 'That is all from home for now. If someone made you smile, call them.', hi: 'घर से फ़िलहाल इतना ही। जिसने आपको हँसाया, उसे फ़ोन लगाइए।' },
  none: { en: 'All quiet at home. That is also good news. Why not call someone?', hi: 'घर में सब शांत है। यह भी अच्छी खबर है। किसी को फ़ोन कर लीजिए।' },
};
const HOUSE = {
  en: ['Lost: one steel dabba. Mother is asking', 'Terrace weather: pickle jars are out, so no rain is permitted', 'Biscuit tin opened. Sewing thread found inside', 'The desk also received 14 good morning flowers. We are safe', 'Guest who said “okay, we’ll leave” still at the door'],
  hi: ['गुमशुदा: एक स्टील का डिब्बा। मम्मी पूछ रही हैं', 'छत का मौसम: अचार धूप में है, इसलिए बारिश मना है', 'बिस्कुट का डिब्बा खुला, अंदर सुई-धागा मिला', 'डेस्क को 14 गुड मॉर्निंग फूल भी मिले। हम सुरक्षित हैं', '“अच्छा, चलते हैं” कहने वाले मेहमान अब भी दरवाज़े पर'],
};
if (typeof module !== 'undefined') module.exports = { DESK, HOUSE };
