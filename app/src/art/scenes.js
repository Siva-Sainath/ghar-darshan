// One small moving picture for every story, drawn from the same people and things as the house.
// 160 x 96 art pixels, looping every few seconds. t is seconds; a still frame is t = 1.5.
import { brush, canvas } from './draw.js';
import { person } from './people.js';
import { prop } from './props.js';

export const SCENE_W = 160, SCENE_H = 96, LOOP = 3.6;

const room = (b, wall = 'lime', floor = 'oxide', dado = 'terracotta') => b.r(0, 0, 160, 66, wall).r(0, 56, 160, 10, dado).r(0, 56, 160, 2, 'lime3').r(0, 66, 160, 30, floor).r(0, 66, 160, 2, 'teakDark')
  .r(0, 80, 160, 1, 'rgba(59,36,24,.25)').r(40, 68, 1, 12, 'rgba(59,36,24,.2)').r(110, 81, 1, 15, 'rgba(59,36,24,.2)');
const who = (b, id, x, y, pose = 'stand', f = 0, dir = 'down') => { b.r(x + 6, y + 46, 22, 3, 'rgba(59,36,24,.3)'); b.img(person(id, dir, f, pose), x, y); };
const puff = (b, x, y, r, a) => b.o(Math.round(x), Math.round(y), r, r, `rgba(120,110,105,${a.toFixed(2)})`);
const spark = (b, x, y, c = 'brassLight') => b.r(x, y - 2, 1, 5, c).r(x - 2, y, 5, 1, c);
const petal = (b, x, y, i) => b.r(Math.round(x), Math.round(y), 3, 3, i % 2 ? 'marigold' : 'rani').p(Math.round(x) + 1, Math.round(y), 'marigoldLight');
const rain = (b, t) => { for (let i = 0; i < 18; i++) petal(b, (i * 37 + 9) % 156, ((t * 22 + i * 17) % 100) - 4, i); };
const bowl = (b, x, y, full) => b.r(x + 2, y + 8, 20, 4, 'steelDark').r(x, y + 3, 24, 5, 'steelLight').r(x + 2, y, 20, 3, 'steel').r(x + 3, y + 3 - full, 18, full, 'lime').r(x + 7, y + 3 - full, 2, 1, 'neem').r(x + 14, y + 4 - full, 2, 1, 'teak');

