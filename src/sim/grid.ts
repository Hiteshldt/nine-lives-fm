import { dist } from './geometry.ts';
import type { Block, FurnitureKind, LevelDef, Surface, Vec } from './types.ts';

/** What each character in a level map means. */
export const LEGEND: Record<string, { surface: Surface; block: Block }> = {
  '.': { surface: 'stone', block: 'open' },
  ':': { surface: 'cobble', block: 'open' },
  '"': { surface: 'grass', block: 'open' },
  '%': { surface: 'leaves', block: 'open' },
  '~': { surface: 'soil', block: 'open' },
  ',': { surface: 'gravel', block: 'open' },
  _: { surface: 'tarmac', block: 'open' },
  '=': { surface: 'planks', block: 'open' },
  '#': { surface: 'stone', block: 'wall' },
  B: { surface: 'tarmac', block: 'wall' }, // boat
  T: { surface: 'grass', block: 'wall' }, // trees, greenhouse, the edge of the world
  H: { surface: 'grass', block: 'fence' }, // hedge
  F: { surface: 'grass', block: 'fence' }, // wooden fence on grass
  f: { surface: 'gravel', block: 'fence' }, // wooden fence on gravel
  X: { surface: 'gravel', block: 'wall' }, // tower of old TVs
  o: { surface: 'gravel', block: 'low' }, // small junk pile
  v: { surface: 'soil', block: 'low' }, // compost
  w: { surface: 'grass', block: 'low' }, // pond
};

/** A horizontal segment with round ends. Half is the distance to either end, before adding the radius. */
interface Footprint {
  at: Vec;
  r: number;
  half?: number;
  low?: boolean;
  prop?: string;
}
const BASE: Record<FurnitureKind | 'lamp', Omit<Footprint, 'at'>> = {
  lamp: { r: 0.23 },
  postbox: { r: 0.4 },
  bin: { r: 0.38 },
  cone: { r: 0.26, low: true },
  bench: { half: 0.89, r: 0.29 },
  noticeboard: { half: 0.84, r: 0.46 },
};

export interface Grid {
  width: number;
  height: number;
  rows: string[];
  surfaces: Surface[];
  blocks: Block[];
  posts: Footprint[];
}

/** The TV is just behind the standing spot for the theft. */
export const tvBase = (loot: Vec): Vec => ({ x: loot.x, y: loot.y - 1.5 });

export function gridFor(level: LevelDef): Grid {
  const standing = [...level.lamps.map((l) => ({ kind: 'lamp' as const, at: l.at })), ...level.furniture];
  const posts: Footprint[] = standing.map(({ kind, at }) => ({ at, ...BASE[kind] }));
  for (const { at, id } of level.props) posts.push({ at, r: 0.29, low: true, prop: id });
  for (const { at } of level.boxes) posts.push({ at, r: 0.28, half: 0.28, low: true });
  return parseGrid(level.rows, posts);
}

