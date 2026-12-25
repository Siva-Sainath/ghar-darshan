// How the family answers a story. Pure. Quiet and big news only ever gets gentle answers.
export const isGentle = story => Boolean(story) && (story.show === 'tender' || Boolean(story.sensitive));
export const kindsFor = (story, reactions) => Object.keys(reactions.kinds).filter(k => !isGentle(story) || reactions.gentleOnly.includes(k));

// Up to three recorded answers to a story, never the viewer's own.
export const answersTo = (story, viewer, reactions) => reactions.seeded
  .filter(r => r.on === story.id && r.by !== viewer && kindsFor(story, reactions).includes(r.kind))
  .slice(0, 3);
