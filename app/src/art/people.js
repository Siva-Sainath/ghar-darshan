// The family, 16x24. One body plan; hair, clothes and height make each of them readable as a silhouette.
import { make, outline, flip, brush, canvas } from './draw.js';

// Heads are 12 wide and 11 tall. H hair, h hair light, S skin, s skin shade, e eye, m mouth, c cheek.
const FACE = [
  '....HHHH....',
  '..HHhhHHHH..',
  '.HHhHHHHHHH.',
  '.HHHHHHHHHH.',
  'HHHSSSSSSHHH',
  'HHSSSSSSSSHH',
  'HSSeSSSSeSSH',
  '.SSeSSSSeSS.',
  '.ScSSSSSScS.',
  '..SSSmmSSS..',
  '...sssssS...',
];
const BACK = [
  '....HHHH....',
  '..HHhhHHHH..',
  '.HHhHHHHHHH.',
  '.HhHHHHHHHH.',
  'HHHHHHHHHHHH',
  'HHHHHHHHHHHH',
  'HHHHHHHHHHHH',
  '.HHHHHHHHHH.',
  '.HHHHHHHHHH.',
  '..SHHHHHHS..',
  '...ssssss...',
];
// Facing left.
const SIDE = [
  '....HHHH....',
  '..HHhhHHHH..',
  '.HhhHHHHHHH.',
  '.HHHHHHHHHHH',
  '.SSSHHHHHHHH',
  '.SSSSHHHHHHH',
  '.eSSSSsSHHHH',
  'SeSSSSSSHHH.',
  '.ScSSSSSHH..',
  '.mSSSSSSH...',
  '...sssss....',
];

// Dadi: hair parted in the middle and drawn back, ears showing, the bun a separate ball.
const DADI = {
  down: ['............', '...HHHHHH...', '.HHHHssHHHH.', '.HHHSssSHHH.', '.HHSSSSSSHH.', '.HSSSSSSSSH.', 'SHSeSSSSeSHS', 'sSSeSSSSeSSs', '.ScSSSSSScS.', '..SSSmmSSS..', '...sssssS...'],
  up: ['............', '...HHHHHH...', '.HHHHHHHHHH.', '.HHHHssHHHH.', '.HHHHHHHHHH.', '.HHHHHHHHHH.', 'SHHHHHHHHHHS', 'sHHHHHHHHHHs', '..HHHHHHHH..', '..SssssssS..', '...ssssss...'],
  left: ['............', '...HHHHH....', '.HHHHHHHH...', '.SSHHHHHH...', '.SSSSHHHH...', '.SSSSSHHH...', '.eSSSSsSH...', 'SeSSSSsSH...', '.ScSSSSHH...', '.mSSSSSH....', '...sssss....'],
};

export const LOOK = {
  dadi: { skin: 'B', hair: 'white', light: 'white', shade: 'whiteShade', short: true, style: 'bun', glasses: 'round', wear: 'saree', main: 'lime', dark: 'lime3', trim: 'terracotta', blouse: 'terracottaDark' },
  yash: { skin: 'A', hair: 'grey', light: 'greyLight', style: 'thin', glasses: 'square', moustache: 'grey', wear: 'waistcoat', main: 'indigo', dark: 'indigoDark', trim: 'lime', pant: 'lime2' },
  nandini: { skin: 'C', hair: 'hair', light: 'hairLight', style: 'plait', bindi: true, wear: 'saree', main: 'rani', dark: 'raniDark', trim: 'brass' },
  rahul: { skin: 'A', hair: 'hair', light: 'hairLight', style: 'crop', beard: true, wear: 'sweater', main: 'indigo', dark: 'indigoDark', trim: 'indigoLight', pant: 'teakDark' },
  anjali: { skin: 'C', hair: 'hair', light: 'hairLight', style: 'pony', bindi: true, wear: 'kurta', main: 'marigold', dark: 'terracotta', trim: 'neem', pant: 'neemDark' },
  rohan: { skin: 'B', hair: 'hair', light: 'hairLight', style: 'messy', wear: 'hoodie', main: '#cf3d33', dark: '#97282a', trim: 'lime', pant: 'steelDark' },
  poo: { skin: 'C', hair: '#4a2618', light: '#83472a', style: 'long', shades: true, wear: 'top', main: '#f27ba5', dark: 'rani', trim: 'lime', pant: 'indigoLight' },
  krish: { skin: 'A', hair: 'hair', light: 'hairLight', short: true, style: 'bowl', wear: 'uniform', main: 'steelLight', dark: 'steel', trim: '#cf3d33', pant: 'indigoDark' },
};