export function parseGrid(rows: string[], posts: Grid['posts'] = []): Grid {
  const width = rows[0]?.length ?? 0;
  const surfaces: Surface[] = [];
  const blocks: Block[] = [];
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Map row ${y} is ${row.length} tiles wide, expected ${width}`);
    for (const char of row) {
      const tile = LEGEND[char];
      if (!tile) throw new Error(`Unknown map character "${char}" in row ${y}`);
      surfaces.push(tile.surface);
      blocks.push(tile.block);
    }
  });
  return { width, height: rows.length, rows, surfaces, blocks, posts };
}

export function blockAt(g: Grid, x: number, y: number): Block {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= g.width || ty >= g.height) return 'wall';
  return g.blocks[ty * g.width + tx]!;
}

export function surfaceAt(g: Grid, at: Vec): Surface {
  const tx = Math.floor(at.x);
  const ty = Math.floor(at.y);
  if (tx < 0 || ty < 0 || tx >= g.width || ty >= g.height) return 'stone';
  return g.surfaces[ty * g.width + tx]!;
}

export const blocksWalking = (b: Block): boolean => b !== 'open';
export const blocksFlying = (b: Block): boolean => b === 'wall';
export const blocksSight = (b: Block): boolean => b === 'wall' || b === 'fence';

/** Visits every tile a line passes through, in order, until `visit` returns true or the line ends. */
export function walkLine(g: Grid, from: Vec, dx: number, dy: number, max: number, visit: (b: Block, travelled: number) => boolean): number {
  let tx = Math.floor(from.x);
  let ty = Math.floor(from.y);
  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  const perX = dx === 0 ? Infinity : Math.abs(1 / dx);
  const perY = dy === 0 ? Infinity : Math.abs(1 / dy);
  let nextX = dx === 0 ? Infinity : (stepX > 0 ? tx + 1 - from.x : from.x - tx) * perX;
  let nextY = dy === 0 ? Infinity : (stepY > 0 ? ty + 1 - from.y : from.y - ty) * perY;
  let travelled = 0;
  while (travelled <= max) {
    if (visit(blockAt(g, tx, ty), travelled)) return travelled;
    if (nextX < nextY) {
      travelled = nextX;
      nextX += perX;
      tx += stepX;
    } else {
      travelled = nextY;
      nextY += perY;
      ty += stepY;
    }
  }
  return max;
}

/** Distance to the first thing that blocks sight, or `max`. */
export function castSight(g: Grid, from: Vec, angle: number, max: number): number {
  return walkLine(g, from, Math.cos(angle), Math.sin(angle), max, blocksSight);
}

export function canSeeBetween(g: Grid, a: Vec, b: Vec): boolean {
  const d = dist(a, b);
  if (d < 1e-6) return true;
  return walkLine(g, a, (b.x - a.x) / d, (b.y - a.y) / d, d, blocksSight) >= d;
}

/** How many separate buildings and fences a sound has to get past. A long building still counts once. */
export function barriersBetween(g: Grid, a: Vec, b: Vec): { walls: number; fences: number } {
  const count = { walls: 0, fences: 0 };
  const d = dist(a, b);
  if (d < 1e-6) return count;
  let previous: Block = 'open';
  walkLine(g, a, (b.x - a.x) / d, (b.y - a.y) / d, d, (block) => {
    if (block !== previous) {
      if (block === 'wall') count.walls += 1;
      if (block === 'fence') count.fences += 1;
    }
    previous = block;
    return false;
  });
  return count;
}

export function circleHits(g: Grid, at: Vec, r: number, solid: (b: Block) => boolean): boolean {
  for (let ty = Math.floor(at.y - r); ty <= Math.floor(at.y + r); ty++) {
    for (let tx = Math.floor(at.x - r); tx <= Math.floor(at.x + r); tx++) {
      if (!solid(blockAt(g, tx, ty))) continue;
      const nx = Math.min(tx + 1, Math.max(tx, at.x));
      const ny = Math.min(ty + 1, Math.max(ty, at.y));
      if ((at.x - nx) ** 2 + (at.y - ny) ** 2 < r * r - 1e-9) return true;
    }
  }
  for (const post of g.posts) {
    const gap = post.r + r,
      dy = at.y - post.at.y;
    if (Math.abs(dy) >= gap || !solid(post.low ? 'low' : 'wall')) continue;
    const dx = Math.max(0, Math.abs(at.x - post.at.x) - (post.half ?? 0));
    if (dx * dx + dy * dy < gap * gap - 1e-9) return true;
  }
  return false;
}

/** Pushes a circle out of anything solid, so walking into a wall at an angle slides along it. */
export function pushOut(g: Grid, at: Vec, r: number, solid: (b: Block) => boolean): Vec {
  const p = { x: at.x, y: at.y };
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let ty = Math.floor(p.y - r); ty <= Math.floor(p.y + r); ty++) {
      for (let tx = Math.floor(p.x - r); tx <= Math.floor(p.x + r); tx++) {
        if (!solid(blockAt(g, tx, ty))) continue;
        const nx = Math.min(tx + 1, Math.max(tx, p.x));
        const ny = Math.min(ty + 1, Math.max(ty, p.y));
        const dx = p.x - nx;
        const dy = p.y - ny;
        const d = Math.hypot(dx, dy);
        if (d >= r || d === 0) continue;
        p.x = nx + (dx / d) * r;
        p.y = ny + (dy / d) * r;
        moved = true;
      }
    }
    for (const post of g.posts) {
      const gap = post.r + r,
        dy = p.y - post.at.y;
      if (Math.abs(dy) >= gap || !solid(post.low ? 'low' : 'wall')) continue;
      const half = post.half ?? 0;
      const nx = Math.min(post.at.x + half, Math.max(post.at.x - half, p.x));
      const dx = p.x - nx;
      const d = Math.hypot(dx, dy);
      if (d >= gap - 1e-10) continue;
      p.x = nx + (d === 0 ? 0 : dx / d) * gap;
      p.y = post.at.y + (d === 0 ? 1 : dy / d) * gap;
      moved = true;
    }
    if (!moved) break;
  }
  return p;
}