const SCENES = {
  // The tadka smokes. He eats anyway.
  dal(b, t) {
    room(b, 'lime', 'stone', 'neem');
    b.img(prop('counter'), 4, 36);
    for (let i = 0; i < 7; i++) { const k = (t * .5 + i / 7) % 1; puff(b, 46 + Math.sin(k * 7 + i) * 6, 42 - k * 40, 3 + k * 7, .8 * (1 - k)); }
    who(b, 'rahul', 108, 42, t % LOOP > 2.2 ? 'proud' : 'speak', Math.floor(t * 3) % 2);
    bowl(b, 113, 76, 3);
    b.r(128 - ((t * 8) % 8), 66 + ((t * 8) % 8), 2, 9, 'steelDark');
  },
  // He holds the phone much too close.
  voicenote(b, t) {
    room(b, 'lime', 'teakLight', 'indigo');
    const g = b.g; g.save(); g.scale(2, 2); who(b, 'yash', 23, 6, 'speak', Math.floor(t * 4) % 2); g.restore();
    const near = Math.round(Math.sin(t * 2) * 3);
    b.r(92 + near, 46, 22, 38, 'ink').r(94 + near, 49, 18, 30, 'indigoLight').r(100 + near, 81, 6, 2, 'steel').r(100 + near, 60, 6, 6, '#d9362c');
    for (let i = 0; i < 3; i++) { const k = (t + i / 3) % 1; b.g.globalAlpha = 1 - k; b.r(120 + i * 8 + k * 6, 50 - k * 8, 2, 14, 'teakDark').r(36 - i * 8 - k * 6, 40, 2, 14, 'teakDark'); b.g.globalAlpha = 1; }
  },
  // Six outfits, one lunch.
  outfits(b, t) {
    room(b, 'lime', 'oxide', 'rani');
    const n = Math.floor(t * 2) % 6, colours = ['rani', 'neem', 'indigo', 'marigold', 'terracotta', 'brass'];
    for (let i = 0; i < 6; i++) { const x = 6 + i * 12; b.r(x, 8, 1, 4, 'teakDark').r(x - 4, 12, 9, 4, colours[i]).r(x - 3, 16, 7, 6, colours[i]).r(x - 5, 22, 11, 8, colours[i]); if (i === n) spark(b, x + 6, 10, 'ink'); }
    who(b, 'poo', 30, 40, n % 2 ? 'proud' : 'wave', n % 2);
    b.r(20, 46, 5, 40, colours[n]).r(70, 46, 5, 40, colours[n]).r(20, 46, 55, 3, 'brass');
    b.r(96, 68, 50, 5, 'teak').r(102, 73, 4, 14, 'teakDark').r(136, 73, 4, 14, 'teakDark'); bowl(b, 109, 58, 3);
    b.r(128, 14, 20, 20, 'teak').r(130, 16, 16, 16, 'lime').line(138, 24, 138, 18, 'ink').line(138, 24, 144, 24, 'ink');
  },
  // A dog runs off with a page.
  homework(b, t) {
    room(b, 'lime', 'grass', 'indigo');
    who(b, 'krish', 16, 42, 'think');
    const x = 50 + ((t / LOOP) * 130) % 130, hop = Math.floor(t * 8) % 2;
    b.r(x, 68 - hop, 26, 12, '#c98a4b').r(x + 22, 60 - hop, 13, 12, '#c98a4b').r(x + 22, 58 - hop, 4, 7, 'teakDark').r(x + 31, 63 - hop, 2, 2, 'ink').r(x + 34, 67 - hop, 3, 3, 'ink')
      .r(x + 2, 80 - hop, 4, 7 + hop * 2, '#a06a35').r(x + 19, 80 - hop, 4, 9 - hop * 2, '#a06a35').r(x - 5, 62 + hop * 2, 6, 4, '#c98a4b')
      .r(x + 33, 70 - hop, 12, 14, 'white').r(x + 35, 73 - hop, 8, 1, 'steelDark').r(x + 35, 76 - hop, 7, 1, 'steelDark').r(x + 35, 79 - hop, 8, 1, 'steelDark');
  },
  // A letter unfolds by lamp light.
  letters(b, t) {
    room(b, '#c9a877', 'teakDark', 'teak');
    b.g.fillStyle = 'rgba(255,200,80,.25)'; b.g.beginPath(); b.g.ellipse(122, 40, 40 + Math.sin(t * 3) * 2, 40, 0, 0, 7); b.g.fill();
    b.img(prop('lamp'), 108, 24);
    who(b, 'dadi', 18, 40, 'think');
    const open = Math.min(1, (t % LOOP) / 1.4), h = 8 + Math.round(open * 36);
    b.r(56, 40, 40, h, '#f3e2b8').r(56, 40, 40, 2, '#d9bd86').r(56, 40 + h - 2, 40, 2, '#d9bd86');
    for (let y = 46; y < 38 + h; y += 5) b.r(61, y, 24 + ((y * 7) % 9), 1, 'indigoDark');
  },
  // Through the ribbon.
  marathon(b, t) {
    room(b, '#bfe0ea', '#8d7f72', 'neem');
    for (let i = 0; i < 9; i++) b.r(((i * 24 - t * 40) % 216 + 216) % 216 - 24, 78, 12, 3, 'lime2');
    const k = (t % LOOP) / LOOP, x = Math.round(-30 + k * 170);
    who(b, 'anjali', x, 38, k > .62 ? 'proud' : 'stand', Math.floor(t * 8) % 4, k > .62 ? 'down' : 'right');
    b.r(104, 34, 3, 50, 'teak').r(150, 34, 3, 50, 'teak');
    if (k < .6) b.r(105, 62, 46, 3, '#d9362c'); else b.r(105, 62 + (k - .6) * 60, 10, 3, '#d9362c').r(140, 62 + (k - .6) * 60, 11, 3, '#d9362c');
    if (k > .6) rain(b, t);
  },
  // London to Delhi.
  sunday(b, t) {
    b.r(0, 0, 160, 96, '#8fc3e0').r(0, 70, 160, 26, 'grass2');
    for (let i = 0; i < 4; i++) { const x = ((i * 53 - t * 6) % 200 + 200) % 200 - 30, y = 10 + (i % 2) * 14; b.r(x, y + 3, 26, 6, 'white').r(x + 5, y, 14, 5, 'white'); }
    b.r(6, 42, 16, 30, 'teakLight').r(10, 30, 8, 14, 'teak').r(12, 34, 4, 4, 'white').r(12, 24, 4, 7, 'teakDark');
    b.r(128, 56, 26, 16, 'lime').r(132, 46, 18, 10, 'terracotta').r(139, 38, 4, 8, 'brass').r(138, 62, 6, 10, 'teakDark');
    const k = (t % LOOP) / LOOP, x = Math.round(14 + k * 110), y = Math.round(46 - Math.sin(k * Math.PI) * 32);
    for (let i = 1; i < 9; i++) if (x - i * 9 > 18) b.r(x - i * 9, Math.round(46 - Math.sin(((x - i * 9 - 14) / 110) * Math.PI) * 32) + 7, 3, 2, 'white');
    b.r(x, y + 4, 26, 8, 'steelLight').r(x + 22, y + 5, 7, 6, 'steelLight').r(x + 9, y - 4, 7, 9, 'steel').r(x + 9, y + 11, 7, 9, 'steel').r(x, y - 2, 5, 7, 'rani').r(x + 17, y + 6, 3, 3, 'indigo').r(x + 11, y + 6, 3, 3, 'indigo');
    who(b, 'rohan', 66, 48, 'wave', Math.floor(t * 2) % 2);
  },
  // Rings and marigolds.
  engaged(b, t) {
    room(b, 'raniDark', 'oxide', 'brass');
    for (let i = 0; i < 17; i++) b.o(i * 10, 8 + Math.round(Math.sin(i / 2 + t) * 2) + (i % 2) * 3, 4, 4, i % 2 ? 'marigold' : 'marigoldLight');
    who(b, 'poo', 63, 40, 'love', Math.floor(t * 2) % 2);
    for (const [x, d] of [[26, -1], [112, 1]]) { const y = 38 + Math.round(Math.sin(t * 2 + d) * 3); b.o(x + 11, y + 12, 11, 11, 'brass').o(x + 11, y + 12, 7, 7, 'raniDark').r(x + 7, y - 2, 8, 6, 'steelLight').r(x + 9, y - 3, 4, 2, 'white'); spark(b, x + 20 + d, y + 2); }
    rain(b, t);
  },
  // Wash your hands, then the bowl fills.
  kheer(b, t) {
    room(b, 'lime', 'stone', 'neem');
    who(b, 'nandini', 14, 40, 'speak', Math.floor(t * 3) % 2);
    const k = t % LOOP;
    b.r(66, 30, 14, 4, 'steelLight').r(76, 30, 4, 12, 'steel');
    if (k < 1.8) { for (let y = 34; y < 64; y += 5) b.r(68 + (Math.floor(t * 8 + y) % 2), y, 3, 4, 'water'); b.r(56, 62, 14, 8, 'skinA').r(70, 64, 14, 8, 'skinA').r(60, 58, 5, 5, 'skinCs'); for (let i = 0; i < 5; i++) b.o(58 + i * 7, 58 + Math.round(Math.sin(t * 6 + i) * 3), 2, 2, 'white'); }
    bowl(b, 108, 66, Math.max(0, Math.min(5, Math.round((k - 1.6) * 5))));
    if (k > 2.6) { spark(b, 112, 56); spark(b, 134, 60); }
  },
  // The train goes. He stays, with his samosa.
  train(b, t) {
    room(b, '#bfe0ea', 'stone2', 'teak');
    const x = Math.round(20 + ((t % LOOP) / LOOP) ** 2 * 190);
    for (const off of [0, 54]) { b.r(x + off, 26, 50, 34, 'indigo').r(x + off, 26, 50, 4, 'indigoLight').r(x + off + 6, 34, 12, 12, 'lime').r(x + off + 28, 34, 12, 12, 'lime').o(x + off + 10, 62, 5, 5, 'ink').o(x + off + 40, 62, 5, 5, 'ink'); }
    b.r(0, 66, 160, 3, 'steelDark');
    who(b, 'rohan', 20, 44, 'stand');
    b.g.fillStyle = '#d99a3d'; b.g.beginPath(); b.g.moveTo(50, 78); b.g.lineTo(68, 78); b.g.lineTo(59, 62); b.g.fill(); b.r(50, 77, 18, 3, 'teak').r(56, 70, 2, 2, 'teak').r(61, 73, 2, 2, 'teak');
    for (let i = 0; i < 3; i++) { const k = (t * .7 + i / 3) % 1; puff(b, 55 + i * 5, 60 - k * 14, 2, .6 * (1 - k)); }
  },
  // A bunch of dhaniya and two chillies drop into the bag.
  dhaniya(b, t) {
    room(b, 'lime', 'soil', 'neem');
    who(b, 'anjali', 20, 42, t % LOOP > 2 ? 'proud' : 'stand');
    const k = t % LOOP;
    const drop = (at, x, draw) => { const d = Math.max(0, Math.min(1, (k - at) / .7)); if (k > at) draw(x, Math.round(2 + d * d * 46)); };
    drop(.2, 98, (x, y) => { b.r(x + 6, y + 10, 3, 14, 'neemDark'); for (const [i, j] of [[0, 4], [7, 0], [13, 5], [4, 7], [10, 9]]) b.o(x + i, y + j, 4, 3, (i + j) % 2 ? 'neem' : 'neemLight'); });
    drop(1.1, 112, (x, y) => b.r(x, y + 4, 3, 14, 'neem').r(x, y, 3, 4, 'neemDark'));
    drop(1.7, 120, (x, y) => b.r(x, y + 4, 3, 14, '#d9362c').r(x, y, 3, 4, 'neemDark'));
    b.r(88, 56, 46, 32, '#b98a55').r(88, 56, 46, 4, 'teak').r(98, 46, 3, 12, 'teak').r(121, 46, 3, 12, 'teak').r(98, 46, 26, 3, 'teak').r(96, 68, 30, 10, 'lime');
  },
  // An old picture from the album.
  tape(b, t, story) {
    room(b, '#d9c19a', '#8d6a48', '#a9825a');
    const id = story?.people?.[0] ?? 'nandini';
    who(b, id, 46, 40, Math.floor(t * 2) % 2 ? 'wave' : 'proud', Math.floor(t * 4) % 2);
    who(b, id === 'dadi' ? 'yash' : 'dadi', 92, 42, 'clap', Math.floor(t * 3) % 2);
    for (let i = 0; i < 5; i++) { const y = 26 - ((t * 14 + i * 13) % 26); b.r(20 + i * 30, y + 8, 2, 9, 'ink').r(16 + i * 30, y + 16, 6, 4, 'ink'); }
    b.g.fillStyle = 'rgba(150,100,45,.28)'; b.g.fillRect(0, 0, 160, 96);
    if (Math.floor(t * 9) % 4 === 0) b.r((t * 97) % 160, 0, 1, 96, 'rgba(255,240,210,.5)');
  },
  // Anything that came in from the chat: the sender, telling it.
  other(b, t, story) {
    room(b, 'lime', 'oxide', 'terracotta');
    who(b, story?.by && story.by !== 'desk' ? story.by : 'dadi', 34, 40, 'speak', Math.floor(t * 3) % 2);
    b.r(82, 26, 60, 34, 'white').r(82, 26, 60, 3, 'lime3').r(76, 50, 8, 6, 'white');
    for (let i = 0; i < 3; i++) b.r(90, 34 + i * 8, 20 + ((i * 17) % 24), 3, Math.floor(t * 2) % 3 === i ? 'terracotta' : 'teak');
  },
};

