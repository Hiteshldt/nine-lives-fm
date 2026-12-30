import { dist } from '../../src/sim/geometry.ts';
import { blocked, type Terrain } from '../../src/sim/terrain.ts';
import type { Vec } from '../../src/sim/types.ts';

const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]] as const;

/** Half-tile A* for scripted players. Returns the points to walk through, or null if there is no way there. */
export function route(t: Terrain, from: Vec, to: Vec, near = 0.9): Vec[] | null {
  const W = t.width * 2;
  const id = (p: Vec): number => Math.round(p.y * 2) * W + Math.round(p.x * 2);
  const at = (i: number): Vec => ({ x: (i % W) / 2, y: Math.floor(i / W) / 2 });
  const start = id(from);
  const cost = new Map([[start, 0]]);
  const came = new Map<number, number>();
  // Buckets by estimated total, which is quick enough for maps this size.
  const queue: number[][] = [];
  const push = (i: number, f: number): void => { (queue[Math.floor(f * 2)] ??= []).push(i); };
  push(start, dist(from, to));
  const done = new Set<number>();
  for (let f = 0; f < queue.length; f++) {
    for (let list = queue[f]; list?.length; ) {
      const i = list.pop()!;
      if (done.has(i)) continue;
      done.add(i);
      const p = at(i);
      if (dist(p, to) <= near) {
        const out: Vec[] = [];
        for (let k: number | undefined = i; k !== undefined && k !== start; k = came.get(k)) out.push(at(k));
        return out.reverse();
      }
      for (const [dx, dy, d] of STEPS) {
        const next = i + dx + dy * W;
        const q = at(next);
        const total = cost.get(i)! + d / 2;
        if (done.has(next) || total >= (cost.get(next) ?? Infinity) || blocked(t, q, 0.36)) continue;
        cost.set(next, total);
        came.set(next, i);
        push(next, total + dist(q, to));
      }
    }
  }
  return null;
}
