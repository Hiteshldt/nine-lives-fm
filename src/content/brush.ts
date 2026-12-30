import { dist } from '../sim/geometry.ts';
import { Ground } from '../sim/terrain.ts';
import type { FoeKind, PropKind, RealmDef, Trap, Vec } from '../sim/types.ts';
import { mulberry32 } from '../sim/world.ts';

/**
 * Draws a level with a few strokes: ovals for places, roads between them, then things scattered about. Everything that
 * isn't painted is a long way down. The art script paints its pictures from the same data.
 */
export class Brush {
  readonly cells: Uint8Array;
  readonly props: RealmDef['props'] = [];
  readonly vases: Vec[] = [];
  readonly foes: RealmDef['foes'] = [];
  readonly traps: Trap[] = [];
  readonly treats: Vec[] = [];
  private readonly keep: { at: Vec; r: number }[] = [];
  private readonly roll: () => number;
  readonly w: number;
  readonly h: number;

  constructor(w: number, h: number, seed: number) {
    this.w = w;
    this.h = h;
    this.cells = new Uint8Array(w * h);
    this.roll = mulberry32(seed);
  }

  private put(x: number, y: number, g: number, over = true): void {
    if (x < 2 || y < 3 || x >= this.w - 2 || y >= this.h - 4) return;
    const i = Math.floor(y) * this.w + Math.floor(x);
    if (over || this.cells[i] === Ground.none) this.cells[i] = g;
  }

  /** `rough` makes the edge wander, so islands look eroded rather than stamped. */
  oval(cx: number, cy: number, rx: number, ry: number, g: number, rough = 0): this {
    const wave = [this.roll() * 6, this.roll() * 6, this.roll() * 6];
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) {
      for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
        const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
        const edge = 1 + rough * (Math.sin(a * 3 + wave[0]!) + Math.sin(a * 5 + wave[1]!) * 0.7 + Math.sin(a * 9 + wave[2]!) * 0.4);
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= edge) this.put(x, y, g);
      }
    }
    return this;
  }

  road(points: [number, number][], width: number, g: number, over = true): this {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1]!;
      const [bx, by] = points[i]!;
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n;
        const y = ay + ((by - ay) * k) / n;
        for (let dy = -width / 2; dy < width / 2; dy += 0.5) for (let dx = -width / 2; dx < width / 2; dx += 0.5) this.put(x + dx, y + dy, g, over);
      }
    }
    return this;
  }

  /** Cuts the ground away on both sides of a gate, so the only way past is through it. */
  gate(ax: number, ay: number, bx: number, by: number, far = 7): this {
    const n = Math.hypot(bx - ax, by - ay);
    const [ux, uy] = [(bx - ax) / n, (by - ay) / n];
    for (let d = 0.9; d < far; d += 0.25) {
      for (const [x, y] of [[ax - ux * d, ay - uy * d], [bx + ux * d, by + uy * d]] as const) {
        for (let dy = -1; dy <= 1; dy += 0.5) for (let dx = -1; dx <= 1; dx += 0.5) this.put(x + dx, y + dy, Ground.none);
      }
    }
    return this;
  }

  /** Keeps scattered things out of the way of something that matters. */
  clear(x: number, y: number, r: number): this {
    this.keep.push({ at: { x, y }, r });
    return this;
  }

  prop(kind: PropKind, ...at: [number, number][]): this {
    for (const [x, y] of at) {
      this.props.push({ kind, at: { x, y } });
      this.keep.push({ at: { x, y }, r: 1.3 });
    }
    return this;
  }

  vase(...at: [number, number][]): this {
    for (const [x, y] of at) {
      this.vases.push({ x, y });
      this.keep.push({ at: { x, y }, r: 0.9 });
    }
    return this;
  }

  foe(room: number, kind: FoeKind, ...at: [number, number, 'elite'?][]): this {
    for (const [x, y, elite] of at) {
      this.foes.push({ kind, at: { x, y }, room, ...(elite ? { elite: true } : {}) });
      this.keep.push({ at: { x, y }, r: 1.1 });
    }
    return this;
  }

  /** The ones who turn up when you thought it was over. */
  later(room: number, kind: FoeKind, ...at: [number, number][]): this {
    for (const [x, y] of at) this.foes.push({ kind, at: { x, y }, room, wave: 2 });
    return this;
  }

  /** `beat` is the seconds between goes. Each one starts a little after the last, so there's always a way through. */
  trap(kind: Trap['kind'], beat: number, ...at: [number, number][]): this {
    at.forEach(([x, y], i) => {
      this.traps.push({ kind, at: { x, y }, every: beat, phase: (i * beat) / at.length });
      this.keep.push({ at: { x, y }, r: 1.2 });
    });
    return this;
  }

  /** A golden sardine on a little island of its own, at the end of a plank. */
  secret(from: [number, number], to: [number, number], ground: number, r = 3.2): this {
    this.oval(to[0], to[1], r + 0.6, r, ground, 0.08).road([from, to], 1.8, Ground.bridge, false);
    this.treats.push({ x: to[0], y: to[1] });
    this.keep.push({ at: { x: to[0], y: to[1] }, r: 1.4 });
    return this;
  }

  /** Drops things around an oval, near its rim, on solid ground, never on a road. */
  scatter(kinds: (PropKind | 'vase')[], count: number, cx: number, cy: number, rx: number, ry: number, rim = 0.6): this {
    for (let tries = 0, made = 0; made < count && tries < count * 40; tries++) {
      const a = this.roll() * Math.PI * 2;
      const d = rim + this.roll() * (0.95 - rim);
      const at = { x: Math.round((cx + Math.cos(a) * rx * d) * 4) / 4, y: Math.round((cy + Math.sin(a) * ry * d) * 4) / 4 };
      const open = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => {
        const g = this.cells[Math.floor(at.y + dy!) * this.w + Math.floor(at.x + dx!)];
        return g !== Ground.none && g !== Ground.path && g !== Ground.bridge;
      });
      if (!open || this.keep.some((k) => dist(k.at, at) < k.r + 0.7)) continue;
      const kind = kinds[made % kinds.length]!;
      if (kind === 'vase') this.vase([at.x, at.y]);
      else this.prop(kind, [at.x, at.y]);
      made += 1;
    }
    return this;
  }
}