export function drawScene(g, story, t, tape) {
  g.imageSmoothingEnabled = false;
  const id = tape ? 'tape' : story?.id in SCENES ? story.id : 'other';
  SCENES[id](brush(g), t % LOOP, tape ?? story);
}
export const sceneCanvas = () => canvas(SCENE_W, SCENE_H);

// The mark that lands on the screen when someone reacts.
export function drawMark(g, kind, t) {
  const b = brush(g);
  for (let i = 0; i < 8; i++) {
    const x = 8 + ((i * 41) % 144), y = 90 - ((t * 36 + i * 23) % 96);
    if (kind === 'love' || kind === 'hug') b.r(x, y, 4, 4, 'rani').r(x + 5, y, 4, 4, 'rani').r(x + 1, y + 3, 7, 3, 'rani').r(x + 3, y + 6, 3, 2, 'rani');
    else if (kind === 'clap' || kind === 'whistle') spark(b, x, y, 'marigoldLight');
    else if (kind === 'scold') b.r(x, y, 3, 8, '#d9362c').r(x, y + 10, 3, 3, '#d9362c');
    else if (kind === 'tease' || kind === 'laugh') b.r(x, y, 2, 7, 'ink').r(x + 2, y, 5, 2, 'ink').r(x + 2, y + 3, 4, 2, 'ink').r(x + 9, y, 2, 7, 'ink').r(x + 11, y + 3, 3, 2, 'ink').r(x + 14, y, 2, 7, 'ink');
    else petal(b, x, y, i);
  }
}
