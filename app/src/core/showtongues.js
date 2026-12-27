// The languages the big show is ready in: words and recordings complete. English is the script itself. A language is
// added here once its src/data/special.<tongue>.json and recordings are done; test/special-tongues.test.js holds it
// to that. Pure.
export const SHOW_TONGUES = ['en', 'hi', 'ta', 'te', 'bn', 'mr'];
// The browser tests stand in a longer list, to try the switching before the recordings are made.
export const readyTongues = () => globalThis.GHAR_READY_TONGUES ?? SHOW_TONGUES;
// For a lang attribute. Odia is 'od' to Sarvam and 'or' to browsers.
export const htmlLang = t => (t === 'od' ? 'or' : t);
export const showTongue = asked => (readyTongues().includes(asked) ? asked : 'en');
