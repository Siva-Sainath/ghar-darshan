// Shortest walk on the tile grid, four directions. A solid target means "as near as you can get".
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function findPath(from, to, isSolid) {
  const key = (x, y) => `${x},${y}`;
  const came = new Map([[key(from.x, from.y), null]]);
  const queue = [[from.x, from.y]];
  let best = [from.x, from.y], bestDist = Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  for (let i = 0; i < queue.length && bestDist; i++) {
    const [x, y] = queue[i];
    for (const [dx, dy] of STEPS) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (came.has(k) || isSolid(nx, ny)) continue;
      came.set(k, [x, y]);
      queue.push([nx, ny]);
      const d = Math.abs(nx - to.x) + Math.abs(ny - to.y);
      if (d < bestDist) { best = [nx, ny]; bestDist = d; }
    }
  }
  const path = [];
  for (let at = best; at; at = came.get(key(at[0], at[1]))) path.unshift({ x: at[0], y: at[1] });
  return path.slice(1);
}
