import { dist } from './geometry.ts';
import type { Vec } from './types.ts';

/** What's underfoot. Nothing means a long way down. */
export const Ground = { none: 0, grass: 1, stone: 2, path: 3, mosaic: 4, bridge: 5 } as const;

/** Something round you can't walk through. Gates and vases switch theirs off when they go. */
export interface Solid {
  at: Vec;
  r: number;
  on: boolean;
}

export interface Terrain {
  width: number;
  height: number;
  cells: Uint8Array;
  buckets: Map<number, Solid[]>;
}

const BUCKET = 4;
const bucketOf = (x: number, y: number): number => Math.floor(x / BUCKET) + Math.floor(y / BUCKET) * 1000;

export function newTerrain(width: number, height: number, cells: Uint8Array): Terrain {
  return { width, height, cells, buckets: new Map() };
}

export function addSolid(t: Terrain, at: Vec, r: number): Solid {
  const solid = { at, r, on: true };
  const key = bucketOf(at.x, at.y);
  t.buckets.set(key, [...(t.buckets.get(key) ?? []), solid]);
  return solid;
}

export function groundAt(t: Terrain, x: number, y: number): number {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  return tx < 0 || ty < 0 || tx >= t.width || ty >= t.height ? Ground.none : t.cells[ty * t.width + tx]!;
}

function* solidsNear(t: Terrain, at: Vec): Generator<Solid> {
  for (let dy = -BUCKET; dy <= BUCKET; dy += BUCKET) {
    for (let dx = -BUCKET; dx <= BUCKET; dx += BUCKET) for (const s of t.buckets.get(bucketOf(at.x + dx, at.y + dy)) ?? []) if (s.on) yield s;
  }
}

/** True if a circle would overlap a solid thing or hang over an edge. */
export function blocked(t: Terrain, at: Vec, r: number): boolean {
  for (let ty = Math.floor(at.y - r); ty <= Math.floor(at.y + r); ty++) {
    for (let tx = Math.floor(at.x - r); tx <= Math.floor(at.x + r); tx++) {
      if (groundAt(t, tx, ty) !== Ground.none) continue;
      const nx = Math.min(tx + 1, Math.max(tx, at.x));
      const ny = Math.min(ty + 1, Math.max(ty, at.y));
      if ((at.x - nx) ** 2 + (at.y - ny) ** 2 < r * r - 1e-9) return true;
    }
  }
  for (const s of solidsNear(t, at)) if (dist(s.at, at) < s.r + r - 1e-9) return true;
  return false;
}

export const hitsSolid = (t: Terrain, at: Vec, r: number): boolean => {
  for (const s of solidsNear(t, at)) if (dist(s.at, at) < s.r + r) return true;
  return false;
};

/** True if something solid stands between two points. */
export function solidBetween(t: Terrain, from: Vec, to: Vec): boolean {
  const n = Math.ceil(dist(from, to) / 0.3);
  for (let i = 3; i < n; i++) if (hitsSolid(t, { x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n }, 0.02)) return true;
  return false;
}

/**
 * Moves a circle, sliding it along edges and round solid things. Flying things pass over scenery but stay above solid
 * ground, because one that drifts out over the drop can never be hit.
 */
export function slide(t: Terrain, at: Vec, r: number, flying = false): Vec {
  const p = { x: Math.min(t.width - 1, Math.max(1, at.x)), y: Math.min(t.height - 1, Math.max(1, at.y)) };
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    // Fixed before the loop starts. Pushing moves `p`, and chasing it over a drop would never end.
    const [left, right, top, bottom] = [Math.floor(p.x - r), Math.floor(p.x + r), Math.floor(p.y - r), Math.floor(p.y + r)];
    for (let ty = top; ty <= bottom; ty++) {
      for (let tx = left; tx <= right; tx++) {
        if (groundAt(t, tx, ty) !== Ground.none) continue;
        const nx = Math.min(tx + 1, Math.max(tx, p.x));
        const ny = Math.min(ty + 1, Math.max(ty, p.y));
        const d = Math.hypot(p.x - nx, p.y - ny);
        if (d >= r || d === 0) continue;
        p.x = nx + ((p.x - nx) / d) * r;
        p.y = ny + ((p.y - ny) / d) * r;
        moved = true;
      }
    }
    for (const s of flying ? [] : solidsNear(t, p)) {
      const d = dist(s.at, p);
      const gap = s.r + r;
      if (d >= gap) continue;
      p.x = s.at.x + (d === 0 ? 0 : (p.x - s.at.x) / d) * gap;
      p.y = s.at.y + (d === 0 ? 1 : (p.y - s.at.y) / d) * gap;
      moved = true;
    }
    if (!moved) break;
  }
  return groundAt(t, p.x, p.y) === Ground.none ? nearestGround(t, p) : p;
}

/** Back to solid ground, for something big that got shoved clean over the edge. */
function nearestGround(t: Terrain, at: Vec): Vec {
  for (let d = 0.5; d < Math.max(t.width, t.height); d += 0.5) {
    for (let i = 0; i < 16; i++) {
      const p = { x: at.x + Math.cos((i / 8) * Math.PI) * d, y: at.y + Math.sin((i / 8) * Math.PI) * d };
      if (groundAt(t, p.x, p.y) !== Ground.none) return p;
    }
  }
  return at;
}
