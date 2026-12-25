// How the family answers a story. Pure. Quiet and big news only ever gets gentle answers.
export const isGentle = story => Boolean(story) && (story.show === 'tender' || Boolean(story.sensitive));
export const kindsFor = (story, reactions) => Object.keys(reactions.kinds).filter(k => !isGentle(story) || reactions.gentleOnly.includes(k));

// Up to three recorded answers to a story, never the viewer's own.
export const answersTo = (story, viewer, reactions) => reactions.seeded
  .filter(r => r.on === story.id && r.by !== viewer && kindsFor(story, reactions).includes(r.kind))
  .slice(0, 3);

// The few that sit beside the picture. Big or quiet news swaps the jokes for a hug.
export const quickKinds = (story, reactions) => (isGentle(story) ? reactions.gentleOnly : reactions.quick);

// Who has sent what for one story: { love: ['dadi', 'rahul'] }.
export function whoAnswered(story, sent, reactions) {
  const all = [...reactions.seeded.filter(r => r.on === story.id).map(r => [r.kind, r.by]), ...sent.filter(r => r.storyId === story.id).map(r => [r.kind, r.from])];
  const out = {};
  for (const [kind, who] of all) if (kindsFor(story, reactions).includes(kind)) out[kind] = [...new Set([...(out[kind] ?? []), who])];
  return out;
}

// Answers to your own news that you have not been told about: the newest one, and everyone who answered that story.
export function answersForYou(stories, sent, viewer, heard) {
  const mine = new Map(stories.filter(s => s.by === viewer).map(s => [s.id, s]));
  const fresh = sent.filter(r => r.from !== viewer && mine.has(r.storyId) && !heard.includes(r.id));
  const last = fresh.at(-1);
  if (!last) return null;
  const same = fresh.filter(r => r.storyId === last.storyId);
  return { story: mine.get(last.storyId), last, ids: same.map(r => r.id), others: new Set(same.map(r => r.from)).size - 1 };
}