const DIRS = ['down', 'up', 'left', 'right'];

function paint(b, look, dir, frame, pose) {
  const skin = `skin${look.skin}`, shade = `skin${look.skin}s`;
  const short = look.short ? 3 : 0;
  const step = frame % 2 === 1, bob = step ? 1 : 0;
  const sit = pose === 'sit';
  const top = 1 + short + bob + (sit ? 3 : 0);
  const torsoY = top + 11, torsoH = look.short ? 5 : 6;
  const legY = torsoY + torsoH, legH = Math.max(2, 23 - legY);
  const side = dir === 'left';
  const key = { H: look.hair, h: look.light, S: skin, s: shade, e: 'ink', m: shade, c: skin === 'skinB' ? '#c9775a' : '#e8927a' };
  if (look.short && look.style === 'bowl') key.m = '#a8573f';

  // Hair that falls behind the body goes first.
  if (look.style === 'long' && dir !== 'up') {
    if (side) b.r(8, top + 6, 5, 11, look.hair).r(9, top + 8, 1, 7, look.light);
    else b.r(2, top + 5, 12, 11, look.hair).r(2, top + 16, 3, 1, look.hair).r(11, top + 16, 3, 1, look.hair);
  }

  // Legs and feet.
  if (look.wear === 'saree') {
    const flare = side ? [4, 8] : [3, 10];
    b.r(flare[0], legY, flare[1], legH - 1, look.main);
    b.r(flare[0], legY + legH - 2, flare[1], 1, look.trim);
    if (!side) b.r(7, legY, 1, legH - 2, look.dark).r(10, legY, 1, legH - 2, look.dark);
    else b.r(6, legY, 1, legH - 2, look.dark);
    b.r(flare[0] + 1 + (frame === 1 ? -1 : 0), legY + legH - 1, 2, 1, 'teakDark');
    b.r(flare[0] + flare[1] - 3 + (frame === 3 ? 1 : 0), legY + legH - 1, 2, 1, 'teakDark');
  } else if (sit) {
    b.r(3, legY, 10, 2, look.pant).r(2, legY + 1, 3, 2, look.pant).r(11, legY + 1, 3, 2, look.pant).r(5, legY + 2, 6, 1, 'teakDark');
  } else if (side) {
    const spread = step ? 2 : 0;
    b.r(6 - spread, legY, 3, legH - 1, look.pant).r(8 + spread - (step ? 0 : 1), legY, 2, legH - 1, look.pant);
    b.r(5 - spread, legY + legH - 1, 4, 1, 'teakDark').r(8 + spread - (step ? 0 : 1), legY + legH - 1, 3, 1, 'teakDark');
  } else {
    const l = frame === 1 ? 1 : 0, r = frame === 3 ? 1 : 0;
    b.r(5, legY, 3, legH - 1 - l, look.pant).r(8, legY, 3, legH - 1 - r, look.pant);
    b.r(4, legY + legH - 1 - l, 4, 1, 'teakDark').r(8, legY + legH - 1 - r, 4, 1, 'teakDark');
    b.p(7, legY + 1, 'ink').p(8, legY + 1, 'ink');
  }

  // Torso and arms.
  const swing = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  if (side) {
    b.r(5, torsoY, 7, torsoH, look.main).r(10, torsoY, 2, torsoH, look.dark);
    if (look.wear === 'saree') b.line(5, torsoY + torsoH - 2, 10, torsoY, look.trim).line(5, torsoY + torsoH - 1, 11, torsoY, look.trim);
    if (look.wear === 'waistcoat') b.r(5, torsoY, 2, torsoH, look.trim).r(6, torsoY + torsoH - 1, 6, 1, look.trim);
    if (look.wear === 'kurta') b.r(6, torsoY, 3, torsoH + 2, look.trim).r(5, torsoY + torsoH, 7, 2, look.main).r(6, torsoY + torsoH, 3, 2, look.trim);
    if (look.wear === 'hoodie') b.r(10, torsoY - 1, 3, 3, look.dark).r(6, torsoY + 3, 4, 2, look.dark);
    if (look.wear === 'uniform') b.r(6, torsoY, 1, 4, look.trim).r(9, torsoY, 3, 4, 'indigoLight');
    const ax = 7 + swing;
    b.r(ax, torsoY + 1, 3, torsoH - 2, look.wear === 'waistcoat' ? look.trim : look.dark);
    b.r(ax, torsoY + torsoH - 1, 2, 2, skin);
  } else {
    b.r(4, torsoY, 8, torsoH, look.main);
    const armsUp = pose === 'listen' || pose === 'think' || pose === 'wave' || pose === 'speak';
    const sleeve = look.wear === 'waistcoat' ? look.trim : look.wear === 'saree' ? look.blouse ?? look.dark : look.main;
    for (const [x, s, right] of [[2, swing, false], [12, -swing, true]]) {
      if (right && armsUp) continue;
      const dy = s > 0 ? -1 : 0;
      b.r(x, torsoY + 1, 2, torsoH - 2 + dy, sleeve).r(x, torsoY + torsoH - 1 + dy, 2, 2, skin);
    }
    b.r(4, torsoY + 1, 1, torsoH - 1, look.dark).r(11, torsoY + 1, 1, torsoH - 1, look.dark);
    const front = dir === 'down';
    switch (look.wear) {
      case 'saree':
        if (front) b.line(4, torsoY + torsoH - 1, 10, torsoY, look.trim).line(5, torsoY + torsoH - 1, 11, torsoY, look.trim).line(6, torsoY + torsoH - 1, 11, torsoY + 1, look.dark).r(6, torsoY, 2, 1, skin);
        else b.line(11, torsoY + torsoH - 1, 5, torsoY, look.trim).r(4, torsoY + torsoH - 1, 8, 1, look.dark);
        break;
      case 'waistcoat':
        if (front) b.r(7, torsoY, 2, torsoH, look.trim).p(7, torsoY + 2, 'brass').p(7, torsoY + 4, 'brass').r(5, torsoY + 1, 1, 1, look.trim);
        b.r(4, torsoY + torsoH, 8, 1, look.trim);
        break;
      case 'sweater':
        if (front) b.r(6, torsoY, 4, 1, 'lime').p(7, torsoY + 1, 'lime').p(8, torsoY + 1, 'lime');
        b.r(5, torsoY + 3, 6, 1, look.trim).r(4, torsoY + torsoH - 1, 8, 1, look.dark);
        break;
      case 'kurta':
        b.r(4, torsoY + torsoH, 8, 2, look.main).r(3, torsoY + torsoH + 1, 10, 1, look.dark);
        if (front) b.r(4, torsoY, 2, torsoH + 1, look.trim).r(10, torsoY, 2, torsoH - 1, look.trim).line(6, torsoY + 1, 10, torsoY + 1, look.trim).p(7, torsoY + 3, 'brassLight').p(8, torsoY + 4, 'brassLight');
        else b.r(5, torsoY + 1, 6, 2, look.trim).r(9, torsoY + 3, 2, torsoH, look.trim);
        break;
      case 'hoodie':
        if (front) b.r(5, torsoY, 1, 2, look.dark).r(10, torsoY, 1, 2, look.dark).p(7, torsoY + 1, look.trim).p(7, torsoY + 2, look.trim).p(8, torsoY + 1, look.trim).r(5, torsoY + 3, 6, 2, look.dark);
        else b.r(5, torsoY - 1, 6, 4, look.dark).r(6, torsoY, 4, 2, look.main);
        break;
      case 'top':
        if (front) b.r(6, torsoY, 4, 1, skin).p(7, torsoY + 1, 'brassLight').r(4, torsoY + torsoH - 1, 8, 1, look.trim);
        break;
      case 'uniform':
        if (front) b.r(6, torsoY, 4, 1, 'white').r(7, torsoY + 1, 2, 3, look.trim).p(7, torsoY + 4, look.trim).r(5, torsoY, 1, 4, 'teak').r(10, torsoY, 1, 4, 'teak');
        else b.r(4, torsoY, 8, torsoH, 'indigoLight').r(5, torsoY + 2, 6, 2, 'indigo').p(8, torsoY + 1, 'brassLight');
        b.r(4, torsoY + torsoH - 1, 8, 1, look.pant);
        break;
    }
    // A raised hand: to the ear when listening, to the chin when thinking, up high when waving.
    if (armsUp) {
      if (pose === 'wave') b.r(12, torsoY - 2, 2, 4, sleeve).r(13 - (frame % 2), torsoY - 5, 2, 3, skin);
    }
  }

  // Head.
  // A tilted head for listening and thinking.
  const tilt = pose === 'listen' ? 1 : pose === 'think' ? -1 : 0;
  b.g.save();
  b.g.translate(tilt, 0);
  const head = look.style === 'bun' ? DADI[side ? 'left' : dir] : dir === 'up' ? BACK : side ? SIDE : FACE;
  b.m(2, top, head, key);

  // Hair styles change the outline of the head.
  switch (look.style) {
    case 'bun': {
      const ball = (x, y) => b.r(x + 1, y, 3, 1, look.hair).r(x, y + 1, 5, 2, look.hair).r(x + 1, y + 3, 3, 1, look.shade).p(x + 3, y + 2, look.shade);
      if (dir === 'down') { ball(5, top - 3); b.r(5, top + 1, 6, 1, 'ink'); }
      else if (dir === 'up') { b.r(4, top + 2, 8, 7, 'ink'); b.r(5, top + 3, 6, 5, look.hair).r(6, top + 2, 4, 1, look.hair).r(6, top + 8, 4, 1, look.shade).r(8, top + 4, 2, 3, look.shade); }
      else { b.r(11, top + 2, 1, 5, 'ink'); b.r(12, top + 2, 2, 1, look.hair).r(12, top + 3, 3, 3, look.hair).r(12, top + 6, 2, 1, look.shade); }
      break;
    }
    case 'thin':
      if (dir === 'down') b.r(5, top + 2, 6, 3, skin).r(4, top + 3, 8, 2, skin).p(6, top + 2, 'white').p(3, top + 5, look.hair).p(12, top + 5, look.hair).p(5, top + 1, look.light);
      else if (dir === 'up') b.r(5, top + 1, 6, 3, skin).p(6, top + 2, 'white');
      else b.r(3, top + 1, 5, 3, skin).p(4, top + 2, 'white');
      break;
    case 'plait':
      if (dir === 'down') { b.r(7, top + 2, 2, 2, '#c22e2e'); for (let y = 0; y < 9; y++) b.r(y > 4 ? 3 : 2, top + 7 + y, 3, 1, look.hair).p((y > 4 ? 3 : 2) + (y % 2 ? 0 : 1), top + 7 + y, look.light); b.r(3, top + 16, 2, 1, 'marigold').p(3, top + 17, look.hair); b.r(3, top + 2, 1, 2, 'marigoldLight').p(4, top + 1, 'marigoldLight'); }
      else if (dir === 'up') { for (let y = 0; y < 10; y++) b.r(6, top + 8 + y, 4, 1, look.hair).r(6 + (y % 2) * 2, top + 8 + y, 2, 1, look.light); b.r(7, top + 18, 2, 1, 'marigold'); b.r(4, top + 7, 8, 2, 'marigoldLight').r(5, top + 7, 1, 2, 'white').r(9, top + 7, 1, 2, 'white'); }
      else { for (let y = 0; y < 9; y++) b.r(10 + (y > 3 ? 1 : 0), top + 7 + y, 3, 1, look.hair).p(11 + (y % 2), top + 7 + y, look.light); b.r(11, top + 16, 2, 1, 'marigold').r(9, top + 4, 2, 3, 'marigoldLight'); }
      break;
    case 'crop':
      if (dir === 'down') b.r(4, top + 1, 2, 1, look.light).p(5, top + 4, look.hair).r(5, top + 3, 4, 1, look.hair);
      break;
    case 'pony':
      if (dir === 'down') b.o(13, top + 4, 1, 3, look.hair).p(12, top + 2, 'neem').p(13, top + 2, 'neem').r(13, top + 7, 2, 4, look.hair).r(5, top + 4, 3, 1, look.hair);
      else if (dir === 'up') b.r(7, top + 2, 3, 2, 'neem').r(6, top + 4, 5, 9, look.hair).r(7, top + 5, 1, 6, look.light).r(7, top + 13, 3, 2, look.hair);
      else b.p(11, top + 2, 'neem').p(11, top + 3, 'neem').r(12, top + 3, 3, 4, look.hair).r(13, top + 7, 2, 5, look.hair);
      break;
    case 'messy':
      b.m(2, top - 2, ['..H..HH..H..', '.HHH.HH.HHH.', 'HHHHHHHHHHHH'], { H: look.hair });
      if (dir === 'down') b.r(4, top + 4, 3, 1, look.hair).p(5, top + 5, look.hair).p(10, top + 4, look.hair).p(2, top + 3, look.hair).p(13, top + 3, look.hair);
      break;
    case 'long':
      if (dir === 'down') b.r(2, top + 3, 2, 8, look.hair).r(12, top + 3, 2, 8, look.hair).p(2, top + 6, look.light).p(13, top + 8, look.light).r(4, top + 4, 3, 1, look.hair);
      else if (dir === 'up') b.r(2, top + 4, 12, 12, look.hair).r(3, top + 16, 3, 1, look.hair).r(10, top + 16, 3, 1, look.hair).r(5, top + 5, 1, 9, look.light).r(10, top + 7, 1, 8, look.light);
      else b.r(8, top + 3, 5, 6, look.hair);
      break;
    case 'bowl':
      if (dir === 'down') b.r(3, top + 3, 10, 2, look.hair).r(3, top + 4, 10, 1, look.hair).p(4, top + 5, look.hair).p(11, top + 5, look.hair).r(5, top + 2, 3, 1, look.light);
      else if (dir === 'up') b.r(3, top + 7, 10, 1, look.hair);
      else b.r(3, top + 3, 5, 2, look.hair);
      break;
  }

  // The face.
  if (dir !== 'up') {
    const front = dir === 'down', ey = top + 6;
    if (pose === 'blink') {
      if (front) b.p(5, ey, skin).p(10, ey, skin).r(4, ey + 1, 2, 1, 'ink').r(10, ey + 1, 2, 1, 'ink');
      else b.p(3, ey, skin).r(3, ey + 1, 2, 1, 'ink');
    }
    if (pose === 'speak' && frame % 2 === 0) {
      if (front) b.r(7, top + 9, 2, 2, 'ink').r(7, top + 10, 2, 1, '#c9575a');
      else b.r(3, top + 9, 2, 1, 'ink');
    }
    if (look.beard) {
      if (front) b.r(3, top + 8, 1, 2, look.hair).r(12, top + 8, 1, 2, look.hair).r(4, top + 9, 8, 2, look.hair).r(7, top + 9, 2, 1, pose === 'speak' && frame % 2 === 0 ? 'ink' : '#b9655a').r(6, top + 10, 4, 1, look.hair);
      else b.r(3, top + 9, 5, 2, look.hair).r(7, top + 7, 2, 2, look.hair).p(3, top + 9, '#b9655a');
    }
    if (look.moustache) {
      if (front) b.r(6, top + 8, 4, 1, look.moustache).p(5, top + 9, look.moustache).p(10, top + 9, look.moustache);
      else b.r(2, top + 8, 3, 1, look.moustache);
    }
    if (look.glasses) {
      const rim = look.glasses === 'round' ? 'brassDark' : '#4a3a44';
      if (front) {
        for (const x of [4, 9]) {
          // Dadi wears little half-moons; Yash, full square frames.
          if (look.glasses === 'square') b.r(x, ey - 1, 3, 1, rim).r(x, ey, 1, 2, rim).r(x + 2, ey, 1, 2, rim).r(x, ey + 2, 3, 1, rim);
          else b.p(x, ey + 1, rim).p(x + 2, ey + 1, rim).p(x + 1, ey + 2, rim);
        }
        b.r(7, ey, 2, 1, rim);
      } else b.p(3, ey - 1, rim).r(2, ey, 1, 2, rim).r(4, ey, 1, 2, rim).p(3, ey + 2, rim).r(5, ey, 4, 1, rim);
    }
    if (look.bindi && front) b.p(7, top + 5, '#c22e2e').p(8, top + 5, '#c22e2e');
    if (look.bindi && !front) b.p(2, top + 5, '#c22e2e');
  }
  if (look.shades) {
    if (dir === 'down') b.r(3, top + 1, 4, 2, 'ink').r(9, top + 1, 4, 2, 'ink').r(7, top + 1, 2, 1, 'brass').p(4, top + 1, 'indigoLight').p(10, top + 1, 'indigoLight');
    else if (dir === 'left') b.r(2, top + 2, 4, 2, 'ink').p(3, top + 2, 'indigoLight').r(6, top + 2, 4, 1, 'brass');
  }
  b.g.restore();

  // Poses must read by silhouette at house size.
  if (dir === 'down') {
    const sleeve = look.wear === 'waistcoat' ? look.trim : look.wear === 'saree' ? look.blouse ?? look.dark : look.main;
    // Listening: elbow right out, a big open hand behind the ear.
    if (pose === 'listen') b.r(12, torsoY + 1, 3, 3, sleeve).r(13, torsoY - 2, 3, 4, sleeve).r(13, torsoY - 7, 3, 5, skin).r(14, torsoY - 6, 1, 3, shade);
    // Thinking: fist under the chin, the other arm folded across.
    if (pose === 'think') b.r(10, torsoY + 1, 3, 2, sleeve).r(7, torsoY - 2, 3, 3, skin).p(9, torsoY - 3, skin).r(3, torsoY + 3, 9, 2, sleeve).p(11, torsoY + 3, skin);
    // Speaking: a hand held out to the side, mouth open.
    if (pose === 'speak') b.r(11, torsoY + 2, 3, 2, sleeve).r(13, torsoY + 1 - (frame % 2), 3, 2, skin);
  }
}

