// The house as data: 31 x 20 tiles. No drawing here, so it can be tested in node.
export const W = 31, H = 20, T = 32;

const within = (v, a, b) => v >= a && v <= b;
// Passages through the walls.
export const isOpening = (x, y) =>
  ((x === 9 || x === 21) && within(y, 7, 8)) ||
  (within(y, 9, 11) && (within(x, 5, 6) || within(x, 14, 16) || within(x, 24, 26)));

export function isWall(x, y) {
  if (isOpening(x, y) || !within(x, 1, 29) || !within(y, 1, 16)) return false;
  return x === 1 || x === 29 || within(y, 1, 3) || within(y, 9, 11) || ((x === 9 || x === 21) && within(y, 2, 8));
}
export const isLowWall = (x, y) => y === 17 && within(x, 1, 29) && !within(x, 14, 16);

export function tileAt(x, y) {
  if (isWall(x, y)) {
    const side = x === 1 || x === 29, divider = x === 9 || x === 21;
    const face = !(side && y > 11) && (!isWall(x, y + 1) || !isWall(x, y + 2));
    if (!face) return { kind: (side && within(y, 2, 16)) || (divider && within(y, 2, 8)) ? 'capV' : 'cap' };
    const room = y > 8 ? 'court' : x < 9 ? 'kitchen' : x <= 21 ? 'living' : 'study';
    return { kind: 'face', room, upper: isWall(x, y + 1) };
  }
  if (isLowWall(x, y)) return { kind: 'low' };
  if (within(x, 1, 29) && within(y, 1, 16)) {
    if (within(y, 9, 11)) return { kind: 'step' };
    if (y >= 12) return { kind: 'court' };
    if (x <= 8) return { kind: 'floorK' };
    if (x <= 21) return { kind: 'floorL' };
    return { kind: 'floorS' };
  }
  if (within(y, 17, 19) && within(x, 14, 16)) return { kind: 'path' };
  return { kind: 'grass' };
}

export const ROOMS = {
  kitchen: { name: 'Kitchen', x: 2, y: 4, w: 7, h: 5 },
  living: { name: 'Living Room', x: 10, y: 4, w: 11, h: 5 },
  study: { name: 'Study', x: 22, y: 4, w: 7, h: 5 },
  court: { name: 'Courtyard', x: 2, y: 12, w: 27, h: 5 },
};
export const roomAt = (x, y) => Object.keys(ROOMS).find(k => { const r = ROOMS[k]; return within(x, r.x, r.x + r.w - 1) && within(y, r.y, r.y + r.h - 1); }) ?? null;

// Furniture. (x, y) is the left tile it stands on; w tiles wide. `flat` lies on the floor and can be walked over.
export const FURNITURE = [
  { name: 'counter', x: 2, y: 4, w: 6 }, { name: 'fridge', x: 8, y: 4 }, { name: 'chowki', x: 3, y: 7, w: 2 },
  { name: 'radio', x: 20, y: 6 }, { name: 'matka', x: 2, y: 8 }, { name: 'onions', x: 8, y: 8 },
  { name: 'diwan', x: 10, y: 4, w: 3, dy: 2 }, { name: 'tv', x: 14, y: 4, w: 3 }, { name: 'showcase', x: 18, y: 4, w: 2 }, { name: 'lamp', x: 20, y: 4 },
  { name: 'chaiTable', x: 10, y: 5, dx: 4, dy: -4 }, { name: 'phoneTable', x: 17, y: 8 }, { name: 'potMoney', x: 20, y: 8 },
  { name: 'rug', x: 13, y: 6, w: 5, h: 2, flat: true }, { name: 'floorCushion', x: 11, y: 7, flat: true }, { name: 'floorCushion2', x: 19, y: 7, flat: true },
  { name: 'bookshelf', x: 22, y: 4, w: 2 }, { name: 'desk', x: 25, y: 4, w: 3 }, { name: 'plant', x: 28, y: 4 },
  { name: 'easyChair', x: 28, y: 7 }, { name: 'books', x: 22, y: 8 }, { name: 'studyRug', x: 24, y: 6, w: 3, h: 1, flat: true },
  { name: 'potHibiscus', x: 2, y: 12 }, { name: 'washing', x: 8, y: 12, w: 3, dy: -4 }, { name: 'potMarigold', x: 12, y: 12 },
  { name: 'diyaLedge', x: 18, y: 12, w: 3 }, { name: 'potMoney', x: 28, y: 12 },
  { name: 'jhoola', x: 22, y: 13, w: 3 }, { name: 'moodha', x: 3, y: 14 }, { name: 'carrom', x: 4, y: 14, w: 2 }, { name: 'moodha', x: 6, y: 14 },
  { name: 'tulsi', x: 15, y: 14 }, { name: 'charpai', x: 8, y: 15, w: 3 },
  { name: 'bicycle', x: 2, y: 16, w: 2 }, { name: 'pickleJars', x: 26, y: 16, w: 2 }, { name: 'potHibiscus', x: 28, y: 16 },
  { name: 'rangoli', x: 14, y: 15, w: 3, h: 2, flat: true },
];

