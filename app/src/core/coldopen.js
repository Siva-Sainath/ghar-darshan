// The first seconds of an evening started from the door: a blink of static, tonight's first message as it was
// really sent, and then that message becomes the headline. Which story, and for how long. Pure.
export const TUNE_MS = 600, FLY_MS = 750;

// Long enough to read their words and the line under them; longer for a longer message.
export const holdFor = words => Math.min(3600, 2200 + Math.max(0, words.length - 44) * 30);

// The first story of the evening, if it has words of its own to show. `items` come from episodeFor,
// so nothing in them is about anyone watching.
export function coldStory(items) {
  const first = items[0];
  return first?.story.source?.trim() && first.story.by !== 'desk' && !first.story.prank && first.story.show !== 'tender' ? first : null;
}
