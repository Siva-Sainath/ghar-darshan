// The buttons around the show, in the two languages the front door is read in. Every other language keeps English. Pure.
const WORDS = {
  en: {
    back: 'Back', soundOn: 'Sound on', soundOff: 'Sound off', talk: 'Tap to talk', send: 'Tap to send',
    next: 'Next', stop: 'Stop', call: name => `Call ${name}`, answer: 'Answer or send', close: 'Close',
    opening: 'Your family’s messages, told as the evening news.',
    home: 'That’s the news from home.', saw: name => `See what ${name} saw`, being: name => `Back to being ${name}`,
    tell: 'Tell your own news', finish: 'Finish telling your news', again: 'Watch again', paper: 'Read the paper',
    as: name => `Hear it as ${name}`, phone: 'Send from your phone', on: 'Send it on', reply: name => `Answer ${name}`, mine: 'Now you say something',
    untold: (who, whom) => `${who} hasn’t told ${whom} yet. Now you know why he asks about the weather.`,
    yours: whom => `You haven’t told ${whom} yet. Dadi knows anyway.`,
  },
  hi: {
    back: 'वापस', soundOn: 'आवाज़ चालू', soundOff: 'आवाज़ बंद', talk: 'टैप करके बोलें', send: 'टैप करके भेजें',
    next: 'आगे', stop: 'रोकें', call: name => `${name} को फ़ोन करें`, answer: 'जवाब दें या भेजें', close: 'बंद करें',
    opening: 'आपके परिवार के संदेश, शाम की ख़बरों की तरह।',
    home: 'ये थीं घर की ख़बरें।', saw: name => `देखें, ${name} ने क्या देखा`, being: name => `फिर से ${name} बनें`,
    tell: 'अपनी ख़बर सुनाएँ', finish: 'अपनी ख़बर पूरी करें', again: 'फिर से देखें', paper: 'अख़बार पढ़ें',
    as: name => `${name} की तरह सुनें`, phone: 'अपने फ़ोन से भेजें', on: 'आगे भेजें', reply: name => `${name} को जवाब दें`, mine: 'अब आप कुछ कहिए',
    untold: (who, whom) => `${who} ने अभी तक ${whom} को नहीं बताया। अब आप जानते हैं कि वो मौसम क्यों पूछते हैं।`,
    yours: whom => `आपने अभी तक ${whom} को नहीं बताया। दादी को तो पता ही है।`,
  },
};
export const showWords = tongue => (tongue === 'hi' ? { ...WORDS.hi, lang: 'hi' } : { ...WORDS.en, lang: undefined });