const cache = new Map();
// pose: stand | blink | listen | think | speak | wave | sit
export function person(id, dir = 'down', frame = 0, pose = 'stand') {
  const key = `${id}|${dir}|${frame}|${pose}`;
  let hit = cache.get(key);
  if (hit) return hit;
  if (dir === 'right') hit = flip(person(id, 'left', frame, pose));
  else hit = outline(make(17, 25, b => { b.g.translate(0, 1); paint(b, LOOK[id], dir, frame, pose); }), undefined, true);
  cache.set(key, hit);
  return hit;
}

// Head and shoulders, 24x24, for cards.
export function portrait(id) {
  const key = `portrait|${id}`;
  if (cache.has(key)) return cache.get(key);
  const full = person(id), out = canvas(24, 24), b = brush(out.getContext('2d'));
  const short = LOOK[id].short ? 3 : 0;
  b.r(1, 1, 22, 22, 'lime2').r(1, 17, 22, 6, 'lime3');
  b.g.drawImage(full, 0, Math.max(0, short - 1), 16, 20, 4, 3, 16, 20);
  b.r(0, 1, 1, 22, 'teakDark').r(23, 1, 1, 22, 'teakDark').r(1, 0, 22, 1, 'teakDark').r(1, 23, 22, 1, 'teakDark');
  cache.set(key, out);
  return out;
}

export { DIRS };
