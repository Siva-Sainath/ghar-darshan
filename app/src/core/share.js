// Pictures people share and pranks they play. Pure rules: who may see what, and what may be sent.
import { peopleIn, needsYes } from './feed.js';
import { refusalFor, REFUSAL } from './safety.js';

export const KEEP_PICTURES = 24;
// { ok, hide, why }: `hide` are the people a picture for everyone is about; they never see news about themselves.
export function checkPicture({ from, to, words = '', people }) {
  const no = refusalFor(words);
  if (no) return { ok: false, why: REFUSAL[no] };
  const about = peopleIn(words, people, from).filter(id => id !== from);
  if (to === 'all' && about.length && needsYes(words)) return { ok: false, about, why: 'needs-yes' };
  return { ok: true, hide: to === 'all' ? about : [] };
}
export const canSee = (p, viewer) => p.from === viewer || p.to === viewer || (p.to === 'all' && !p.hide?.includes(viewer));
// Newest first, and two sent in the same instant stand in the same order on every phone.
export const newestFirst = (a, b) => b.at - a.at || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
export const picturesFor = (pictures, viewer, about) => pictures.filter(p => canSee(p, viewer) && (!about || p.about === about)).sort(newestFirst);
export const newFor = (pictures, viewer, seen = []) => picturesFor(pictures, viewer).filter(p => p.from !== viewer && !seen.includes(p.id));

