// Where the news is filmed: a room of the family's own house, the person it is about standing in it,
// and the photo as a snapshot beside them. Pure.
export const UP_PX = 3.42 * 58; // how far the roof stands above the back corner of a room, in drawing pixels
export const ROOM_FOR = { matchbox: 'kitchen', card: 'living', tender: 'archive', board: 'chai', pets: 'pets', farm: 'pets', house: 'chai', music: 'chai' };
export const POSE_FOR = { board: 'wave', topper: 'proud', cricket: 'proud', style: 'proud', hello: 'speak', card: 'clap', matchbox: 'speak', missing: 'think', truck: 'speak', tender: 'love' };

export function stageFor(story, { home = 'north', sprites = {} } = {}) {
  const id = story.by && story.by !== 'desk' ? story.by : story.people?.find(p => p !== 'desk');
  return {
    room: `${home}-${story.room ?? ROOM_FOR[story.show] ?? 'living'}`,
    who: id ? sprites[id] ?? id : null,
    pose: POSE_FOR[story.show] ?? 'stand',
    // Somebody else the story is about stands with them.
    other: (story.people ?? []).find(p => p !== id && p !== 'desk') ?? null,
  };
}
export const roomSrc = room => `/rooms/${room}.webp`;