// Things hung on or standing against a wall, placed by art pixel. They never block the floor.
export const WALL_ITEMS = [
  ['dabbaShelf', 66, 46], ['window', 144, 50], ['plates', 212, 49], ['calendar', 264, 60], ['chillies', 276, 46],
  ['dadaPhoto', 326, 58], ['frames', 384, 62], ['clock', 550, 54],
  ['window', 756, 50], ['map', 836, 48],
  ['toran', 446, 286], ['post', 760, 280], ['post', 856, 280],
  // The courtyard wall.
  ['window', 76, 316], ['hanging', 232, 312], ['niche', 392, 320], ['window', 604, 316], ['hanging', 688, 312], ['window', 896, 316], ['chillies', 540, 316],
];

// Where each person spends the evening.
export const PEOPLE_SPOTS = {
  dadi: { x: 11, y: 4, dir: 'down', pose: 'sit', holds: 'chai' },
  nandini: { x: 4, y: 5, dir: 'up', holds: 'ladle' },
  yash: { x: 28, y: 7, dir: 'down', pose: 'sit', holds: 'book' },
  anjali: { x: 19, y: 7, dir: 'left', pose: 'sit' },
  krish: { x: 5, y: 16, dir: 'down', stroll: [[5, 16], [7, 15], [6, 13], [4, 13]] },
  poo: { x: 23, y: 13, dir: 'down', pose: 'sit', holds: 'chai' },
  rohan: { x: 23, y: 6, dir: 'down', holds: 'phone' },
  rahul: { x: 12, y: 14, dir: 'down' },
};

export const SPOTS = {
  kitchen: { x: 5, y: 5, dir: 'up', room: 'kitchen' },
  living: { x: 15, y: 6, dir: 'up', room: 'living' },
  study: { x: 26, y: 5, dir: 'up', room: 'study' },
  court: { x: 19, y: 13, dir: 'up', room: 'court' },
  home: { x: 15, y: 13, dir: 'down', room: null },
};
export const START = { x: 15, y: 18, dir: 'up' };

// Things in the house you can tap, as tile rectangles [x, y, w, h].
export const THINGS = {
  tv: [14, 2, 3, 3], radio: [20, 5, 1, 2], paper: [10, 3, 3, 2], phone: [17, 7, 1, 2], diya: [18, 11, 3, 2], carrom: [3, 14, 4, 1],
};
export const thingAt = (x, y) => Object.keys(THINGS).find(k => { const [a, b, w, h] = THINGS[k]; return within(x, a, a + w - 1) && within(y, b, b + h - 1); }) ?? null;

const solid = new Set();
for (const f of FURNITURE) if (!f.flat) for (let i = 0; i < (f.w ?? 1); i++) for (let j = 0; j < (f.h ?? 1); j++) solid.add(`${f.x + i},${f.y + j}`);
export const hasFurniture = (x, y) => solid.has(`${x},${y}`);
export const isSolid = (x, y) => x < 0 || y < 0 || x >= W || y >= H || isWall(x, y) || isLowWall(x, y) || solid.has(`${x},${y}`);
