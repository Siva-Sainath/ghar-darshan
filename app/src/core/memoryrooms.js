// Rooms made for a shared past: a club, a hostel, a trip, a school bus. A room is a note in room 'space' with no
// `about`, its name as the words. What people bring into it is a note in room 'space' about the room. Pure.
export const isSpace = n => n?.room === 'space' && !n.about && Boolean(n.text?.trim());
const seenBy = (n, viewer) => n.from === viewer || n.to === 'all' || n.to === viewer;
// Looks a room can have, each named for what it remembers.
export const LOOKS = { club: 'Club room', hostel: 'Hostel room', school: 'Classroom', trip: 'Trip', ground: 'Playground' };

// The rooms this person can see, newest first, each with what was brought into it, oldest first.
export function spacesOf(notes, viewer) {
  return notes.filter(n => isSpace(n) && seenBy(n, viewer)).map(s => ({
    ...s, look: lookIn(s.text),
    memories: notes.filter(n => n.room === 'space' && n.about === s.id && seenBy(n, viewer)).sort((a, b) => a.at - b.at),
  })).sort((a, b) => b.at - a.at);
}

// The look comes from the name, so it travels with the words alone: "Hostel room 214" is a hostel room.
export const lookIn = words => (/\bhostel|dorm|pg\b/i.test(words) ? 'hostel' : /\bschool|class|college|batch\b/i.test(words) ? 'school' : /\btrip|goa|holiday|tour\b/i.test(words) ? 'trip' : /\bcricket|football|ground|park|gully\b/i.test(words) ? 'ground' : 'club');
export const asksForRooms = t => /\b(memory rooms|club rooms?|shared rooms?|make a (memory |club )?room for|our (old )?(club|gang|hostel|batch))\b/i.test(t);
