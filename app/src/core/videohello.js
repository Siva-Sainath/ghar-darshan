// A short video for one person, dubbed into the language they listen in, in the sender's own voice. Pure.
export const LONGEST = 20; // seconds
export const BIGGEST = 2_600_000; // bytes: as text it must fit in one request, and in the family's small database
export const FILM_DAYS = 3; // how long another phone has to open it
export const RUPEES_A_SECOND = 40 / 60; // Sarvam's dubbing price for one language
export const helloCost = seconds => Math.ceil(seconds) * RUPEES_A_SECOND;

// "Send Dadi a video", "video hello", "record a video message for Dadi". Not "Papa sent a video", which is news.
export const asksForVideo = said => /^(?:(?:please|can you|can i|i want to|let'?s) )*(?:(?:send|record|make|leave|open) (?:(?:[\p{L}]+|my [\p{L}]+|the family) )?(?:a )?(?:short )?video(?: (?:hello|message|note))?|(?:a )?video (?:hello|message|note))(?: (?:to|for) (?:my )?[\p{L}]+)?$/iu.test(said.trim().replace(/[.!?]+$/, ''));

// Who it was asked for, as said, so a name nobody here has can be named back: "send Dadi a video" gives "Dadi".
export function videoFor(said) {
  const t = said.trim().replace(/[.!?]+$/, '');
  const name = /\b(?:send|record|make|leave|open) (?:my )?([\p{L}]+) (?:a )?(?:short )?video|\b(?:to|for) (?:my )?([\p{L}]+)$/iu.exec(t)?.slice(1).find(Boolean);
  return !name || /^(a|an|the|short|video|me|us|family|everyone|everybody)$/i.test(name) ? null : name[0].toUpperCase() + name.slice(1);
}

// What to tell the person while Sarvam works on it.
export function progressLine(progress, step) {
  if (/transl/i.test(step ?? '')) return 'Putting your words into their language.';
  if (/voice|speech|tts|clon/i.test(step ?? '')) return 'Saying them in your voice.';
  return progress > 85 ? 'Nearly there. Putting the picture and voice together.' : 'Sarvam is listening to your video.';
}
