import { dist } from '../sim/geometry.ts';
import { Ground, hitsSolid } from '../sim/terrain.ts';
import type { Vec } from '../sim/types.ts';
import type { World } from '../sim/world.ts';

const FAR = 65535;

/** Knows the way: how far every tile is from wherever he should be heading, on foot. */
export class Guide {
  private readonly open: Uint8Array;
  private readonly width: number;
  private readonly fromStart: Uint16Array;
  private readonly whole: number;
  private field: Uint16Array | null = null;
  private goal = '';

  constructor(w: World) {
    const { terrain, realm } = w;
    this.width = realm.width;
    // Gates open in the end, so the way leads through them.
    const shut = w.gates.flatMap((g) => g.solids).filter((s) => s.on);
    for (const s of shut) s.on = false;
    this.open = realm.cells.map((g, i) => (g !== Ground.none && !hitsSolid(terrain, { x: (i % realm.width) + 0.5, y: Math.floor(i / realm.width) + 0.5 }, 0.3) ? 1 : 0));
    for (const s of shut) s.on = true;
    this.fromStart = this.spread(realm.start);
    this.whole = this.read(this.fromStart, { x: realm.boss.arena.x, y: realm.boss.arena.y + 2 });
  }

  /** How far along the road a spot is, from 0 at the start to 1 at the boss. */
  progress(at: Vec): number {
    const d = this.read(this.fromStart, at);
    return d === FAR ? 0 : Math.min(1, d / this.whole);
  }

  /** Which way to walk from here to get there, or null if he's as good as there. */
  way(from: Vec, to: Vec): number | null {
    const key = `${Math.floor(to.x)},${Math.floor(to.y)}`;
    if (key !== this.goal || !this.field) {
      this.goal = key;
      this.field = this.spread(to);
    }
    let here = this.near(this.field, from);
    if (here < 0 || this.field[here]! < 6) return null;
    // A few steps ahead, so the arrow points round corners before he gets to them.
    for (let k = 0; k < 7; k++) {
      const next = [1, -1, this.width, -this.width].map((d) => here + d).filter((i) => this.field![i]! < this.field![here]!)[0];
      if (next === undefined) break;
      here = [1, -1, this.width, -this.width, this.width + 1, this.width - 1, -this.width + 1, -this.width - 1].map((d) => here + d).reduce((a, b) => (this.field![b]! < this.field![a]! ? b : a), next);
    }
    return Math.atan2(Math.floor(here / this.width) + 0.5 - from.y, (here % this.width) + 0.5 - from.x);
  }

  private read(field: Uint16Array, at: Vec): number {
    const i = this.near(field, at);
    return i < 0 ? FAR : field[i]!;
  }

  /** The closest tile you can stand on. */
  private near(field: Uint16Array, at: Vec): number {
    let best = -1, far = 9;
    for (let y = Math.floor(at.y) - 2; y <= at.y + 2; y++) {
      for (let x = Math.floor(at.x) - 2; x <= at.x + 2; x++) {
        const i = y * this.width + x, d = dist(at, { x: x + 0.5, y: y + 0.5 });
        if (d < far && field[i] !== undefined && field[i] !== FAR) { far = d; best = i; }
      }
    }
    return best;
  }

  private spread(from: Vec): Uint16Array {
    const field = new Uint16Array(this.open.length).fill(FAR);
    const queue: number[] = [];
    for (let y = Math.floor(from.y) - 1; y <= from.y + 1; y++) for (let x = Math.floor(from.x) - 1; x <= from.x + 1; x++) { const i = y * this.width + x; if (this.open[i]) { field[i] = 0; queue.push(i); } }
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head]!;
      for (const d of [1, -1, this.width, -this.width]) {
        if (!this.open[i + d] || field[i + d] !== FAR) continue;
        field[i + d] = field[i]! + 1;
        queue.push(i + d);
      }
    }
    return field;
  }
}

/** Where he should be going next: whoever's left in the first place that isn't finished, or the boss, or the way out. */
export function nextGoal(w: World): Vec {
  if (w.bossDown) return w.realm.exit;
  const main = new Set(w.gates.map((g) => g.room));
  for (const stop of w.realm.stops) {
    if (stop.side || !main.has(stop.room)) continue;
    const left = w.foes.filter((f) => f.room === stop.room && f.hp > 0);
    if (left.length > 0) return left.reduce((a, b) => (dist(a.at, w.hero.at) < dist(b.at, w.hero.at) ? a : b)).at;
    if (w.waiting.has(stop.room)) return stop.at;
  }
  const { x, y } = w.realm.boss.arena;
  return { x, y: y + 1 };
}
