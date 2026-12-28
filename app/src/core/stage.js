// Where the news is filmed: a room of the family's own house, the person it is about standing in it,
// and the photo as a snapshot beside them. News that changed the house is filmed where it shows. Pure.
import { eventsIn } from './homeevents.js';

export const UP_PX = 3.42 * 58; // how far the roof stands above the back corner of a room, in drawing pixels
export const ROOM_FOR = { matchbox: 'kitchen', card: 'living', tender: 'archive', board: 'chai', pets: 'pets', farm: 'pets', house: 'chai', music: 'chai' };
export const POSE_FOR = { board: 'wave', topper: 'proud', cricket: 'proud', style: 'proud', hello: 'speak', card: 'clap', matchbox: 'speak', missing: 'think', truck: 'speak', tender: 'love' };

// How far across the picture of the room each change is, so a narrow screen can look there.
export const LOOK_AT = { sofa: .22, cup: .45, power: .5, plant: .45, guests: .48 };

export function stageFor(story, { home = 'north', sprites = {} } = {}) {
  const id = story.by && story.by !== 'desk' ? story.by : story.people?.find(p => p !== 'desk');
  // Only what somebody really sent: a scripted story has its own set.
  const change = story.sent && !story.room ? eventsIn(story).happened[0] : null;
  return {
    room: change ? `${home}-living-${change}` : `${home}-${story.room ?? ROOM_FOR[story.show] ?? 'living'}`,
    focus: change ? LOOK_AT[change] : .5,
    who: id ? sprites[id] ?? id : null,
    pose: POSE_FOR[story.show] ?? 'stand',
    // Somebody else the story is about stands with them.
    other: (story.people ?? []).find(p => p !== id && p !== 'desk') ?? null,
  };
}
export const roomSrc = room => `/rooms/${room}.webp`;
