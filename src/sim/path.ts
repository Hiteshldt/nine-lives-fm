import { dist } from './geometry.ts';
import { blockAt, blocksWalking, circleHits, type Grid } from './grid.ts';
import type { Vec } from './types.ts';

const DIRS: readonly [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

const walkable = (g: Grid, x: number, y: number): boolean => !blocksWalking(blockAt(g, x, y));

/** Every tile a walker can reach from `from`, as a set of tile indexes. */
export function reachable(g: Grid, from: Vec): Set<number> {
  const start = Math.floor(from.y) * g.width + Math.floor(from.x);
  const seen = new Set([start]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const x = queue[i]! % g.width;
    const y = Math.floor(queue[i]! / g.width);
    for (const [dx, dy, cost] of DIRS) {
      if (cost !== 1 || !walkable(g, x + dx, y + dy)) continue;
      const next = (y + dy) * g.width + x + dx;
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/** The closest spot to `at` that is inside `area`. Used when a noise comes from somewhere a dog can't stand. */
export function nearestIn(g: Grid, area: Set<number>, at: Vec): Vec {
  const here = Math.floor(at.y) * g.width + Math.floor(at.x);
  if (area.has(here)) return { x: at.x, y: at.y };
  let best: Vec = at;
  let bestD = Infinity;
  for (const index of area) {
    const spot = { x: (index % g.width) + 0.5, y: Math.floor(index / g.width) + 0.5 };
    const d = dist(spot, at);
    if (d < bestD) {
      bestD = d;
      best = spot;
    }
  }
  return best;
}

/** True if a circle can slide straight from a to b. */
export function clearRun(g: Grid, a: Vec, b: Vec, r: number): boolean {
  const steps = Math.max(1, Math.ceil(dist(a, b) / 0.2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (circleHits(g, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, r, blocksWalking)) return false;
  }
  return true;
}

/** A* over tiles, then the corners are pulled tight so dogs run in straight lines instead of staircases. */
export function findPath(g: Grid, from: Vec, to: Vec, r: number): Vec[] {
  // A target can be inside a box or against a post. Approach its near edge.
  if (circleHits(g, to, r, blocksWalking)) {
    const length = dist(from, to);
    let free: Vec | undefined;
    for (let i = 1; i <= 24 && i * 0.06 < length; i++) {
      const t = (i * 0.06) / length;
      const p = { x: to.x + (from.x - to.x) * t, y: to.y + (from.y - to.y) * t };
      if (!circleHits(g, p, r, blocksWalking)) {
        free = p;
        break;
      }
    }
    if (!free) return [];
    to = free;
  }
  if (clearRun(g, from, to, r)) return [{ x: to.x, y: to.y }];
  const size = g.width * g.height;
  const start = Math.floor(from.y) * g.width + Math.floor(from.x);
  const goal = Math.floor(to.y) * g.width + Math.floor(to.x);
  const cost = new Float32Array(size).fill(Infinity);
  const guess = new Float32Array(size).fill(Infinity);
  const cameFrom = new Int32Array(size).fill(-1);
  const closed = new Uint8Array(size);
  const open = [start];
  const heuristic = (i: number): number => Math.hypot((i % g.width) - (goal % g.width), Math.floor(i / g.width) - Math.floor(goal / g.width));
  cost[start] = 0;
  guess[start] = heuristic(start);

  while (open.length > 0) {
    let pick = 0;
    for (let i = 1; i < open.length; i++) if (guess[open[i]!]! < guess[open[pick]!]!) pick = i;
    const current = open[pick]!;
    open[pick] = open[open.length - 1]!;
    open.pop();
    if (current === goal) break;
    if (closed[current]) continue;
    closed[current] = 1;
    const x = current % g.width;
    const y = Math.floor(current / g.width);
    for (const [dx, dy, stepCost] of DIRS) {
      if (!walkable(g, x + dx, y + dy)) continue;
      // No squeezing diagonally between two corners.
      if (stepCost !== 1 && (!walkable(g, x + dx, y) || !walkable(g, x, y + dy))) continue;
      const next = (y + dy) * g.width + x + dx;
      const total = cost[current]! + stepCost;
      if (total >= cost[next]!) continue;
      const a = current === start ? from : { x: x + 0.5, y: y + 0.5 };
      const b = next === goal ? to : { x: x + dx + 0.5, y: y + dy + 0.5 };
      if (!clearRun(g, a, b, r)) continue;
      cost[next] = total;
      guess[next] = total + heuristic(next);
      cameFrom[next] = current;
      open.push(next);
    }
  }
  if (cameFrom[goal] === -1) return [];

  const tiles: Vec[] = [{ x: to.x, y: to.y }];
  for (let i = cameFrom[goal]!; i !== -1 && i !== start; i = cameFrom[i]!) {
    tiles.push({ x: (i % g.width) + 0.5, y: Math.floor(i / g.width) + 0.5 });
  }
  tiles.reverse();

  const path: Vec[] = [];
  let anchor = from;
  for (let i = 0; i < tiles.length; i++) {
    const next = tiles[i + 1];
    if (next && clearRun(g, anchor, next, r)) continue;
    path.push(tiles[i]!);
    anchor = tiles[i]!;
  }
  return path;
}