// Every prank is about the room, never the person, and one tap undoes it. `room` is where it waits; none means wherever they are.
// `scene` is what a trap is made of: how it comes, what comes, its sound, and the line that makes them look.
export const ACTS = { jump: 'Jumps at them', bounce: 'Bounces everywhere', crawl: 'Crawls on the glass', crack: 'Hits the screen' };
export const THINGS = { ghost: 'Bhoot', spider: 'Spider', lizard: 'Lizard', chappal: 'Chappal', laddoo: 'Laddoo', moti: 'Sultan', me: 'Me' };
export const NOISES = { boo: 'Scream', whistle: 'Pressure cooker', boing: 'Boing', laugh: 'Laugh' };
const LOUD = ['jump', 'crack'];
export const PRANKS = {
  own: { name: 'Make your own', does: 'Your photo, your sound, your trap.', reveal: 'Handmade, only for you.', scene: { act: 'jump', thing: 'me', noise: 'boo', bait: '' } },
  jump: { name: 'Look very closely', does: 'A quiet picture. Then something jumps out of it.', reveal: 'There was no cat. There was never a cat.', scene: { act: 'jump', thing: 'ghost', noise: 'boo', bait: 'There is a tiny cat in this picture. Can you find it?' } },
  bounce: { name: 'Bouncing laddoos', does: 'Touch one, and it becomes two.', reveal: 'No laddoos were harmed.', scene: { act: 'bounce', thing: 'laddoo', noise: 'boing', bait: '' } },
  spider: { name: 'Spider on the glass', does: 'It runs away from their finger.', reveal: 'It’s only pixels. It was more scared than you.', scene: { act: 'crawl', thing: 'spider', noise: 'scuttle', bait: '' } },
  lizard: { name: 'Rubber lizard', does: 'It crawls across the kitchen wall.', room: 'kitchen', reveal: 'It’s rubber. You can breathe now.' },
  names: { name: 'Swap the name tags', does: 'Everyone in the room gets their name.', reveal: 'No, they are not all you.' },
  upside: { name: 'Turn the room over', does: 'The whole room hangs from the ceiling.', reveal: 'The floor is the floor again.' },
  boxes: { name: 'A box in a box', does: 'A gift. Then a smaller gift. Then a smaller one.', reveal: 'All that ribbon, and this was inside.' },
  station: { name: 'Railway announcement', does: 'Your line, in very grand Hindi, over the loudspeaker.', reveal: 'No train is late. It was only this:', says: 'Would the person who ate the last laddoo please come to the kitchen.', hindi: 'जिसने भी आख़िरी लड्डू खाया है, कृपया तुरंत रसोई में पधारें।' },
  calls: { name: '42 missed calls', does: 'Their phone will not stop ringing.', reveal: 'It was only to ask if you have eaten.' },
  breaking: { name: 'Breaking news', does: 'The last laddoo is gone. Everyone is a suspect.', reveal: 'The laddoo is safe. Your secret too.', news: ['The last laddoo is missing', 'Everybody in this house is a suspect. Sultan has already been questioned. He licked the officer.'] },
  motis: { name: 'Too many Sultans', does: 'Nine of him run through the room.', reveal: 'There is only one Sultan. Thankfully.' },
  powercut: { name: 'Light gayi', does: 'A power cut. Only a candle will save them.', reveal: 'The bill is paid. Somebody was only at the switch.' },
  monkey: { name: 'Monkey business', does: 'A monkey runs off with their glasses.', reveal: 'He only wanted a banana. Your glasses are on your head.' },
  chappal: { name: 'Flying chappal', does: 'It comes straight at them. It never misses.', reveal: 'Thrown with love. It always is.', scene: { act: 'crack', thing: 'chappal', noise: 'crack', bait: '' } },
  rishta: { name: 'Rishta aunty', does: 'The doorbell. Sharma aunty has brought a proposal.', reveal: 'Relax. Aunty only wanted a bowl of sugar.' },
  holi: { name: 'Holi ambush', does: 'Colour all over their living room.', room: 'living', reveal: 'It washes off. Mostly.' },
  cow: { name: 'A cow walks in', does: 'She stands in the middle of their living room.', room: 'living', reveal: 'She has gone, after eating the newspaper.' },
  slippers: { name: 'Slipper flood', does: 'Every chappal in India, on their floor.', room: 'living', reveal: 'Now find your own pair.' },
};
// Things that come at you suddenly are not for everyone: `gentle` are the people who never get one.
export const isLoud = (kind, scene = PRANKS[kind]?.scene) => LOUD.includes(scene?.act);
export function sceneFor(kind, made) {
  const usual = PRANKS[kind].scene;
  if (!usual) return null;
  if (kind !== 'own' || !made) return { ...usual };
  return {
    act: ACTS[made.act] ? made.act : usual.act, thing: THINGS[made.thing] ? made.thing : usual.thing, noise: NOISES[made.noise] ? made.noise : usual.noise,
    bait: (made.bait ?? '').trim().slice(0, 90),
    ...(/^data:image\//.test(made.photo ?? '') && { photo: made.photo }), ...(/^data:audio\//.test(made.clip ?? '') && { clip: made.clip, seconds: made.seconds }),
  };
}
export function makePrank({ id, from, to, kind, words = '', hindi, at, scene: made, noPranks = [], gentle = [] }) {
  if (!PRANKS[kind] || !from || !to || from === to || noPranks.includes(to) || refusalFor(words) || refusalFor(made?.bait ?? '')) return null;
  const scene = sceneFor(kind, made);
  if (scene && isLoud(kind, scene) && gentle.includes(to)) return null;
  return { id, from, to, kind, words: words.trim().slice(0, 140), at, found: null, laughed: false, told: false, ...(scene && { scene }), ...(kind === 'station' && { hindi: `यात्रीगण कृपया ध्यान दें। ${words.trim() && hindi ? hindi : PRANKS.station.hindi}`, words: (hindi && words.trim().slice(0, 140)) || PRANKS.station.says }) };
}
// A found prank stays `open` until it is closed, so a reload in between doesn't lose it.
export const waitingPrank = (pranks, viewer, room, noPranks = [], gentle = []) => (noPranks.includes(viewer) ? null : pranks.find(p => p.to === viewer && (!p.found || p.open) && !(gentle.includes(viewer) && isLoud(p.kind, p.scene) && !p.found) && (PRANKS[p.kind].room ?? room) === room) ?? null);
export const prankNews = (pranks, viewer) => pranks.find(p => p.from === viewer && p.found && !p.told) ?? null;
