// Name to canvas. The sheets are for checking the art.
import { prop, PROP_NAMES } from './props.js';
import { floor, cap, capV, face, lowWall } from './tiles.js';

export function sheet(which) {
  if (which === 'props') return PROP_NAMES.map(n => [n, prop(n)]);
  return [...['floorK', 'floorL', 'floorS', 'court', 'grass', 'path', 'step'].flatMap(k => [[k, floor(k, 1, 1)], [k, floor(k, 2, 5)], [k, floor(k, 7, 3)]]),
    ['cap', cap()], ['capV', capV()], ['low', lowWall()], ...['kitchen', 'living', 'study'].flatMap(r => [[r, face(r, true)], [r, face(r, false)]])];
}
